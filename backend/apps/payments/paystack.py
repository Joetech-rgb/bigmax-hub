import hashlib
import hmac
from decimal import Decimal

import requests
from django.conf import settings

BASE = "https://api.paystack.co"
# Paystack Ghana provider codes. VERIFY these against Paystack's docs/dashboard.
PROVIDERS = {"mtn": "mtn", "telecel": "vod", "at": "atl"}


class PaystackError(Exception):
    pass


def pesewas(amount):
    return int((Decimal(amount) * 100).quantize(Decimal("1")))


def _call(method, path, payload=None):
    if not settings.PAYSTACK_SECRET_KEY:
        raise PaystackError("PAYSTACK_SECRET_KEY is not set")
    try:
        r = requests.request(
            method, f"{BASE}{path}", json=payload, timeout=25,
            headers={"Authorization": f"Bearer {settings.PAYSTACK_SECRET_KEY}"},
        )
        body = r.json()
    except (requests.RequestException, ValueError) as e:
        raise PaystackError(f"Network/response error: {e}")
    if not body.get("status"):
        raise PaystackError(body.get("message", "Paystack rejected the request"))
    return body.get("data") or {}


def charge_momo(email, amount_ghs, reference, phone, method):
    return _call("POST", "/charge", {
        "email": email,
        "amount": pesewas(amount_ghs),
        "currency": "GHS",
        "reference": reference,
        "mobile_money": {"phone": phone, "provider": PROVIDERS[method]},
    })


def initialize_card(email, amount_ghs, reference, callback_url):
    return _call("POST", "/transaction/initialize", {
        "email": email,
        "amount": pesewas(amount_ghs),
        "currency": "GHS",
        "reference": reference,
        "callback_url": callback_url,
        "channels": ["card"],
    })


def verify(reference):
    return _call("GET", f"/transaction/verify/{reference}")


def valid_signature(raw_body, signature):
    expected = hmac.new(settings.PAYSTACK_SECRET_KEY.encode(), raw_body, hashlib.sha512).hexdigest()
    return hmac.compare_digest(expected, signature or "")