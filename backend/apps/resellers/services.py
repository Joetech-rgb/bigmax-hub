import secrets

from django.contrib.auth import get_user_model

from apps.accounts.models import Profile


def ensure_login(r, reset=False):
    """Creates a login (or resets the password). Returns the temporary password, or None."""
    User = get_user_model()
    pw = secrets.token_urlsafe(8)
    if not r.user:
        u = User.objects.create_user(username=f"reseller{r.pk}", password=pw)
        Profile.objects.get_or_create(user=u, defaults={"role": "reseller", "phone": r.phone})
        r.user = u
        r.save(update_fields=["user"])
        return pw
    if reset:
        r.user.set_password(pw)
        r.user.save()
        return pw
    return None