"""create abdm tables

Revision ID: l2m3n4o5p6q7
Revises: k1l2m3n4o5p6
Create Date: 2026-09-05 00:00:00.000000
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "l2m3n4o5p6q7"
down_revision: Union[str, Sequence[str], None] = "k1l2m3n4o5p6"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # 1. abdm_connections
    op.create_table(
        "abdm_connections",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("client_id", sa.String(length=100), nullable=False),
        sa.Column("mode", sa.String(length=30), nullable=False, server_default="sandbox"),
        sa.Column("status", sa.String(length=30), nullable=False, server_default="DISCONNECTED"),
        sa.Column("last_heartbeat", sa.DateTime(), nullable=True),
        sa.Column("active_token_expires_at", sa.DateTime(), nullable=True),
        sa.Column("metadata_info", sa.JSON(), nullable=True),
        sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.text("CURRENT_TIMESTAMP")),
        sa.Column("updated_at", sa.DateTime(), nullable=False, server_default=sa.text("CURRENT_TIMESTAMP")),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_abdm_connections_id"), "abdm_connections", ["id"], unique=False)

    # 2. abdm_patient_links
    op.create_table(
        "abdm_patient_links",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("patient_id", sa.Integer(), nullable=False),
        sa.Column("abha_number", sa.String(length=30), nullable=False),
        sa.Column("abha_address", sa.String(length=100), nullable=False),
        sa.Column("link_status", sa.String(length=30), nullable=False, server_default="ACTIVE"),
        sa.Column("auth_method", sa.String(length=30), nullable=False, server_default="MOBILE_OTP"),
        sa.Column("linked_at", sa.DateTime(), nullable=False, server_default=sa.text("CURRENT_TIMESTAMP")),
        sa.Column("last_synced_at", sa.DateTime(), nullable=False, server_default=sa.text("CURRENT_TIMESTAMP")),
        sa.Column("consent_status", sa.String(length=30), nullable=False, server_default="ACTIVE"),
        sa.Column("profile_data", sa.JSON(), nullable=True),
        sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.text("CURRENT_TIMESTAMP")),
        sa.Column("updated_at", sa.DateTime(), nullable=False, server_default=sa.text("CURRENT_TIMESTAMP")),
        sa.ForeignKeyConstraint(["patient_id"], ["patients.id"]),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_abdm_patient_links_id"), "abdm_patient_links", ["id"], unique=False)
    op.create_index(op.f("ix_abdm_patient_links_patient_id"), "abdm_patient_links", ["patient_id"], unique=True)
    op.create_index(op.f("ix_abdm_patient_links_abha_number"), "abdm_patient_links", ["abha_number"], unique=False)
    op.create_index(op.f("ix_abdm_patient_links_abha_address"), "abdm_patient_links", ["abha_address"], unique=False)

    # 3. abdm_consents
    op.create_table(
        "abdm_consents",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("patient_id", sa.Integer(), nullable=False),
        sa.Column("consent_request_id", sa.String(length=64), nullable=False),
        sa.Column("consent_artefact_id", sa.String(length=64), nullable=True),
        sa.Column("requester_type", sa.String(length=50), nullable=False, server_default="DOCTOR"),
        sa.Column("requester_name", sa.String(length=255), nullable=False),
        sa.Column("requester_id", sa.String(length=100), nullable=False),
        sa.Column("facility_name", sa.String(length=255), nullable=False),
        sa.Column("purpose", sa.String(length=50), nullable=False, server_default="CAETR"),
        sa.Column("purpose_text", sa.String(length=255), nullable=False, server_default="Care Management & Consultation"),
        sa.Column("categories", sa.JSON(), nullable=False),
        sa.Column("status", sa.String(length=30), nullable=False, server_default="REQUESTED"),
        sa.Column("duration_type", sa.String(length=30), nullable=False, server_default="48_HOURS"),
        sa.Column("valid_from", sa.DateTime(), nullable=False, server_default=sa.text("CURRENT_TIMESTAMP")),
        sa.Column("valid_to", sa.DateTime(), nullable=False),
        sa.Column("granted_at", sa.DateTime(), nullable=True),
        sa.Column("denied_at", sa.DateTime(), nullable=True),
        sa.Column("revoked_at", sa.DateTime(), nullable=True),
        sa.Column("audit_trail", sa.JSON(), nullable=False),
        sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.text("CURRENT_TIMESTAMP")),
        sa.Column("updated_at", sa.DateTime(), nullable=False, server_default=sa.text("CURRENT_TIMESTAMP")),
        sa.ForeignKeyConstraint(["patient_id"], ["patients.id"]),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_abdm_consents_id"), "abdm_consents", ["id"], unique=False)
    op.create_index(op.f("ix_abdm_consents_patient_id"), "abdm_consents", ["patient_id"], unique=False)
    op.create_index(op.f("ix_abdm_consents_consent_request_id"), "abdm_consents", ["consent_request_id"], unique=True)
    op.create_index(op.f("ix_abdm_consents_consent_artefact_id"), "abdm_consents", ["consent_artefact_id"], unique=True)
    op.create_index(op.f("ix_abdm_consents_status"), "abdm_consents", ["status"], unique=False)

    # 4. abdm_record_references
    op.create_table(
        "abdm_record_references",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("patient_id", sa.Integer(), nullable=False),
        sa.Column("external_identifier", sa.String(length=100), nullable=False),
        sa.Column("source_system", sa.String(length=100), nullable=False, server_default="ABDM Gateway"),
        sa.Column("source_facility", sa.String(length=255), nullable=False),
        sa.Column("facility_hfr_id", sa.String(length=100), nullable=True),
        sa.Column("record_type", sa.String(length=50), nullable=False),
        sa.Column("record_date", sa.DateTime(), nullable=False),
        sa.Column("consent_reference", sa.String(length=64), nullable=True),
        sa.Column("fhir_resource_type", sa.String(length=50), nullable=False),
        sa.Column("fhir_bundle", sa.JSON(), nullable=False),
        sa.Column("summary_text", sa.Text(), nullable=True),
        sa.Column("retrieved_at", sa.DateTime(), nullable=False, server_default=sa.text("CURRENT_TIMESTAMP")),
        sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.text("CURRENT_TIMESTAMP")),
        sa.ForeignKeyConstraint(["patient_id"], ["patients.id"]),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_abdm_record_references_id"), "abdm_record_references", ["id"], unique=False)
    op.create_index(op.f("ix_abdm_record_references_patient_id"), "abdm_record_references", ["patient_id"], unique=False)
    op.create_index(op.f("ix_abdm_record_references_external_identifier"), "abdm_record_references", ["external_identifier"], unique=True)
    op.create_index(op.f("ix_abdm_record_references_record_type"), "abdm_record_references", ["record_type"], unique=False)
    op.create_index(op.f("ix_abdm_record_references_record_date"), "abdm_record_references", ["record_date"], unique=False)
    op.create_index(op.f("ix_abdm_record_references_consent_reference"), "abdm_record_references", ["consent_reference"], unique=False)

    # 5. abdm_facility_references
    op.create_table(
        "abdm_facility_references",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("hfr_id", sa.String(length=100), nullable=False),
        sa.Column("facility_name", sa.String(length=255), nullable=False),
        sa.Column("facility_type", sa.String(length=50), nullable=False),
        sa.Column("state", sa.String(length=100), nullable=False),
        sa.Column("district", sa.String(length=100), nullable=False),
        sa.Column("address", sa.String(length=500), nullable=True),
        sa.Column("contact_number", sa.String(length=50), nullable=True),
        sa.Column("is_verified", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("is_demo_data", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.text("CURRENT_TIMESTAMP")),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_abdm_facility_references_id"), "abdm_facility_references", ["id"], unique=False)
    op.create_index(op.f("ix_abdm_facility_references_hfr_id"), "abdm_facility_references", ["hfr_id"], unique=True)
    op.create_index(op.f("ix_abdm_facility_references_facility_name"), "abdm_facility_references", ["facility_name"], unique=False)
    op.create_index(op.f("ix_abdm_facility_references_facility_type"), "abdm_facility_references", ["facility_type"], unique=False)
    op.create_index(op.f("ix_abdm_facility_references_state"), "abdm_facility_references", ["state"], unique=False)
    op.create_index(op.f("ix_abdm_facility_references_district"), "abdm_facility_references", ["district"], unique=False)

    # 6. abdm_professional_references
    op.create_table(
        "abdm_professional_references",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("hpr_id", sa.String(length=100), nullable=False),
        sa.Column("name", sa.String(length=255), nullable=False),
        sa.Column("registration_number", sa.String(length=100), nullable=False),
        sa.Column("system_of_medicine", sa.String(length=100), nullable=False),
        sa.Column("qualifications", sa.String(length=255), nullable=True),
        sa.Column("facility_hfr_id", sa.String(length=100), nullable=True),
        sa.Column("is_verified", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("is_demo_data", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.text("CURRENT_TIMESTAMP")),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_abdm_professional_references_id"), "abdm_professional_references", ["id"], unique=False)
    op.create_index(op.f("ix_abdm_professional_references_hpr_id"), "abdm_professional_references", ["hpr_id"], unique=True)
    op.create_index(op.f("ix_abdm_professional_references_name"), "abdm_professional_references", ["name"], unique=False)
    op.create_index(op.f("ix_abdm_professional_references_registration_number"), "abdm_professional_references", ["registration_number"], unique=False)
    op.create_index(op.f("ix_abdm_professional_references_system_of_medicine"), "abdm_professional_references", ["system_of_medicine"], unique=False)

    # 7. abdm_audit_events
    op.create_table(
        "abdm_audit_events",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("event_type", sa.String(length=50), nullable=False),
        sa.Column("patient_id", sa.Integer(), nullable=True),
        sa.Column("user_id", sa.Integer(), nullable=True),
        sa.Column("action", sa.String(length=100), nullable=False),
        sa.Column("resource_type", sa.String(length=50), nullable=False),
        sa.Column("resource_id", sa.String(length=100), nullable=True),
        sa.Column("status", sa.String(length=30), nullable=False, server_default="SUCCESS"),
        sa.Column("details", sa.JSON(), nullable=True),
        sa.Column("ip_address", sa.String(length=50), nullable=True),
        sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.text("CURRENT_TIMESTAMP")),
        sa.ForeignKeyConstraint(["patient_id"], ["patients.id"]),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_abdm_audit_events_id"), "abdm_audit_events", ["id"], unique=False)
    op.create_index(op.f("ix_abdm_audit_events_event_type"), "abdm_audit_events", ["event_type"], unique=False)
    op.create_index(op.f("ix_abdm_audit_events_patient_id"), "abdm_audit_events", ["patient_id"], unique=False)
    op.create_index(op.f("ix_abdm_audit_events_user_id"), "abdm_audit_events", ["user_id"], unique=False)
    op.create_index(op.f("ix_abdm_audit_events_created_at"), "abdm_audit_events", ["created_at"], unique=False)


def downgrade() -> None:
    op.drop_table("abdm_audit_events")
    op.drop_table("abdm_professional_references")
    op.drop_table("abdm_facility_references")
    op.drop_table("abdm_record_references")
    op.drop_table("abdm_consents")
    op.drop_table("abdm_patient_links")
    op.drop_table("abdm_connections")
