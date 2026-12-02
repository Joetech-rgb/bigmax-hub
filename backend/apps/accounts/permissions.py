from rest_framework.permissions import BasePermission

STAFF_ROLES = ("owner", "sales_agent", "inventory_manager")


def role_of(user):
    if not user or not user.is_authenticated:
        return None
    if user.is_superuser:
        return "owner"
    p = getattr(user, "profile", None)
    return p.role if p else None


def allow(*roles):
    class _Allow(BasePermission):
        def has_permission(self, request, view):
            return role_of(request.user) in roles

    return _Allow