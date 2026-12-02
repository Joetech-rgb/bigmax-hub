from django.db import models


class Campaign(models.Model):
    PLATFORMS = [
        ("tiktok", "TikTok"), ("instagram", "Instagram"), ("facebook", "Facebook"),
        ("snapchat", "Snapchat"), ("linkedin", "LinkedIn"), ("whatsapp", "WhatsApp"),
    ]
    STATUSES = [("draft", "Draft"), ("published", "Published")]

    code = models.CharField(max_length=30, unique=True)
    title = models.CharField(max_length=160)
    platform = models.CharField(max_length=20, choices=PLATFORMS, default="tiktok")
    status = models.CharField(max_length=20, choices=STATUSES, default="draft")
    product = models.ForeignKey("catalog.Product", null=True, blank=True, on_delete=models.SET_NULL)
    clicks_count = models.PositiveIntegerField(default=0)
    published_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.get_platform_display()} Video {self.code}"

class ClickEvent(models.Model):
    campaign = models.ForeignKey(Campaign, on_delete=models.CASCADE, related_name="click_events")
    created_at = models.DateTimeField(auto_now_add=True)