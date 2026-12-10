"""Read CTMS audit metadata from the isolated Playwright database."""

import json
import os
import sys

sys.path.insert(0, os.getcwd())

from app.db.database import SessionLocal
from app.models.clinical_trial import TrialAuditEvent


trial_id = int(sys.argv[1])
with SessionLocal() as db:
    events = db.query(TrialAuditEvent).filter_by(trial_id=trial_id).order_by(TrialAuditEvent.id).all()
    print(json.dumps([
        {
            "id": event.id,
            "trial_id": event.trial_id,
            "user_id": event.user_id,
            "action": event.action,
            "entity_type": event.entity_type,
            "entity_id": event.entity_id,
            "details": event.details,
            "created_at": event.created_at.isoformat() if event.created_at else None,
        }
        for event in events
    ]))
