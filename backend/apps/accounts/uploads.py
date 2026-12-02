import io
import uuid

from django.core.files.base import ContentFile
from PIL import Image, ImageOps, UnidentifiedImageError
from rest_framework.decorators import api_view, parser_classes, permission_classes
from rest_framework.parsers import MultiPartParser
from rest_framework.response import Response

from apps.audit.utils import log
from apps.catalog.models import Product
from .permissions import allow

MAX_BYTES = 5 * 1024 * 1024
MAX_PIXELS = 40_000_000
ALLOWED = {"JPEG", "PNG", "WEBP"}


def bad(msg):
    return Response({"detail": msg}, status=400)


@api_view(["POST", "DELETE"])
@permission_classes([allow("owner", "inventory_manager")])
@parser_classes([MultiPartParser])
def product_image(request, pk):
    p = Product.objects.filter(pk=pk).first()
    if not p:
        return Response({"detail": "Not found"}, status=404)

    if request.method == "DELETE":
        if p.image:
            p.image.delete(save=False)
            p.image = ""
            p.save(update_fields=["image"])
            log(request.user, "product_image_removed", "Product", p.pk)
        return Response({"ok": True})

    f = request.FILES.get("image")
    if not f:
        return bad("Choose an image file.")
    if f.size > MAX_BYTES:
        return bad("Image is too large (max 5 MB).")
    data = f.read()
    try:
        img = Image.open(io.BytesIO(data))
        if img.format not in ALLOWED:
            return bad("Use a JPG, PNG or WEBP image.")
        if img.width * img.height > MAX_PIXELS:
            return bad("Image dimensions are too large.")
        img.load()
    except (UnidentifiedImageError, OSError, Image.DecompressionBombError):
        return bad("That file is not a valid image.")

    # Re-encode: strips metadata (e.g. GPS) and anything hidden in the file.
    img = ImageOps.exif_transpose(img)
    img.thumbnail((1600, 1600))
    if img.mode not in ("RGB", "RGBA"):
        img = img.convert("RGB")
    buf = io.BytesIO()
    img.save(buf, "WEBP", quality=85)

    if p.image:
        p.image.delete(save=False)
    p.image.save(f"{uuid.uuid4().hex}.webp", ContentFile(buf.getvalue()), save=True)
    log(request.user, "product_image_uploaded", "Product", p.pk)
    return Response({"image": p.image.url})

from apps.catalog.models import ProductImage


def _webp(f):
    if f.size > MAX_BYTES:
        raise ValueError("Image is too large (max 5 MB).")
    data = f.read()
    try:
        img = Image.open(io.BytesIO(data))
        if img.format not in ALLOWED:
            raise ValueError("Use a JPG, PNG or WEBP image.")
        if img.width * img.height > MAX_PIXELS:
            raise ValueError("Image dimensions are too large.")
        img.load()
    except (UnidentifiedImageError, OSError, Image.DecompressionBombError):
        raise ValueError("That file is not a valid image.")
    img = ImageOps.exif_transpose(img)
    img.thumbnail((1600, 1600))
    if img.mode not in ("RGB", "RGBA"):
        img = img.convert("RGB")
    buf = io.BytesIO()
    img.save(buf, "WEBP", quality=85)
    return buf.getvalue()


@api_view(["POST"])
@permission_classes([allow("owner", "inventory_manager")])
@parser_classes([MultiPartParser])
def gallery_add(request, pk):
    p = Product.objects.filter(pk=pk).first()
    if not p:
        return Response({"detail": "Not found"}, status=404)
    if p.gallery.count() >= 8:
        return bad("A product can have up to 8 extra photos.")
    f = request.FILES.get("image")
    if not f:
        return bad("Choose an image file.")
    try:
        data = _webp(f)
    except ValueError as e:
        return bad(str(e))
    g = ProductImage(product=p, position=p.gallery.count())
    g.image.save(f"{uuid.uuid4().hex}.webp", ContentFile(data), save=True)
    log(request.user, "product_gallery_added", "Product", p.pk)
    return Response({"id": g.pk})


@api_view(["DELETE"])
@permission_classes([allow("owner", "inventory_manager")])
def gallery_delete(request, pk, gid):
    g = ProductImage.objects.filter(pk=gid, product_id=pk).first()
    if not g:
        return Response({"detail": "Not found"}, status=404)
    g.image.delete(save=False)
    g.delete()
    log(request.user, "product_gallery_removed", "Product", pk)
    return Response({"ok": True})