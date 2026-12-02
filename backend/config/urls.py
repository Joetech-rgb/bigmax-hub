from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.http import JsonResponse
from django.urls import include, path

urlpatterns = [
    path("", lambda r: JsonResponse({"service": "BigMax Hub API", "status": "running"})),
    path("admin/", admin.site.urls),
    path("api/", include("apps.accounts.urls")),
    path("api/", include("apps.catalog.urls")),
    path("api/", include("apps.campaigns.urls")),
    path("api/", include("apps.leads.urls")),
    path("api/", include("apps.orders.urls")),
    path("api/", include("apps.resellers.urls")),
    path("api/", include("apps.payments.urls")),
    path("api/", include("apps.audit.urls")),
] + static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)