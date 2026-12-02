from django.contrib import admin
from .models import Lead


@admin.register(Lead)
class LeadAdmin(admin.ModelAdmin):
    list_display = ("ref_code", "full_name", "phone", "interest", "stage", "campaign", "reseller", "created_at")
    list_filter = ("stage", "interest")