from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from .models import Category, Product
from .promo import apply_promo, label, live_qs, promo_map


def product_to_dict(p, request=None, promos=None):
    promos = promo_map() if promos is None else promos
    image = None
    if p.image:
        image = rel(request, p.image.url) if request else p.image.url

    price, original, badge = p.retail_price, None, None
    pr = promos.get(p.pk)
    if pr:
        new = apply_promo(p.retail_price, pr)
        if new < p.retail_price:
            price, original, badge = new, p.retail_price, label(pr)

    # NOTE: reseller_price is never exposed on public endpoints.
    return {
        "slug": p.slug,
        "name": p.name,
        "price": float(price),
        "original_price": float(original) if original is not None else None,
        "promo_badge": badge,
        "cat": p.category.slug,
        "cats": cats_of(p),
        "condition": p.get_condition_display(),
        "cpu": p.cpu,
        "ram": p.ram,
        "ssd": p.ssd,
        "battery": p.battery,
        "display": p.display,
        "image": image,
        "in_stock": p.stock > 0,
        "images": gallery_urls(p, request),
        "variants": p.variants_json or {},
        "rating": float(p.rating_avg),
        "rating_count": p.rating_count,
    }


@api_view(["GET"])
@permission_classes([AllowAny])
def product_list(request):
    qs = Product.objects.filter(is_active=True).select_related("category")
    cat = request.query_params.get("cat")
    q = request.query_params.get("q")
    if cat:
        qs = qs.filter(category__slug=cat)
    if q:
        qs = qs.filter(name__icontains=q)
    promos = promo_map()
    return Response([product_to_dict(p, request, promos) for p in qs])


@api_view(["GET"])
@permission_classes([AllowAny])
def product_detail(request, slug):
    p = Product.objects.filter(slug=slug, is_active=True).select_related("category").first()
    if not p:
        return Response({"detail": "Not found"}, status=404)
    return Response(product_to_dict(p, request))


@api_view(["GET"])
@permission_classes([AllowAny])
def opening_collage(request):
    """Newest active products that have an admin-uploaded photo, for the opening screen."""
    qs = Product.objects.filter(is_active=True).exclude(image="").order_by("-id")[:6]
    return Response({"items": [
        {"slug": p.slug, "name": p.name, "image": rel(request, p.image.url)}
        for p in qs
    ]})


@api_view(["GET"])
@permission_classes([AllowAny])
def storefront_promo(request):
    """The automated banner: newest promotion that is live right now."""
    pr = live_qs().order_by("-id").first()
    if not pr:
        return Response({"promo": None})
    d = product_to_dict(pr.product, request, {pr.product_id: pr})
    return Response({"promo": {
        "badge": pr.badge_text,
        "headline": pr.headline,
        "cta_url": pr.cta_url or f"/product/{pr.product.slug}",
        "product": d,
    }})

def gallery_urls(p, request=None):
    urls = []
    if p.image:
        urls.append(rel(request, p.image.url) if request else p.image.url)
    for g in p.gallery.all():
        urls.append(rel(request, g.image.url) if request else g.image.url)
    return urls

@api_view(["GET"])
@permission_classes([AllowAny])
def wholesale_list(request):
    """Bulk price tiers. Only products with both tiers set are listed."""
    out = []
    for p in Product.objects.filter(is_active=True).select_related("category").order_by("name"):
        t = p.wholesale_tiers_json or {}
        if not (t.get("t3") and t.get("t6")):
            continue
        out.append({
            "slug": p.slug, "name": p.name,
            "image": rel(request, p.image.url) if p.image else None,
            "condition": p.get_condition_display(), "ram": p.ram, "ssd": p.ssd,
            "retail": float(p.retail_price), "t3": float(t["t3"]), "t6": float(t["t6"]),
            "in_stock": p.stock > 0, "stock": p.stock,
        })
    return Response(out)

def rel(request, url):
    return url


@api_view(["GET"])
@permission_classes([AllowAny])
def categories(request):
    out = []
    for c in Category.objects.all().order_by("id"):
        qs = Product.objects.filter(is_active=True, category=c)
        p = qs.exclude(image="").order_by("-id").first()
        out.append({"slug": c.slug, "name": c.name, "count": qs.count(),
                    "image": p.image.url if p else None})
    return Response(out)

def cats_of(p):
    s = {p.category.slug}
    if "macbook" in p.name.lower():
        s |= {"macbooks", "laptops"}
    if p.category.slug == "macbooks":
        s.add("laptops")
    return sorted(s)


@api_view(["GET"])
@permission_classes([AllowAny])
def category_tiles(request):
    from .models import Category
    prods = list(Product.objects.filter(is_active=True).select_related("category").order_by("-id"))
    out = []
    for c in Category.objects.all().order_by("id"):
        members = [p for p in prods if c.slug in cats_of(p)]
        img = next((p.image.url for p in members if p.image), None)
        out.append({"slug": c.slug, "name": c.name, "count": len(members), "image": img})
    return Response(out)