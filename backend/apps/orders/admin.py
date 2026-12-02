from django.contrib import admin
from .models import Commission, Order, OrderItem


@admin.action(description="Mark selected as paid (manual MoMo / testing)")
def mark_paid(modeladmin, request, queryset):
    for o in queryset:
        o.mark_paid()


class ItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ("order_number", "channel", "customer_name", "total", "payment_status",
                    "fulfilment_status", "campaign", "reseller", "created_at")
    list_filter = ("channel", "payment_status", "fulfilment_status")
    inlines = [ItemInline]
    actions = [mark_paid]


admin.site.register(Commission)