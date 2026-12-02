from django.db import models


class Category(models.Model):
    name = models.CharField(max_length=80)
    slug = models.SlugField(unique=True)

    class Meta:
        verbose_name_plural = "categories"

    def __str__(self):
        return self.name


class Product(models.Model):
    CONDITIONS = [("new", "Brand New"), ("uk_used", "UK Used Grade A")]

    slug = models.SlugField(unique=True)
    name = models.CharField(max_length=160)
    category = models.ForeignKey(Category, on_delete=models.PROTECT, related_name="products")
    condition = models.CharField(max_length=20, choices=CONDITIONS, default="uk_used")
    cpu = models.CharField(max_length=80, blank=True)
    ram = models.CharField(max_length=60, blank=True)
    ssd = models.CharField(max_length=60, blank=True)
    battery = models.CharField(max_length=60, blank=True)
    display = models.CharField(max_length=80, blank=True)
    retail_price = models.DecimalField(max_digits=10, decimal_places=2)
    reseller_price = models.DecimalField(max_digits=10, decimal_places=2)
    stock = models.PositiveIntegerField(default=0)
    low_stock_threshold = models.PositiveIntegerField(default=3)
    rating_avg = models.DecimalField(max_digits=3, decimal_places=1, default=0)
    rating_count = models.PositiveIntegerField(default=0)
    variants_json = models.JSONField(default=dict, blank=True)
    wholesale_tiers_json = models.JSONField(default=dict, blank=True)
    image = models.ImageField(upload_to="products/", blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    @property
    def low_stock(self):
        return self.stock <= self.low_stock_threshold

    def __str__(self):
        return self.name

class Promotion(models.Model):
    DISCOUNTS = [("PERCENT", "Percent"), ("FIXED", "Fixed GHS")]

    badge_text = models.CharField(max_length=60, default="PROMO")
    headline = models.CharField(max_length=120)
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="promotions")
    discount_type = models.CharField(max_length=10, choices=DISCOUNTS, default="PERCENT")
    discount_value = models.DecimalField(max_digits=10, decimal_places=2)
    cta_url = models.CharField(max_length=200, blank=True)
    starts_at = models.DateTimeField(null=True, blank=True)
    ends_at = models.DateTimeField(null=True, blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.badge_text}: {self.product}"

class ProductImage(models.Model):
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="gallery")
    image = models.ImageField(upload_to="products/gallery/")
    position = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["position", "id"]

class PromoCode(models.Model):
    TYPES = [("PERCENT", "Percent"), ("FIXED", "Fixed GHS")]

    code = models.CharField(max_length=30, unique=True)
    discount_type = models.CharField(max_length=10, choices=TYPES, default="PERCENT")
    discount_value = models.DecimalField(max_digits=10, decimal_places=2)
    min_subtotal = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    usage_limit = models.PositiveIntegerField(null=True, blank=True, help_text="Leave empty for unlimited")
    used_count = models.PositiveIntegerField(default=0)
    expires_at = models.DateTimeField(null=True, blank=True)
    is_active = models.BooleanField(default=True)

    def save(self, *args, **kwargs):
        self.code = self.code.strip().upper()
        super().save(*args, **kwargs)

    def __str__(self):
        return self.code