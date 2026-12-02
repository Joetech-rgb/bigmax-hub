from django.contrib import admin
from .models import Category, Product


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ("name", "retail_price", "reseller_price", "stock", "is_active")
    prepopulated_fields = {"slug": ("name",)}


admin.site.register(Category)

from .models import PromoCode, Promotion

admin.site.register(PromoCode)
admin.site.register(Promotion)