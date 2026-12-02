import uuid

import requests
from django.conf import settings

from apps.audit.utils import log
from apps.orders.models import normalize_phone
from . import paystack
from .models import Payment


def guest_email(order):
    return order.email or f"{normalize_phone(order.phone)}@guest.bigmaxhub.com"


def start_payment(order):
    """Creates a Payment and starts the Paystack charge. Never marks the order paid."""
    ref = f"{order.order_number}-{uuid.uuid4().hex[:6]}"
    pay = Payment.objects.create(order=order, reference=ref, method=order.payment_method,
                                 amount_ghs=order.total)
    out = {"authorization_url": None, "display_text": None}
    try:
        if order.payment_method == "card":
            data = paystack.initialize_card(
                guest_email(order), order.total, ref,
                f"{settings.FRONTEND_URL}/order/success?order={order.order_number}")
            out["authorization_url"] = data.get("authorization_url")
        else:
            data = paystack.charge_momo(
                guest_email(order), order.total, ref,
                normalize_phone(order.phone), order.payment_method)
            out["display_text"] = data.get("display_text")
            if data.get("status") == "failed":
                raise paystack.PaystackError(data.get("message") or "Charge failed")
        pay.raw_json = data
        pay.save(update_fields=["raw_json"])
    except paystack.PaystackError as e:
        pay.status = "failed"
        pay.raw_json = {"error": str(e)}
        pay.save(update_fields=["status", "raw_json"])
        order.payment_status = "failed"
        order.save(update_fields=["payment_status"])
    return out


def apply_success(payment, data):
    order = payment.order
    if order.payment_status == "paid":
        return
    ok = (
        data.get("status") == "success"
        and data.get("currency", "GHS") == "GHS"
        and int(data.get("amount", -1)) == paystack.pesewas(payment.amount_ghs)
    )
    if not ok:
        log(None, "payment_mismatch", "Order", order.pk, {"reference": payment.reference})
        return
    payment.status = "success"
    payment.raw_json = data
    payment.save(update_fields=["status", "raw_json"])
    if order.mark_paid():
        log(None, "payment_confirmed", "Order", order.pk,
            {"reference": payment.reference, "amount_ghs": str(payment.amount_ghs)})


def apply_failure(payment, data=None):
    order = payment.order
    if order.payment_status != "pending":
        return
    payment.status = "failed"
    payment.save(update_fields=["status"])
    order.payment_status = "failed"
    order.save(update_fields=["payment_status"])


def reconcile(order):
    """Ask Paystack directly. Covers local dev (no webhook) and delayed webhooks."""
    if order.payment_status != "pending":
        return
    pay = order.payments.filter(status="pending").order_by("-id").first()
    if not pay:
        return
    try:
        data = paystack.verify(pay.reference)
    except paystack.PaystackError:
        return
    if data.get("status") == "success":
        apply_success(pay, data)
    elif data.get("status") == "failed":
        apply_failure(pay, data)