from .models import AuditLog


def log(actor, action, entity_type, entity_id="", changes=None):
    AuditLog.objects.create(
        actor=actor if getattr(actor, "pk", None) else None,
        action=action, entity_type=entity_type,
        entity_id=str(entity_id), changes_json=changes or {},
    )