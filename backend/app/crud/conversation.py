import uuid
from datetime import datetime
from typing import List, Optional
from sqlalchemy.orm import Session
from sqlalchemy import desc

from app.models.conversation import AIConversation, AIConversationMessage


def create_conversation(
    db: Session,
    user_id: int,
    title: Optional[str] = None,
    conversation_id: Optional[str] = None,
) -> AIConversation:
    conv_id = conversation_id or str(uuid.uuid4())
    conv = AIConversation(
        id=conv_id,
        user_id=user_id,
        title=title or "New Conversation",
        created_at=datetime.utcnow(),
        updated_at=datetime.utcnow(),
    )
    db.add(conv)
    db.commit()
    db.refresh(conv)
    return conv


def get_conversation(
    db: Session,
    conversation_id: str,
    user_id: int,
) -> Optional[AIConversation]:
    """Strict user isolation: retrieves conversation only if owned by user_id."""
    return (
        db.query(AIConversation)
        .filter(AIConversation.id == conversation_id, AIConversation.user_id == user_id)
        .first()
    )


def list_conversations(
    db: Session,
    user_id: int,
    search: Optional[str] = None,
    limit: int = 50,
) -> List[AIConversation]:
    query = (
        db.query(AIConversation)
        .filter(AIConversation.user_id == user_id)
    )
    if search and search.strip():
        term = f"%{search.strip()}%"
        query = query.filter(AIConversation.title.ilike(term))
    return query.order_by(desc(AIConversation.updated_at)).limit(limit).all()


def update_conversation_title(
    db: Session,
    conversation: AIConversation,
    title: str,
) -> AIConversation:
    conversation.title = title.strip()
    conversation.updated_at = datetime.utcnow()
    db.add(conversation)
    db.commit()
    db.refresh(conversation)
    return conversation


def delete_conversation(
    db: Session,
    conversation: AIConversation,
) -> None:
    db.delete(conversation)
    db.commit()


def clear_conversation_messages(
    db: Session,
    conversation: AIConversation,
) -> None:
    db.query(AIConversationMessage).filter(
        AIConversationMessage.conversation_id == conversation.id,
        AIConversationMessage.user_id == conversation.user_id,
    ).delete(synchronize_session=False)
    conversation.updated_at = datetime.utcnow()
    db.add(conversation)
    db.commit()


def append_message(
    db: Session,
    conversation_id: str,
    user_id: int,
    role: str,
    content: str,
    provider: Optional[str] = None,
    model: Optional[str] = None,
    source: Optional[str] = None,
    safety_notice: Optional[str] = None,
) -> AIConversationMessage:
    msg = AIConversationMessage(
        conversation_id=conversation_id,
        user_id=user_id,
        role=role,
        content=content,
        provider=provider,
        model=model,
        source=source,
        safety_notice=safety_notice,
        created_at=datetime.utcnow(),
    )
    db.add(msg)
    # Touch conversation updated_at
    conv = db.query(AIConversation).filter(AIConversation.id == conversation_id).first()
    if conv:
        conv.updated_at = datetime.utcnow()
        # Auto-title if it's currently the default and user message
        if conv.title == "New Conversation" and role == "user":
            cleaned = content.strip().replace("\n", " ")
            conv.title = (cleaned[:40] + "...") if len(cleaned) > 40 else cleaned
        db.add(conv)
    db.commit()
    db.refresh(msg)
    return msg


def get_conversation_context_messages(
    db: Session,
    conversation_id: str,
    user_id: int,
    limit: int = 6,
) -> List[AIConversationMessage]:
    """Returns recent message history in chronological order for multi-turn context."""
    messages = (
        db.query(AIConversationMessage)
        .filter(
            AIConversationMessage.conversation_id == conversation_id,
            AIConversationMessage.user_id == user_id,
        )
        .order_by(desc(AIConversationMessage.created_at))
        .limit(limit)
        .all()
    )
    return list(reversed(messages))
