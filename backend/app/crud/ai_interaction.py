from typing import Any, Dict, Optional

from sqlalchemy.orm import Session

from app.models.ai_interaction import AIFeature, AIInteraction


def create_ai_interaction(
    db: Session,
    user_id: int,
    patient_id: Optional[int],
    feature: AIFeature,
    provider: str,
    model: str,
    prompt: str,
    response: str,
    context_metadata: Optional[Dict[str, Any]] = None,
) -> AIInteraction:
    interaction = AIInteraction(
        user_id=user_id,
        patient_id=patient_id,
        feature=feature,
        provider=provider,
        model=model,
        prompt=prompt,
        response=response,
        context_metadata=context_metadata,
    )
    db.add(interaction)
    db.commit()
    db.refresh(interaction)
    return interaction
