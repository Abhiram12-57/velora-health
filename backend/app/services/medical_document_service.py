from typing import Optional

from fastapi import HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.crud.doctor import get_doctor, get_doctor_by_user
from app.crud.medical_document import (
    apply_medical_document_filters,
    create_medical_document,
    delete_medical_document,
    get_medical_document,
    list_medical_documents,
    medical_document_query,
)
from app.crud.medical_record import get_medical_record
from app.crud.patient import get_patient, get_patient_by_user
from app.models.appointment import Appointment
from app.models.medical_document import DocumentCategory, MedicalDocument
from app.models.user import User, UserRole
from app.schemas.medical_document import MedicalDocumentUpload
from app.services.document_storage import document_storage


def _doctor_has_patient(db: Session, doctor_id: int, patient_id: int) -> bool:
    return (
        db.query(Appointment)
        .filter(Appointment.doctor_id == doctor_id)
        .filter(Appointment.patient_id == patient_id)
        .first()
        is not None
    )


def _resolve_doctor_id(
    db: Session,
    current_user: User,
    document: MedicalDocumentUpload,
) -> Optional[int]:
    patient = get_patient(db, document.patient_id)
    if patient is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Patient profile not found",
        )

    medical_record = None
    if document.medical_record_id is not None:
        medical_record = get_medical_record(db, document.medical_record_id)
        if medical_record is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Medical record not found",
            )
        if medical_record.patient_id != document.patient_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Medical record does not belong to the selected patient",
            )
        if document.doctor_id is not None and document.doctor_id != medical_record.doctor_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Doctor does not match the selected medical record",
            )
        return medical_record.doctor_id

    if current_user.role == UserRole.DOCTOR and current_user.doctor_profile:
        return current_user.doctor_profile.id

    if current_user.role == UserRole.PATIENT:
        current_patient = get_patient_by_user(db, current_user.id)
        if current_patient is None or current_patient.id != document.patient_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Patients can upload only their own documents",
            )
        return None

    if document.doctor_id is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="doctor_id is required when no medical_record_id is provided",
        )

    doctor = get_doctor(db, document.doctor_id)
    if doctor is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Doctor profile not found",
        )

    return doctor.id


def _ensure_can_upload(
    db: Session,
    current_user: User,
    patient_id: int,
    doctor_id: Optional[int],
) -> None:
    if current_user.role == UserRole.ADMIN:
        return

    if current_user.role == UserRole.PATIENT:
        current_patient = get_patient_by_user(db, current_user.id)
        if current_patient is None or current_patient.id != patient_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Patients can upload only their own documents",
            )
        return

    if current_user.role != UserRole.DOCTOR or current_user.doctor_profile is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only assigned doctors or admins can upload documents",
        )

    if doctor_id is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="doctor_id is required when no medical_record_id is provided",
        )

    if current_user.doctor_profile.id != doctor_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Doctors can upload documents only for their own patients",
        )

    if not _doctor_has_patient(db, doctor_id, patient_id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Doctors can upload documents only for assigned patients",
        )


def _ensure_can_view_document(
    db: Session,
    current_user: User,
    document: MedicalDocument,
) -> None:
    if current_user.role == UserRole.ADMIN:
        return

    if current_user.role == UserRole.PATIENT:
        patient = get_patient_by_user(db, current_user.id)
        if patient and patient.id == document.patient_id:
            return

    if current_user.role == UserRole.DOCTOR and current_user.doctor_profile:
        if current_user.doctor_profile.id == document.doctor_id:
            return

    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="Not authorized to access this document",
    )


def _ensure_can_delete_document(
    db: Session,
    current_user: User,
    document: MedicalDocument,
) -> None:
    if current_user.role == UserRole.ADMIN:
        return

    if current_user.role == UserRole.PATIENT:
        patient = get_patient_by_user(db, current_user.id)
        if patient and patient.id == document.patient_id:
            return

    if current_user.role == UserRole.DOCTOR and current_user.doctor_profile:
        if current_user.doctor_profile.id == document.doctor_id:
            return

    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="Only assigned doctors or admins can delete documents",
    )


def upload_medical_document(
    db: Session,
    current_user: User,
    document: MedicalDocumentUpload,
    file: UploadFile,
) -> MedicalDocument:
    doctor_id = _resolve_doctor_id(db, current_user, document)
    _ensure_can_upload(db, current_user, document.patient_id, doctor_id)

    file_type = document_storage.validate_file(
        file.filename or "",
        file.content_type or "",
    )
    filename = document_storage.build_filename(file_type)
    storage_path, file_size = document_storage.save(
        document.patient_id,
        filename,
        file.file,
    )

    try:
        return create_medical_document(
            db,
            document=document,
            doctor_id=doctor_id,
            uploaded_by=current_user.id,
            filename=filename,
            original_filename=file.filename or filename,
            file_type=file_type,
            mime_type=file.content_type or "",
            file_size=file_size,
            storage_path=storage_path,
        )
    except Exception:
        document_storage.delete(storage_path)
        raise


def get_visible_document(
    db: Session,
    current_user: User,
    document_id: int,
) -> MedicalDocument:
    document = get_medical_document(db, document_id)

    if document is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Document not found",
        )

    _ensure_can_view_document(db, current_user, document)
    return document


def delete_visible_document(
    db: Session,
    current_user: User,
    document_id: int,
) -> None:
    document = get_visible_document(db, current_user, document_id)
    _ensure_can_delete_document(db, current_user, document)
    storage_path = document.storage_path
    delete_medical_document(db, document)
    document_storage.delete(storage_path)


def update_visible_document(
    db: Session,
    current_user: User,
    document_id: int,
    document_category: Optional[DocumentCategory] = None,
    description: Optional[str] = None,
) -> MedicalDocument:
    from app.crud.medical_document import update_medical_document
    document = get_visible_document(db, current_user, document_id)
    _ensure_can_delete_document(db, current_user, document)
    return update_medical_document(
        db,
        document,
        document_category=document_category,
        description=description,
    )



def list_visible_documents(
    db: Session,
    current_user: User,
    patient_id: Optional[int] = None,
    doctor_id: Optional[int] = None,
    medical_record_id: Optional[int] = None,
    document_category: Optional[DocumentCategory] = None,
):
    if current_user.role == UserRole.ADMIN:
        return list_medical_documents(
            db,
            patient_id=patient_id,
            doctor_id=doctor_id,
            medical_record_id=medical_record_id,
            document_category=document_category,
        )

    if current_user.role == UserRole.PATIENT:
        patient = get_patient_by_user(db, current_user.id)
        if patient is None:
            return []
        patient_id = patient.id

    elif current_user.role == UserRole.DOCTOR:
        doctor = get_doctor_by_user(db, current_user.id)
        if doctor is None:
            return []
        doctor_id = doctor.id

    query = apply_medical_document_filters(
        medical_document_query(db),
        patient_id=patient_id,
        doctor_id=doctor_id,
        medical_record_id=medical_record_id,
        document_category=document_category,
    )

    return query.order_by(MedicalDocument.upload_date.desc()).all()


def list_patient_documents(
    db: Session,
    current_user: User,
    patient_id: int,
    document_category: Optional[DocumentCategory] = None,
):
    patient = get_patient(db, patient_id)

    if patient is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Patient profile not found",
        )

    if current_user.role == UserRole.PATIENT:
        current_patient = get_patient_by_user(db, current_user.id)
        if current_patient is None or current_patient.id != patient_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Patients can view only their own documents",
            )

    return list_visible_documents(
        db,
        current_user,
        patient_id=patient_id,
        document_category=document_category,
    )


def list_medical_record_documents(
    db: Session,
    current_user: User,
    medical_record_id: int,
    document_category: Optional[DocumentCategory] = None,
):
    medical_record = get_medical_record(db, medical_record_id)

    if medical_record is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Medical record not found",
        )

    return list_visible_documents(
        db,
        current_user,
        medical_record_id=medical_record_id,
        document_category=document_category,
    )
