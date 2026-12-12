"""Turns a file sent by a user into a plain JPEG, or refuses it.

The picture is drawn again on a new, empty image. Nothing else of the file is kept: no position, device, date,
comment or hidden content.
"""

import io
from threading import Lock

from PIL import Image, ImageOps

MAX_BYTES = 10 * 1024 * 1024
# The free server has 512 MB. A JPEG can be read at a smaller size, so the 48 megapixels of recent phones are accepted.
# PNG and WebP are read in full: 48 megapixels of WebP need about 800 MB, 12 need about 200.
MAX_PIXELS = {"JPEG": 50_000_000, "PNG": 12_500_000, "WEBP": 12_500_000}
MAX_SIDE = 1600
FORMATS = tuple(MAX_PIXELS)  # read from the content, never from the name of the file

# Several large pictures at once would need too much memory.
_one_at_a_time = Lock()


class InvalidImage(Exception):
    pass


def clean_image(data: bytes) -> bytes:
    """Raises InvalidImage when the content is not a usable JPEG, PNG or WebP picture."""
    with _one_at_a_time:
        try:
            with Image.open(io.BytesIO(data), formats=FORMATS) as source:
                if source.width * source.height > MAX_PIXELS[source.format]:
                    raise InvalidImage("The image has too many pixels.")
                source.draft("RGB", (MAX_SIDE, MAX_SIDE))  # JPEG only: reads a smaller version directly
                source.thumbnail((MAX_SIDE, MAX_SIDE))
                # Phones store the direction of the picture in the metadata, which is about to disappear.
                picture = ImageOps.exif_transpose(source).convert("RGBA")
            clean = Image.new("RGB", picture.size, "white")
            clean.paste(picture, mask=picture.getchannel("A"))
            output = io.BytesIO()
            clean.save(output, "JPEG", quality=85, optimize=True)
            return output.getvalue()
        except InvalidImage:
            raise
        except Exception as error:  # Damaged files make the decoders fail in many different ways.
            raise InvalidImage("The file is not a valid JPEG, PNG or WebP image.") from error
