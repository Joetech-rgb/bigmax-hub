import csv
import io
import re
import secrets
from datetime import datetime, timedelta
from decimal import Decimal, InvalidOperation

from django.conf import settings
from django.contrib.auth import get_user_model
from django.db import transaction
from django.db.models import Count, F, Q, Sum
from django.http import HttpResponse
from django.utils import timezone
from django.utils.text import slugify
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response

from apps.audit.models import AuditLog
from apps.audit.utils import log
from apps.campaigns.models import Campaign
from apps.catalog.models import Category, Product
from apps.leads.models import Lead
from apps.orders.models import Commission, Order
from apps.resellers.models import Reseller
from apps.resellers.services import ensure_login
from .models import Profile
from .variants import parse_variants, variant_fields
from .tiers import parse_tiers, tier_fields
from .permissions import STAFF_ROLES, allow, role_of

OWNER = allow("owner")
INVENTORY = allow("owner", "inventory_manager")
REPORTS = allow("owner", "sales_agent")
User = get_user_model()


def bad(msg):
    return Response({"detail": msg}, status=400)


def nf():
    return Response({"detail": "Not found"}, status=404)


# ======================= PRODUCTS =======================
TEXT = ("name", "cpu", "ram", "ssd", "battery", "display")


def money(v):
    try:
        d = Decimal(str(v)).quantize(Decimal("0.01"))
    except (InvalidOperation, ValueError):
        raise ValueError("Invalid price.")
    if d < 0 or d > Decimal("9999999"):
        raise ValueError("Price out of range.")
    return d


def whole(v):
    try:
        n = int(v)
    except (TypeError, ValueError):
        raise ValueError("Invalid number.")
    if n < 0 or n > 100000:
        raise ValueError("Number out of range.")
    return n


def prod_dict(p):
    return {
        "id": p.pk, "slug": p.slug, "name": p.name, "category": p.category.slug, "condition": p.condition,
        "cpu": p.cpu, "ram": p.ram, "ssd": p.ssd, "battery": p.battery, "display": p.display,
        "retail": float(p.retail_price), "reseller": float(p.reseller_price),
        "stock": p.stock, "threshold": p.low_stock_threshold, "active": p.is_active, "low": p.low_stock,
        **variant_fields(p),
        **tier_fields(p),
        "image": p.image.url if p.image else None,
    }


def apply_product(p, d, creating=False):
    changes = {}

    def put(attr, val):
        old = getattr(p, attr, None)
        if creating or old != val:
            changes[attr] = {"from": None if creating else str(old), "to": str(val)}
            setattr(p, attr, val)

    for k in TEXT:
        if k in d:
            put(k, str(d[k]).strip()[:160])
    if "condition" in d:
        if d["condition"] not in dict(Product.CONDITIONS):
            raise ValueError("Invalid condition.")
        put("condition", d["condition"])
    if "category" in d:
        c = Category.objects.filter(slug=d["category"]).first()
        if not c:
            raise ValueError("Unknown category.")
        if creating or p.category_id != c.pk:
            changes["category"] = {"from": None if creating else p.category.slug, "to": c.slug}
            p.category = c
    for k in ("retail_price", "reseller_price"):
        if k in d:
            put(k, money(d[k]))
    if "stock" in d:
        put("stock", whole(d["stock"]))
    if "threshold" in d:
        put("low_stock_threshold", whole(d["threshold"]))
    if "active" in d:
        put("is_active", bool(d["active"]))
    parse_variants(p, d, changes, creating)
    parse_tiers(p, d, changes, creating)
    if p.retail_price is not None and p.reseller_price is not None and p.reseller_price > p.retail_price:
        raise ValueError("Reseller price cannot be higher than the retail price.")
    return changes


@api_view(["GET", "POST"])
@permission_classes([INVENTORY])
def products(request):
    if request.method == "GET":
        return Response({
            "categories": [{"slug": c.slug, "name": c.name} for c in Category.objects.all()],
            "products": [prod_dict(p) for p in Product.objects.select_related("category").order_by("name")],
        })
    p = Product()
    try:
        changes = apply_product(p, request.data, creating=True)
    except ValueError as e:
        return bad(str(e))
    if not p.name or not p.category_id or p.retail_price is None or p.reseller_price is None:
        return bad("Name, category, retail price and reseller price are required.")
    base = slugify(p.name)[:150] or "product"
    slug, n = base, 2
    while Product.objects.filter(slug=slug).exists():
        slug, n = f"{base}-{n}", n + 1
    p.slug = slug
    p.save()
    log(request.user, "product_created", "Product", p.pk, changes)
    return Response({"id": p.pk}, status=201)


@api_view(["PATCH"])
@permission_classes([INVENTORY])
def product_update(request, pk):
    p = Product.objects.select_related("category").filter(pk=pk).first()
    if not p:
        return nf()
    try:
        changes = apply_product(p, request.data)
    except ValueError as e:
        return bad(str(e))
    if not p.name:
        return bad("Name is required.")
    if changes:
        p.save()
        log(request.user, "product_updated", "Product", p.pk, changes)
    return Response({"ok": True})


# ======================= RESELLERS & PAYOUTS =======================
def reseller_rows():
    pend = dict(Commission.objects.filter(payout_status="pending").values_list("reseller_id").annotate(s=Sum("amount_ghs")))
    paid = dict(Commission.objects.filter(payout_status="paid").values_list("reseller_id").annotate(s=Sum("amount_ghs")))
    orders = dict(Order.objects.filter(payment_status="paid").exclude(reseller=None).values_list("reseller_id").annotate(n=Count("id")))
    out = []
    for r in Reseller.objects.all().order_by("-created_at"):
        out.append({
            "id": r.pk, "name": r.full_name, "phone": r.phone, "city": r.city, "social": r.social,
            "status": r.status, "code": r.referral_code, "rate": float(r.commission_rate), "cold": r.is_cold,
            "last_active": r.last_active_at.isoformat() if r.last_active_at else None,
            "created_at": r.created_at.isoformat(),
            "pending": float(pend.get(r.pk, 0)), "paid": float(paid.get(r.pk, 0)), "orders": orders.get(r.pk, 0),
        })
    return out


@api_view(["GET"])
@permission_classes([OWNER])
def resellers(request):
    return Response(reseller_rows())


@api_view(["POST"])
@permission_classes([OWNER])
def reseller_decide(request, pk):
    r = Reseller.objects.filter(pk=pk).first()
    if not r:
        return nf()
    act = request.data.get("action")
    if act == "approve":
        r.approve()
        pw = ensure_login(r)
        log(request.user, "reseller_approved", "Reseller", r.pk, {"code": r.referral_code})
        return Response({"password": pw, "code": r.referral_code, "phone": r.phone, "name": r.full_name, "group_url": settings.RESELLER_GROUP_URL})
    if act == "reject":
        r.status = "rejected"
        r.save(update_fields=["status"])
        log(request.user, "reseller_rejected", "Reseller", r.pk)
        return Response({"ok": True})
    if act == "reset_password":
        if r.status != "approved":
            return bad("Only approved resellers have a login.")
        pw = ensure_login(r, reset=True)
        log(request.user, "reseller_password_reset", "Reseller", r.pk)
        return Response({"password": pw, "code": r.referral_code, "phone": r.phone, "name": r.full_name, "group_url": settings.RESELLER_GROUP_URL})
    return bad("Unknown action.")


@api_view(["PATCH"])
@permission_classes([OWNER])
def reseller_update(request, pk):
    r = Reseller.objects.filter(pk=pk).first()
    if not r:
        return nf()
    try:
        rate = Decimal(str(request.data.get("commission_rate"))).quantize(Decimal("0.01"))
    except (InvalidOperation, ValueError):
        return bad("Invalid rate.")
    if rate < 0 or rate > 50:
        return bad("Commission rate must be between 0 and 50.")
    old = r.commission_rate
    if old != rate:
        r.commission_rate = rate
        r.save(update_fields=["commission_rate"])
        log(request.user, "reseller_rate_changed", "Reseller", r.pk, {"from": str(old), "to": str(rate)})
    return Response({"ok": True})


@api_view(["POST"])
@permission_classes([OWNER])
def reseller_settle(request, pk):
    r = Reseller.objects.filter(pk=pk).first()
    if not r:
        return nf()
    with transaction.atomic():
        qs = Commission.objects.select_for_update().filter(reseller=r, payout_status="pending")
        total = qs.aggregate(s=Sum("amount_ghs"))["s"] or Decimal("0")
        n = qs.count()
        qs.update(payout_status="paid", paid_at=timezone.now())
    if n:
        log(request.user, "commission_settled", "Reseller", r.pk, {"amount_ghs": str(total), "commissions": n})
    return Response({"settled": float(total), "count": n})


# ======================= ORDER CANCEL / REFUND =======================
@api_view(["POST"])
@permission_classes([OWNER])
def order_cancel(request, pk):
    warn = None
    with transaction.atomic():
        o = Order.objects.select_for_update().filter(pk=pk).first()
        if not o:
            return nf()
        if o.fulfilment_status == "cancelled" or o.payment_status == "refunded":
            return bad("This order is already cancelled.")
        was_paid = o.payment_status == "paid"
        if was_paid:
            for it in o.items.all():
                if it.product_id:
                    Product.objects.filter(pk=it.product_id).update(stock=F("stock") + it.qty)
            com = Commission.objects.filter(order=o).first()
            if com:
                if com.payout_status == "pending":
                    com.delete()
                else:
                    warn = f"Commission of GHS {com.amount_ghs} was already paid to the reseller. Recover it manually."
            o.payment_status = "refunded"
        else:
            o.payment_status = "failed"
        o.fulfilment_status = "cancelled"
        o.save(update_fields=["payment_status", "fulfilment_status"])
    log(request.user, "order_cancelled", "Order", o.pk, {"was_paid": was_paid, "total": str(o.total)})
    return Response({"ok": True, "warning": warn, "refund_manually": was_paid})


# ======================= REPORTS =======================
def parse_range(q):
    today = timezone.localdate()

    def d(s, dflt):
        try:
            return datetime.strptime(s or "", "%Y-%m-%d").date()
        except ValueError:
            return dflt

    end = d(q.get("to"), today)
    start = d(q.get("from"), end - timedelta(days=29))
    if start > end:
        start, end = end, start
    return start, end


def build_report(q):
    start, end = parse_range(q)
    group = q.get("group") if q.get("group") in ("video", "platform", "reseller") else "video"
    paid = Order.objects.filter(payment_status="paid", paid_at__date__range=(start, end))
    leads = Lead.objects.filter(created_at__date__range=(start, end))
    rows = []

    if group in ("video", "platform"):
        lc = dict(leads.exclude(campaign=None).values_list("campaign_id").annotate(n=Count("id")))
        sc = {r["campaign_id"]: r for r in paid.exclude(campaign=None).values("campaign_id").annotate(n=Count("id"), s=Sum("total"))}
        for c in Campaign.objects.all().order_by("code"):
            x = sc.get(c.pk)
            rows.append({
                "key": c.platform, "label": f"Video {c.code} ({c.get_platform_display()})",
                "clicks": c.clicks_count, "leads": lc.get(c.pk, 0),
                "orders": x["n"] if x else 0, "revenue": float(x["s"]) if x else 0.0,
            })
        if group == "platform":
            merged = {}
            for r in rows:
                m = merged.setdefault(r["key"], {"label": dict(Campaign.PLATFORMS).get(r["key"], r["key"]),
                                                 "clicks": 0, "leads": 0, "orders": 0, "revenue": 0.0})
                for k in ("clicks", "leads", "orders", "revenue"):
                    m[k] += r[k]
            rows = list(merged.values())
    else:
        lc = dict(leads.exclude(reseller=None).values_list("reseller_id").annotate(n=Count("id")))
        sc = {r["reseller_id"]: r for r in paid.exclude(reseller=None).values("reseller_id").annotate(n=Count("id"), s=Sum("total"))}
        cm = dict(Commission.objects.filter(order__in=paid).values_list("reseller_id").annotate(s=Sum("amount_ghs")))
        for r in Reseller.objects.filter(status="approved"):
            x = sc.get(r.pk)
            rows.append({
                "label": f"{r.full_name} ({r.referral_code})", "clicks": 0, "leads": lc.get(r.pk, 0),
                "orders": x["n"] if x else 0, "revenue": float(x["s"]) if x else 0.0,
                "commission": float(cm.get(r.pk, 0)),
            })

    rows.sort(key=lambda r: r["revenue"], reverse=True)
    for r in rows:
        r.pop("key", None)
    totals = {k: sum(r.get(k, 0) for r in rows) for k in ("clicks", "leads", "orders", "revenue", "commission")}
    return {"group": group, "from": str(start), "to": str(end), "rows": rows, "totals": totals}


@api_view(["GET"])
@permission_classes([REPORTS])
def reports(request):
    return Response(build_report(request.query_params))


def _safe(v):
    # stops spreadsheet formula injection from names typed by the public
    if isinstance(v, str) and v[:1] in ("=", "+", "-", "@", "\t", "\r"):
        return "'" + v
    return v


@api_view(["GET"])
@permission_classes([REPORTS])
def reports_export(request):
    rep = build_report(request.query_params)
    fmt = "xlsx" if request.query_params.get("format") == "xlsx" else "csv"
    has_com = rep["group"] == "reseller"
    header = ["Name", "Clicks (all-time)", "Leads", "Paid orders", "Revenue (GHS)"] + (["Commission (GHS)"] if has_com else [])

    def line(r):
        base = [_safe(r["label"]), r["clicks"], r["leads"], r["orders"], round(r["revenue"], 2)]
        return base + ([round(r.get("commission", 0), 2)] if has_com else [])

    t = rep["totals"]
    total_row = ["TOTAL", t["clicks"], t["leads"], t["orders"], round(t["revenue"], 2)] + ([round(t["commission"], 2)] if has_com else [])
    name = f"bigmax-{rep['group']}-{rep['from']}-to-{rep['to']}.{fmt}"
    log(request.user, "report_exported", "Report", rep["group"], {"from": rep["from"], "to": rep["to"], "format": fmt})

    if fmt == "csv":
        buf = io.StringIO()
        w = csv.writer(buf)
        w.writerow(header)
        for r in rep["rows"]:
            w.writerow(line(r))
        w.writerow(total_row)
        resp = HttpResponse(buf.getvalue().encode("utf-8-sig"), content_type="text/csv; charset=utf-8")
    else:
        from openpyxl import Workbook
        wb = Workbook()
        ws = wb.active
        ws.title = "Attribution"
        ws.append(header)
        for r in rep["rows"]:
            ws.append(line(r))
        ws.append(total_row)
        out = io.BytesIO()
        wb.save(out)
        resp = HttpResponse(out.getvalue(), content_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
    resp["Content-Disposition"] = f'attachment; filename="{name}"'
    return resp


# ======================= STAFF & AUDIT =======================
def staff_dict(u):
    return {"id": u.pk, "username": u.username, "email": u.email, "role": role_of(u),
            "active": u.is_active, "superuser": u.is_superuser,
            "last_login": u.last_login.isoformat() if u.last_login else None}


@api_view(["GET", "POST"])
@permission_classes([OWNER])
def staff_users(request):
    if request.method == "GET":
        qs = User.objects.filter(Q(is_superuser=True) | Q(profile__role__in=STAFF_ROLES)).distinct().order_by("username")
        return Response([staff_dict(u) for u in qs])
    d = request.data
    username = (d.get("username") or "").strip()
    role = d.get("role")
    if not re.fullmatch(r"[A-Za-z0-9_.@+-]{3,150}", username):
        return bad("Username must be 3+ characters (letters, numbers, . _ @ + -).")
    if role not in STAFF_ROLES:
        return bad("Choose a valid role.")
    if User.objects.filter(username__iexact=username).exists():
        return bad("That username is taken.")
    pw = secrets.token_urlsafe(8)
    u = User.objects.create_user(username=username, email=(d.get("email") or "").strip(), password=pw)
    Profile.objects.create(user=u, role=role)
    log(request.user, "staff_created", "User", u.pk, {"username": username, "role": role})
    return Response({"id": u.pk, "username": username, "password": pw}, status=201)


@api_view(["PATCH"])
@permission_classes([OWNER])
def staff_update(request, pk):
    u = User.objects.filter(pk=pk).first()
    if not u:
        return nf()
    if u.pk == request.user.pk:
        return bad("You cannot change your own role or access.")
    if u.is_superuser:
        return bad("Superuser accounts are managed in Django admin.")
    ch = {}
    role = request.data.get("role")
    if role is not None:
        if role not in STAFF_ROLES:
            return bad("Invalid role.")
        p, _ = Profile.objects.get_or_create(user=u)
        if p.role != role:
            ch["role"] = {"from": p.role, "to": role}
            p.role = role
            p.save(update_fields=["role"])
    if "active" in request.data:
        a = bool(request.data["active"])
        if u.is_active != a:
            ch["active"] = {"from": u.is_active, "to": a}
            u.is_active = a
            u.save(update_fields=["is_active"])
    if ch:
        log(request.user, "staff_updated", "User", u.pk, ch)
    return Response({"ok": True})


@api_view(["POST"])
@permission_classes([OWNER])
def staff_reset_password(request, pk):
    u = User.objects.filter(pk=pk).first()
    if not u or role_of(u) not in STAFF_ROLES:
        return nf()
    if u.is_superuser and u.pk != request.user.pk:
        return bad("Superuser accounts are managed in Django admin.")
    pw = secrets.token_urlsafe(8)
    u.set_password(pw)
    u.save()
    log(request.user, "staff_password_reset", "User", u.pk)
    return Response({"password": pw, "username": u.username})


@api_view(["GET"])
@permission_classes([OWNER])
def audit_list(request):
    qs = AuditLog.objects.select_related("actor").order_by("-id")
    q = request.query_params.get("q")
    if q:
        qs = qs.filter(Q(action__icontains=q) | Q(entity_type__icontains=q))
    return Response([{
        "id": a.pk, "at": a.created_at.isoformat(), "actor": a.actor.username if a.actor else "system",
        "action": a.action, "entity": f"{a.entity_type} {a.entity_id}".strip(), "changes": a.changes_json,
    } for a in qs[:200]])