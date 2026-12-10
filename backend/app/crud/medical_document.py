from typing import Optional

from sqlalchemy.orm import Query, Session

from app.models.medical_document import DocumentCategory, MedicalDocument
from app.schemas.medical_document import MedicalDocumentUpload


def create_medical_document(
    db: Session,
    document: MedicalDocumentUpload,
    doctor_id: Optional[int],
    uploaded_by: int,
    filename: str,
    original_filename: str,
    file_type: str,
    mime_type: str,
    file_size: int,
    storage_path: str,
    file_content: bytes,
) -> MedicalDocument:
    db_document = MedicalDocument(
        patient_id=document.patient_id,
        doctor_id=doctor_id,
        medical_record_id=document.medical_record_id,
        filename=filename,
        original_filename=original_filename,
        file_type=file_type,
        mime_type=mime_type,
        file_size=file_size,
        storage_path=storage_path,
        file_content=file_content,
        document_category=document.document_category,
        uploaded_by=uploaded_by,
        description=document.description,
        is_ai_processed=False,
        ai_summary=None,
    )

    db.add(db_document)
    db.commit()
    db.refresh(db_document)

    return db_document


def get_medical_document(db: Session, document_id: int) -> MedicalDocument:
    return (
        db.query(MedicalDocument)
        .filter(MedicalDocument.id == document_id)
        .first()
    )


def delete_medical_document(db: Session, db_document: MedicalDocument) -> None:
    db.delete(db_document)
    db.commit()


def update_medical_document(
    db: Session,
    db_document: MedicalDocument,
    document_category: Optional[DocumentCategory] = None,
    description: Optional[str] = None,
) -> MedicalDocument:
    if document_category is not None:
        db_document.document_category = document_category
    if description is not None:
        db_document.description = description.strip() or None
    db.add(db_document)
    db.commit()
    db.refresh(db_document)
    return db_document



def medical_document_query(db: Session) -> Query:
    return db.query(MedicalDocument)


def apply_medical_document_filters(
    query: Query,
    patient_id: Optional[int] = None,
    doctor_id: Optional[int] = None,
    medical_record_id: Optional[int] = None,
    document_category: Optional[DocumentCategory] = None,
) -> Query:
    if patient_id is not None:
        query = query.filter(MedicalDocument.patient_id == patient_id)

    if doctor_id is not None:
        query = query.filter(MedicalDocument.doctor_id == doctor_id)

    if medical_record_id is not None:
        query = query.filter(MedicalDocument.medical_record_id == medical_record_id)

    if document_category is not None:
        query = query.filter(MedicalDocument.document_category == document_category)

    return query


def list_medical_documents(
    db: Session,
    patient_id: Optional[int] = None,
    doctor_id: Optional[int] = None,
    medical_record_id: Optional[int] = None,
    document_category: Optional[DocumentCategory] = None,
):
    query = apply_medical_document_filters(
        medical_document_query(db),
        patient_id=patient_id,
        doctor_id=doctor_id,
        medical_record_id=medical_record_id,
        document_category=document_category,
    )

    return query.order_by(MedicalDocument.upload_date.desc()).all()
