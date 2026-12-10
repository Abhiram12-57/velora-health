from typing import List, Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile, status
from fastapi.responses import FileResponse, Response
from sqlalchemy.orm import Session

from app.auth.dependencies import get_current_user
from app.db.database import get_db
from app.models.medical_document import DocumentCategory
from app.models.user import User
from app.schemas.medical_document import (
    MedicalDocumentResponse,
    MedicalDocumentUpdate,
    MedicalDocumentUpload,
)
from app.services.medical_document_service import (
    delete_visible_document,
    get_visible_document,
    list_medical_record_documents,
    list_patient_documents,
    list_visible_documents,
    update_visible_document,
    upload_medical_document,
)
from app.services.document_storage import document_storage

router = APIRouter(
    tags=["Documents"],
)


@router.post(
    "/documents/upload",
    response_model=MedicalDocumentResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Upload a medical document",
)
def upload_document(
    patient_id: int = Form(...),
    document_category: str = Form(...),
    doctor_id: Optional[int] = Form(default=None),
    medical_record_id: Optional[int] = Form(default=None),
    description: Optional[str] = Form(default=None),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    cat_clean = document_category.strip()
    matched_category = DocumentCategory.OTHER
    for enum_item in DocumentCategory:
        if enum_item.value.lower() in cat_clean.lower() or cat_clean.lower() in enum_item.value.lower():
            matched_category = enum_item
            break

    document = MedicalDocumentUpload(
        patient_id=patient_id,
        doctor_id=doctor_id,
        medical_record_id=medical_record_id,
        document_category=matched_category,
        description=description,
    )
    return upload_medical_document(db, current_user, document, file)


@router.get(
    "/documents/me",
    response_model=List[MedicalDocumentResponse],
    summary="List documents visible to the current user",
)
def read_my_documents(
    patient_id: Optional[int] = Query(default=None, gt=0),
    doctor_id: Optional[int] = Query(default=None, gt=0),
    medical_record_id: Optional[int] = Query(default=None, gt=0),
    document_category: Optional[DocumentCategory] = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return list_visible_documents(
        db,
        current_user,
        patient_id=patient_id,
        doctor_id=doctor_id,
        medical_record_id=medical_record_id,
        document_category=document_category,
    )


@router.get(
    "/documents/{document_id}",
    response_model=MedicalDocumentResponse,
    summary="Read document metadata",
)
def read_document(
    document_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return get_visible_document(db, current_user, document_id)


@router.patch(
    "/documents/{document_id}",
    response_model=MedicalDocumentResponse,
    summary="Update document metadata",
)
def update_document(
    document_id: int,
    payload: MedicalDocumentUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    from app.services.medical_document_service import update_visible_document
    return update_visible_document(
        db,
        current_user,
        document_id=document_id,
        document_category=payload.document_category,
        description=payload.description,
    )


@router.delete(
    "/documents/{document_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete a document",
)
def delete_document(
    document_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    delete_visible_document(db, current_user, document_id)
    return None



@router.get(
    "/patients/{patient_id}/documents",
    response_model=List[MedicalDocumentResponse],
    summary="List documents for one patient",
)
def read_patient_documents(
    patient_id: int,
    document_category: Optional[DocumentCategory] = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return list_patient_documents(
        db,
        current_user,
        patient_id=patient_id,
        document_category=document_category,
    )


@router.get(
    "/medical-records/{medical_record_id}/documents",
    response_model=List[MedicalDocumentResponse],
    summary="List documents for one medical record",
)
def read_medical_record_documents(
    medical_record_id: int,
    document_category: Optional[DocumentCategory] = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return list_medical_record_documents(
        db,
        current_user,
        medical_record_id=medical_record_id,
        document_category=document_category,
    )


@router.get(
    "/documents/{document_id}/download",
    summary="Download a document",
)
def download_document(
    document_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    document = get_visible_document(db, current_user, document_id)
    if document.file_content is not None:
        from urllib.parse import quote

        filename = (document.original_filename or "document").replace("\r", "").replace("\n", "").replace('"', "")
        return Response(
            content=document.file_content,
            media_type=document.mime_type or "application/octet-stream",
            headers={
                "Content-Disposition": f"attachment; filename*=UTF-8''{quote(filename)}",
                "X-Content-Type-Options": "nosniff",
            },
        )
    file_path = document_storage.upload_root.parent / document.storage_path
    
    if not file_path.exists():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="File not found",
        )
    
    return FileResponse(
        path=file_path,
        filename=document.original_filename,
        media_type=document.mime_type,
    )
