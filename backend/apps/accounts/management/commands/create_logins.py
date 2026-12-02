import os
import secrets
from decimal import Decimal

from django.conf import settings
from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand, CommandError

from apps.accounts.models import Profile
from apps.resellers.models import Reseller
from apps.resellers.services import ensure_login

STAFF = [
    ("owner", "owner", "owner@example.com", True),
    ("sales", "sales_agent", "sales@example.com", False),
    ("inventory", "inventory_manager", "inventory@example.com", False),
]


def pick(name):
    return os.getenv(f"DEV_{name.upper()}_PASSWORD") or secrets.token_urlsafe(10)


class Command(BaseCommand):
    help = "Create or reset DEMO logins for local development (prints passwords once)"

    def handle(self, *args, **opts):
        if not settings.DEBUG:
            raise CommandError("Refusing to run while DEBUG is off.")
        User = get_user_model()
        out = []
        for username, role, email, superuser in STAFF:
            pw = pick(username)
            u, _ = User.objects.get_or_create(username=username, defaults={"email": email})
            u.email, u.is_active = email, True
            u.is_superuser = u.is_staff = superuser
            u.set_password(pw)
            u.save()
            Profile.objects.update_or_create(user=u, defaults={"role": role})
            out.append((username, pw))

        r, _ = Reseller.objects.get_or_create(
            referral_code="ama123",
            defaults=dict(full_name="Demo Reseller", phone="0240000000", city="Accra", commission_rate=Decimal("5")),
        )
        r.status = "approved"
        r.save(update_fields=["status"])
        ensure_login(r)
        pw = pick("partner")
        r.user.set_password(pw)
        r.user.is_active = True
        r.user.save()
        out.append(("reseller (0240000000)", pw))

        self.stdout.write(self.style.SUCCESS("Demo logins (shown once):"))
        for name, p in out:
            self.stdout.write(f"  {name}: {p}")