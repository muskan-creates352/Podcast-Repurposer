from typing import Optional, Dict, Any
from sqlalchemy.orm import Session

from app.models.audit import AuditLog


def record_activity(
    db: Session,
    *,
    action: str,
    resource_type: str,
    resource_id: Optional[int] = None,
    user_id: Optional[int] = None,
    details: Optional[Dict[str, Any]] = None,
) -> AuditLog:
    """
    Stages an AuditLog event on the active SQLAlchemy session without committing,
    so the caller commits it atomically with the underlying state transition.
    """
    entry = AuditLog(
        user_id=user_id,
        action=action,
        resource_type=resource_type,
        resource_id=resource_id,
        details=details or {},
    )
    db.add(entry)
    return entry
