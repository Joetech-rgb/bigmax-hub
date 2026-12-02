import secrets

from django.contrib import admin
from django.contrib.auth import get_user_model

from apps.accounts.models import Profile
from apps.audit.utils import log
from .models import Reseller

User = get_user_model()


def _ensure_login(modeladmin, request, r, reset=False):
    pw = secrets.token_urlsafe(8)
    if not r.user:
        u = User.objects.create_user(username=f"reseller{r.pk}", password=pw)
        Profile.objects.get_or_create(user=u, defaults={"role": "reseller", "phone": r.phone})
        r.user = u
        r.save(update_fields=["user"])
    elif reset:
        r.user.set_password(pw)
        r.user.save()
    else:
        return
    modeladmin.message_user(request, f"{r.full_name}: sign in with {r.phone} / temporary password: {pw}")


@admin.action(description="Approve and create login (shows temporary password)")
def approve(modeladmin, request, queryset):
    for r in queryset:
        r.approve()
        _ensure_login(modeladmin, request, r)
        log(request.user, "reseller_approved", "Reseller", r.pk, {"code": r.referral_code})


@admin.action(description="Reset password (shows new temporary password)")
def reset_password(modeladmin, request, queryset):
    for r in queryset.filter(status="approved"):
        _ensure_login(modeladmin, request, r, reset=True)
        log(request.user, "reseller_password_reset", "Reseller", r.pk)


@admin.register(Reseller)
class ResellerAdmin(admin.ModelAdmin):
    list_display = ("full_name", "phone", "city", "status", "referral_code", "commission_rate")
    actions = [approve, reset_password]