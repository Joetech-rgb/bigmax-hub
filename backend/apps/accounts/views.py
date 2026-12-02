from rest_framework.decorators import api_view
from rest_framework.response import Response


@api_view(["GET"])
def me(request):
    u = request.user
    profile = getattr(u, "profile", None)
    role = profile.role if profile else ("owner" if u.is_superuser else None)
    return Response({"id": u.id, "username": u.username, "email": u.email, "role": role})