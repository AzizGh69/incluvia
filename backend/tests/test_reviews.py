"""Reviews: who can post, read, report and hide them, and what is kept of an image."""

import io
import uuid
from datetime import UTC, datetime, timedelta

import pytest
from PIL import Image
from PIL.PngImagePlugin import PngInfo
from sqlalchemy import func, select, update

from app.config import settings
from app.database import SessionLocal
from app.images import clean
from app.images.storage import S3Store, StorageError, get_image_store
from app.main import app
from app.reviews.models import Review, ReviewReport
from app.reviews.routes import REVIEWS_PER_DAY, review_attempts
from tests.helpers import sign_up
from tests.test_map import place
from tests.test_requests import open_request


@pytest.fixture(autouse=True)
def no_images_left():
    yield
    for path in settings.image_folder.glob("*"):
        path.unlink()


@pytest.fixture
def cafe(client, people):
    return place(client, people, "Café", 10.18, 36.80)


def url(place_id, *rest):
    return "/".join([f"/api/establishments/{place_id}/reviews", *rest])


def picture(kind="JPEG", size=(80, 40), color="red", mode="RGB", **options):
    output = io.BytesIO()
    Image.new(mode, size, color).save(output, kind, **options)
    return output.getvalue()


def post(client, people, place_id, stars=4, comment="Entrée facile.", image=None, who="user"):
    files = {"image": image if isinstance(image, tuple) else ("photo.jpg", image)} if image is not None else None
    data = {"stars": stars} | ({} if comment is None else {"comment": comment})
    return client.post(url(place_id), data=data, files=files, headers=people[who][0])


def stored_files():
    return sorted(path.name for path in settings.image_folder.glob("*"))


def saved_reviews():
    with SessionLocal() as session:
        return session.scalar(select(func.count()).select_from(Review))


# Posting and reading


def test_a_posted_review_is_public_at_once(client, people, cafe):
    posted = post(client, people, cafe, 4, "  Entrée facile.  ")
    assert posted.status_code == 201
    review = posted.json()
    assert review["author_name"] == "Test user" and review["comment"] == "Entrée facile."
    assert review["image_url"] is None
    answer = client.get(url(cafe))
    assert answer.json() == {"items": [review], "total": 1}
    assert people["user"][1]["email"] not in posted.text + answer.text
    assert people["user"][1]["id"] not in posted.text + answer.text


def test_posting_needs_a_user_account(client, people, cafe):
    assert client.post(url(cafe), data={"stars": 4}).status_code == 401
    assert post(client, people, cafe, who="business").status_code == 403
    assert post(client, people, cafe, who="admin").status_code == 403
    assert saved_reviews() == 0


def test_newest_first_in_pages_with_the_average(client, people, cafe):
    for stars in (5, 4, 4):
        assert post(client, people, cafe, stars).status_code == 201
    first = client.get(url(cafe) + "?limit=2").json()
    last = client.get(url(cafe) + "?limit=2&offset=2").json()
    assert first["total"] == last["total"] == 3
    assert [r["stars"] for r in first["items"] + last["items"]] == [4, 4, 5]
    dates = [r["created_at"] for r in first["items"] + last["items"]]
    assert dates == sorted(dates, reverse=True)
    details = client.get(f"/api/establishments/{cafe}").json()
    assert details["review_count"] == 3 and details["average_stars"] == 4.3


@pytest.mark.parametrize("stars", [0, 6, "x", ""])
def test_stars_from_1_to_5(client, people, cafe, stars):
    assert post(client, people, cafe, stars).status_code == 422


def test_the_comment_is_optional_and_limited(client, people, cafe):
    assert post(client, people, cafe, comment=None).json()["comment"] is None
    assert post(client, people, cafe, comment="   ").json()["comment"] is None
    assert post(client, people, cafe, comment="a\x00b").json()["comment"] == "ab"
    assert post(client, people, cafe, comment="a" * 2001).status_code == 422


def test_bad_words_are_refused_and_nothing_is_saved(client, people, cafe):
    answer = post(client, people, cafe, comment="Quel con\x00nard", image=picture())
    assert answer.status_code == 422 and answer.json()["code"] == "bad_words"
    assert saved_reviews() == 0 and stored_files() == []


def test_only_for_published_places(client, people):
    hidden = open_request(client, people["business"][0])["establishment"]["id"]
    for place_id in (hidden, str(uuid.uuid4())):
        answers = [client.get(url(place_id)), post(client, people, place_id)]
        assert [a.status_code for a in answers] == [404, 404]
        assert answers[0].json() == {"code": "not_found", "message": "No such item.", "fields": []}


def test_a_business_reads_only_its_own_reviews(client, people, cafe):
    review = post(client, people, cafe).json()
    path = f"/api/business/establishments/{cafe}/reviews"
    assert client.get(path, headers=people["business"][0]).json() == {"items": [review], "total": 1}
    assert client.get(path, headers=people["other"][0]).status_code == 404


# Limits


def test_a_daily_limit_for_each_account(client, people, cafe):
    for _ in range(REVIEWS_PER_DAY):
        assert post(client, people, cafe).status_code == 201
    review_attempts.reset()  # The count is in the database: a restart changes nothing.
    answer = post(client, people, cafe, image=picture())
    assert answer.status_code == 429 and answer.json()["code"] == "too_many_requests"
    assert stored_files() == []
    people["second"] = sign_up(client, "user")
    assert post(client, people, cafe, who="second").status_code == 201
    with SessionLocal() as session:
        session.execute(update(Review).values(created_at=datetime.now(UTC) - timedelta(hours=25)))
        session.commit()
    assert post(client, people, cafe).status_code == 201


def test_refused_attempts_are_limited_too(client, people, cafe):
    for _ in range(review_attempts.max_attempts):
        assert post(client, people, cafe, comment="connard").status_code == 422
    assert post(client, people, cafe).status_code == 429


# Images


SECRET = "Ahmed-secret-phone"


def private_jpeg():
    exif = Image.Exif()
    exif[0x010F] = SECRET  # maker
    exif[0x0112] = 6  # the phone was held upright
    exif.get_ifd(0x8825).update({1: "N", 2: (36.0, 48.0, 0.0), 3: "E", 4: (10.0, 10.0, 0.0)})  # position
    xmp = f"<x:xmpmeta xmlns:x='adobe:ns:meta/'>{SECRET}</x:xmpmeta>".encode()
    return picture(exif=exif, comment=SECRET.encode(), xmp=xmp, icc_profile=SECRET.encode())


def private_png():
    info = PngInfo()
    info.add_text("Author", SECRET)
    return picture("PNG", pnginfo=info) + SECRET.encode()  # and something hidden after the end


@pytest.mark.parametrize("original", [private_jpeg(), private_png()], ids=["jpeg", "png"])
def test_nothing_private_is_left_in_an_image(client, people, cafe, original):
    assert SECRET.encode() in original
    answer = post(client, people, cafe, image=(f"{SECRET}.jpg", original))
    assert answer.status_code == 201, answer.text
    address = answer.json()["image_url"]
    assert SECRET not in address
    image = client.get(address)
    assert image.status_code == 200 and image.headers["content-type"] == "image/jpeg"
    assert image.headers["x-content-type-options"] == "nosniff"
    assert SECRET.encode() not in image.content and b"Exif" not in image.content
    with Image.open(io.BytesIO(image.content)) as opened:
        assert not opened.getexif() and not {"comment", "xmp", "icc_profile", "exif"} & set(opened.info)
    assert (settings.image_folder / address.rsplit("/", 1)[1]).read_bytes() == image.content


def test_the_direction_of_a_phone_picture_is_kept():
    with Image.open(io.BytesIO(clean.clean_image(private_jpeg()))) as image:
        assert image.size == (40, 80)


def test_every_accepted_format_becomes_a_small_jpeg():
    for kind, mode in (("JPEG", "RGB"), ("JPEG", "CMYK"), ("PNG", "RGBA"), ("PNG", "P"), ("PNG", "L"), ("WEBP", "RGBA")):
        color = {"L": 9, "P": 1, "RGBA": (0, 0, 0, 0), "CMYK": (0, 0, 0, 0)}.get(mode, "red")
        with Image.open(io.BytesIO(clean.clean_image(picture(kind, (4000, 1000), color, mode)))) as image:
            assert (image.format, image.mode, image.size) == ("JPEG", "RGB", (1600, 400)), (kind, mode)
            if mode == "RGBA":
                assert min(image.getpixel((5, 5))) > 250  # transparent becomes white, not black


@pytest.mark.parametrize(
    "content",
    [
        b"",
        b"not an image",
        b"<svg xmlns='http://www.w3.org/2000/svg'><script>alert(1)</script></svg>",
        picture("GIF"),
        picture("BMP"),
        picture(size=(300, 300))[:200],
        picture("PNG", (300, 300))[:60],
    ],
    ids=["empty", "text", "svg", "gif", "bmp", "cut jpeg", "cut png"],
)
def test_invalid_files_are_refused_whatever_their_name(client, people, cafe, content):
    answer = post(client, people, cafe, image=("photo.jpg", content, "image/jpeg"))
    assert answer.status_code == 422, answer.text
    assert answer.json()["code"] == "invalid_input" and answer.json()["fields"][0]["field"] == "image"
    assert saved_reviews() == 0 and stored_files() == []


def test_too_many_pixels_are_refused(monkeypatch):
    monkeypatch.setitem(clean.MAX_PIXELS, "PNG", 100)
    with pytest.raises(clean.InvalidImage, match="pixels"):
        clean.clean_image(picture("PNG", (11, 10)))


def test_a_form_without_a_chosen_file_is_a_review_without_image(client, people, cafe):
    """What a browser sends when the file field is left empty."""
    body = (
        '--x\r\nContent-Disposition: form-data; name="stars"\r\n\r\n4\r\n'
        '--x\r\nContent-Disposition: form-data; name="image"; filename=""\r\n'
        "Content-Type: application/octet-stream\r\n\r\n\r\n--x--\r\n"
    )
    headers = people["user"][0] | {"Content-Type": "multipart/form-data; boundary=x"}
    answer = client.post(url(cafe), content=body.encode(), headers=headers)
    assert answer.status_code == 201, answer.text
    assert answer.json()["image_url"] is None


def test_a_large_image_is_refused(client, people, cafe):
    answer = post(client, people, cafe, image=b"0" * (clean.MAX_BYTES + 1))
    assert answer.status_code == 413 and answer.json()["code"] == "file_too_large"


def test_a_large_body_is_refused_before_the_login(client, cafe):
    size = clean.MAX_BYTES + 2 * 1024 * 1024
    origin = {"Origin": "http://localhost:5180"}
    announced = client.post(url(cafe), files={"image": b"0" * size}, headers=origin)
    assert announced.status_code == 413 and announced.json()["code"] == "file_too_large"
    assert announced.headers["access-control-allow-origin"] == origin["Origin"]
    headers = {"Content-Type": "multipart/form-data; boundary=x"}
    start = b'--x\r\nContent-Disposition: form-data; name="image"; filename="a"\r\n\r\n'
    chunks = (start if i == 0 else b"0" * 1024 * 1024 for i in range(size // 1024 // 1024 + 1))
    unannounced = client.post(url(cafe), content=chunks, headers=headers)
    assert unannounced.status_code == 413 and unannounced.json()["code"] == "file_too_large"


def test_an_unknown_image_is_not_found(client, database):
    for key in ("0.jpg", "..%2F..%2F.env", "%00"):
        assert client.get(f"/api/review-images/{key}").status_code == 404


class BrokenStore:
    def save(self, *_):
        raise StorageError

    read = delete = save


@pytest.mark.parametrize("store", [None, BrokenStore()], ids=["not set", "broken"])
def test_without_storage_only_images_stop_working(client, people, cafe, store):
    address = post(client, people, cafe, image=picture()).json()["image_url"]
    app.dependency_overrides[get_image_store] = lambda: store
    try:
        refused = post(client, people, cafe, image=picture())
        assert refused.status_code == 503 and refused.json()["code"] == "images_unavailable"
        assert client.get(address).status_code == 503
        assert post(client, people, cafe).status_code == 201
        assert client.get(url(cafe)).json()["total"] == 2
    finally:
        app.dependency_overrides.clear()


def test_a_hosted_api_never_uses_its_own_folder(monkeypatch):
    monkeypatch.setattr(settings, "environment", "production")
    assert get_image_store() is None
    # Only when someone says that this computer keeps its files.
    monkeypatch.setattr(settings, "image_folder_is_kept", True)
    assert get_image_store() is not None


def test_s3_errors():
    from botocore.exceptions import ClientError, EndpointConnectionError

    class Client:
        def get_object(self, Bucket, Key):
            if Key == "offline":
                raise EndpointConnectionError(endpoint_url="http://x")
            raise ClientError({"Error": {"Code": "NoSuchKey" if Key == "missing" else "AccessDenied"}}, "GetObject")

    store = S3Store(Client(), "bucket")
    assert store.read("missing") is None
    for key in ("offline", "refused"):
        with pytest.raises(StorageError):
            store.read(key)


# Reporting and hiding


def moderate(client, people, review_id, status):
    return client.post(f"/api/admin/reviews/{review_id}/status", json={"status": status}, headers=people["admin"][0])


def admin_list(client, people, show=None):
    answer = client.get("/api/admin/reviews" + (f"?show={show}" if show else ""), headers=people["admin"][0])
    assert answer.status_code == 200, answer.text
    return answer.json()


def report(client, people, place_id, review_id, reason="Insultant", who="second"):
    return client.post(url(place_id, review_id, "reports"), json={"reason": reason}, headers=people[who][0])


def test_report_then_hide_then_show_again(client, people, cafe):
    people["second"] = sign_up(client, "user")
    bad = post(client, people, cafe, 1, "Faux avis", picture()).json()
    good = post(client, people, cafe, 5, "Bien").json()
    assert admin_list(client, people) == {"items": [], "total": 0}

    assert report(client, people, cafe, bad["id"]).status_code == 204
    assert report(client, people, cafe, bad["id"], "Encore").status_code == 204  # changes nothing
    assert client.get(url(cafe)).json()["total"] == 2  # still visible
    listed = admin_list(client, people)
    assert listed["total"] == 1
    [item] = listed["items"]
    assert item["id"] == bad["id"] and item["status"] == "visible" and item["establishment"]["name"] == "Café"
    assert [(r["reason"], r["handled"]) for r in item["reports"]] == [("Insultant", False)]
    assert people["second"][1]["email"] not in str(listed) and people["second"][1]["id"] not in str(listed)

    hidden = moderate(client, people, bad["id"], "hidden")
    assert hidden.status_code == 200
    assert hidden.json()["status"] == "hidden" and hidden.json()["reports"][0]["handled"] is True
    assert client.get(url(cafe)).json() == {"items": [good], "total": 1}
    owner = client.get(f"/api/business/establishments/{cafe}/reviews", headers=people["business"][0]).json()
    assert owner == {"items": [good], "total": 1}
    details = client.get(f"/api/establishments/{cafe}").json()
    assert details["review_count"] == 1 and details["average_stars"] == 5
    assert client.get(bad["image_url"]).status_code == 404
    assert report(client, people, cafe, bad["id"]).status_code == 404
    assert admin_list(client, people)["total"] == 0
    assert [r["id"] for r in admin_list(client, people, "hidden")["items"]] == [bad["id"]]
    assert admin_list(client, people, "all")["total"] == 2

    image = client.get(item["image_url"], headers=people["admin"][0])
    assert image.status_code == 200 and image.headers["content-type"] == "image/jpeg"
    assert client.get(item["image_url"]).status_code == 401

    assert moderate(client, people, bad["id"], "visible").json()["status"] == "visible"
    assert client.get(url(cafe)).json()["total"] == 2
    assert client.get(bad["image_url"]).status_code == 200


def test_keeping_a_review_closes_its_reports(client, people, cafe):
    people["second"], people["third"] = sign_up(client, "user"), sign_up(client, "user")
    review = post(client, people, cafe).json()
    report(client, people, cafe, review["id"])
    assert moderate(client, people, review["id"], "visible").json()["reports"][0]["handled"] is True
    assert admin_list(client, people)["total"] == 0
    report(client, people, cafe, review["id"], "Nouveau", who="third")  # someone else can still report it
    assert [r["handled"] for r in admin_list(client, people)["items"][0]["reports"]] == [True, False]


def test_refused_reports(client, people, cafe):
    review = post(client, people, cafe).json()
    elsewhere = place(client, people, "Autre", 10.19, 36.81)
    assert report(client, people, elsewhere, review["id"], who="user").status_code == 404
    assert report(client, people, cafe, str(uuid.uuid4()), who="user").status_code == 404
    for reason in ("", "  ", "\x00", "a" * 501):
        assert report(client, people, cafe, review["id"], reason, who="user").status_code == 422
    assert report(client, people, cafe, review["id"], who="business").status_code == 403
    with SessionLocal() as session:
        assert session.scalar(select(func.count()).select_from(ReviewReport)) == 0


def test_reports_are_limited(client, people, cafe):
    review = post(client, people, cafe).json()
    codes = [report(client, people, cafe, review["id"], who="user").status_code for _ in range(21)]
    assert codes == [204] * 20 + [429]


def test_unknown_review_for_an_admin(client, people):
    assert moderate(client, people, uuid.uuid4(), "hidden").status_code == 404
    assert client.get(f"/api/admin/reviews/{uuid.uuid4()}/image", headers=people["admin"][0]).status_code == 404


def feedback(client, cafe):
    return client.get(f"/api/establishments/{cafe}").json()["accessibility_feedback"]


def test_visitors_score_each_need_from_three_people(client, people, cafe):
    people["second"], people["third"] = sign_up(client, "user"), sign_up(client, "user")

    def answer(who, **access):
        sent = client.post(
            f"/api/establishments/{cafe}/reviews", data={"stars": 4} | access, headers=people[who][0]
        )
        assert sent.status_code == 201 and "access" not in sent.json()

    answer("user", access_mobility="no")
    answer("user", access_mobility="yes", access_vision="no")  # the latest answer of a person replaces the one before
    answer("second", access_mobility="yes")
    assert feedback(client, cafe)["scores"][0] == {"need": "mobility", "score": None, "people": 2}
    answer("third", access_mobility="partly")
    scores = feedback(client, cafe)["scores"]
    assert scores == [
        {"need": "mobility", "score": 8.3, "people": 3},
        {"need": "vision", "score": None, "people": 1},
        {"need": "hearing", "score": None, "people": 0},
    ]
    refused = client.post(
        f"/api/establishments/{cafe}/reviews", data={"stars": 4, "access_vision": "maybe"}, headers=people["user"][0]
    )
    assert refused.status_code == 422


def test_a_problem_named_by_two_people_is_shown(client, people, cafe):
    people["second"] = sign_up(client, "user")
    post(client, people, cafe, 2, "Les toilettes adaptées étaient fermées à clé.")
    assert feedback(client, cafe)["problems"] == []
    post(client, people, cafe, 2, "The accessible toilet was locked.", who="second")
    assert feedback(client, cafe)["problems"] == [{"issue": "toilets", "people": 2}]
