from rest_framework.permissions import BasePermission


class IsApprovedReseller(BasePermission):
    def has_permission(self, request, view):
        u = request.user
        r = getattr(u, "reseller", None) if u and u.is_authenticated else None
        return bool(r and r.status == "approved")