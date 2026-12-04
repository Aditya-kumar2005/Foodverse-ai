import hashlib
import io
from typing import Tuple
import cv2
import numpy as np
from PIL import Image, ImageOps

Image.MAX_IMAGE_PIXELS = 16_000_000


def compute_image_hash(image_bytes: bytes) -> str:
    return hashlib.sha256(image_bytes).hexdigest()


def preprocess_image(image_bytes: bytes, max_side: int = 1024, jpeg_quality: int = 85) -> Tuple[bytes, dict]:
    with Image.open(io.BytesIO(image_bytes)) as raw_img:
        raw_img.verify()

    with Image.open(io.BytesIO(image_bytes)) as opened_img:
        oriented = ImageOps.exif_transpose(opened_img)
        rgb_image = oriented.convert("RGB")

    width, height = rgb_image.size
    longest = max(width, height)
    if longest > max_side:
        scale = max_side / float(longest)
        new_size = (max(1, int(width * scale)), max(1, int(height * scale)))
        rgb_image = rgb_image.resize(new_size, Image.Resampling.LANCZOS)

    rgb_array = np.array(rgb_image)
    gray = cv2.cvtColor(rgb_array, cv2.COLOR_RGB2GRAY)

    mean_brightness = float(np.mean(gray))
    blur_score = float(cv2.Laplacian(gray, cv2.CV_64F).var())

    out_buffer = io.BytesIO()
    rgb_image.save(out_buffer, format="JPEG", quality=jpeg_quality, optimize=True)
    processed_bytes = out_buffer.getvalue()

    metadata = {
        "width": rgb_image.width,
        "height": rgb_image.height,
        "brightness": round(mean_brightness, 2),
        "blur_score": round(blur_score, 2),
        "is_too_dark": mean_brightness < 35.0,
        "is_blurry": blur_score < 25.0,
        "exif_stripped": True,
        "size_bytes": len(processed_bytes),
    }
    return processed_bytes, metadata
