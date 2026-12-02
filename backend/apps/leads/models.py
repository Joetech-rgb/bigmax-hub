from django.db import models


class Lead(models.Model):
    INTERESTS = [("Retail", "Retail"), ("Wholesale", "Wholesale"), ("Reseller", "Reseller")]
    STAGES = [
        ("new", "New"), ("contacted", "Contacted"), ("qualified", "Qualified"),
        ("converted", "Converted"), ("lost", "Lost"),
    ]

    ref_code = models.CharField(max_length=20, unique=True, null=True, blank=True)
    full_name = models.CharField(max_length=120)
    phone = models.CharField(max_length=30)
    interest = models.CharField(max_length=20, choices=INTERESTS, default="Retail")
    product_name = models.CharField(max_length=160, blank=True)
    stage = models.CharField(max_length=20, choices=STAGES, default="new")
    campaign = models.ForeignKey("campaigns.Campaign", null=True, blank=True, on_delete=models.SET_NULL)
    reseller = models.ForeignKey("resellers.Reseller", null=True, blank=True, on_delete=models.SET_NULL)
    dpc_consent_at = models.DateTimeField(null=True, blank=True)
    last_contacted_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def save(self, *args, **kwargs):
        super().save(*args, **kwargs)
        if not self.ref_code:
            self.ref_code = f"LD-{1000 + self.pk}"
            super().save(update_fields=["ref_code"])

    def __str__(self):
        return f"{self.ref_code} {self.full_name}"