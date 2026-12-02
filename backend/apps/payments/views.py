import json

from django.http import HttpResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_POST

from . import paystack, services
from .models import Payment


@csrf_exempt
@require_POST
def webhook(request):
    if not paystack.valid_signature(request.body, request.headers.get("x-paystack-signature", "")):
        return HttpResponse(status=401)
    try:
        event = json.loads(request.body)
    except ValueError:
        return HttpResponse(status=400)
    data = event.get("data") or {}
    payment = Payment.objects.select_related("order").filter(reference=data.get("reference")).first()
    if payment:
        if event.get("event") == "charge.success":
            services.apply_success(payment, data)
        elif event.get("event") == "charge.failed":
            services.apply_failure(payment, data)
    return HttpResponse(status=200)