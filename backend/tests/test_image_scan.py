"""Every picture is checked before it is saved (D-44). Gemini is never called here."""

import json
from types import SimpleNamespace

import pytest

from app.ai.client import AiUnavailable
from app.config import settings
from app.images.scan import get_image_scanner, scan_image
from app.main import app
from tests.test_reviews import cafe, no_images_left, picture, post, saved_reviews, stored_files  # noqa: F401


@pytest.fixture
def scanner(client):
    """Gives the routes a scanner with this answer, and keeps what it received."""
    seen = []

    def use(answer):
        def scan(data):
            seen.append(data)
            if isinstance(answer, Exception):
                raise answer
            return answer

        app.dependency_overrides[get_image_scanner] = lambda: scan
        return seen

    yield use
    app.dependency_overrides.clear()


def test_an_accepted_picture_is_published(client, people, cafe, scanner):  # noqa: F811
    seen = scanner("accepted")
    assert post(client, people, cafe, image=picture()).status_code == 201
    assert len(seen) == 1 and len(stored_files()) == 1


@pytest.mark.parametrize("verdict", ["sexual", "violent", "hateful", "insulting", "private_data"])
def test_a_refused_picture_is_not_kept(client, people, cafe, scanner, verdict):  # noqa: F811
    scanner(verdict)
    answer = post(client, people, cafe, image=picture())
    assert (answer.status_code, answer.json()["code"]) == (422, "image_refused")
    assert answer.json()["fields"][0]["field"] == "image" and verdict not in answer.text
    assert saved_reviews() == 0 and stored_files() == []


def test_an_unchecked_picture_is_never_published(client, people, cafe, scanner):  # noqa: F811
    seen = scanner(AiUnavailable("quota"))
    answer = post(client, people, cafe, image=picture())
    assert (answer.status_code, answer.json()["code"]) == (503, "images_unavailable")
    assert saved_reviews() == 0 and stored_files() == []
    assert post(client, people, cafe).status_code == 201 and len(seen) == 1  # Without a picture, nothing to check.


def test_a_picture_is_not_scanned_when_the_comment_is_refused(client, people, cafe, scanner):  # noqa: F811
    seen = scanner("accepted")
    post(client, people, cafe, comment="Quel connard", image=picture())
    assert seen == []


class FakeGemini:
    def __init__(self, *answers):
        self.answers, self.models, self.asked = list(answers), self, []

    def generate_content(self, *, model, contents, config):
        self.asked.append(model)
        answer = self.answers.pop(0)
        if isinstance(answer, Exception):
            raise answer
        return answer


def says(verdict):
    return SimpleNamespace(text=json.dumps({"verdict": verdict}), prompt_feedback=None)


def test_the_second_model_is_asked_when_the_first_one_fails():
    sdk = FakeGemini(RuntimeError("no quota"), says("violent"))
    assert scan_image(picture(), sdk) == "violent"
    assert sdk.asked == [settings.gemini_scanning_model, settings.gemini_second_scanning_model]


def test_an_unknown_answer_is_not_an_acceptance():
    with pytest.raises(AiUnavailable):
        scan_image(picture(), FakeGemini(says("fine"), SimpleNamespace(text=None, prompt_feedback=None)))


def test_a_picture_that_google_blocks_is_refused():
    blocked = SimpleNamespace(text=None, prompt_feedback=SimpleNamespace(block_reason="SAFETY"))
    assert scan_image(picture(), FakeGemini(blocked)) == "sexual"
