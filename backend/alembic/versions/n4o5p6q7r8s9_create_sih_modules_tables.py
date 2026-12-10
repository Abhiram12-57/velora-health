"""create sih modules tables for stress assessment and clinical trials

Revision ID: n4o5p6q7r8s9
Revises: m3n4o5p6q7r8
Create Date: 2026-09-30 11:00:00.000000

"""
from alembic import op
import sqlalchemy as sa


revision = 'n4o5p6q7r8s9'
down_revision = ('m3n4o5p6q7r8', '9de217bad437')
branch_labels = None
depends_on = None


def upgrade() -> None:
    # 1. Stress Assessments (SIH26093)
    op.create_table(
        'stress_assessments',
        sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('patient_id', sa.Integer(), nullable=True),
        sa.Column('assessment_type', sa.String(length=60), nullable=False, server_default='STRESS_TRAUMA_SCREENING'),
        sa.Column('total_score', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('max_possible_score', sa.Integer(), nullable=False, server_default='100'),
        sa.Column('percentage_score', sa.Float(), nullable=False, server_default='0.0'),
        sa.Column('severity_level', sa.String(length=50), nullable=False, server_default='MINIMAL'),
        sa.Column('high_risk_flag', sa.Boolean(), nullable=False, server_default=sa.text('0')),
        sa.Column('crisis_support_recommended', sa.Boolean(), nullable=False, server_default=sa.text('0')),
        sa.Column('crisis_helpline_info', sa.Text(), nullable=True),
        sa.Column('category_scores', sa.Text(), nullable=True),
        sa.Column('educational_guidance', sa.Text(), nullable=True),
        sa.Column('ai_explanation', sa.Text(), nullable=True),
        sa.Column('consent_given', sa.Boolean(), nullable=False, server_default=sa.text('1')),
        sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.ForeignKeyConstraint(['patient_id'], ['patients.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_stress_assessments_user_id'), 'stress_assessments', ['user_id'], unique=False)
    op.create_index(op.f('ix_stress_assessments_patient_id'), 'stress_assessments', ['patient_id'], unique=False)

    op.create_table(
        'stress_assessment_responses',
        sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
        sa.Column('assessment_id', sa.Integer(), nullable=False),
        sa.Column('question_id', sa.String(length=50), nullable=False),
        sa.Column('category', sa.String(length=50), nullable=False),
        sa.Column('question_text', sa.Text(), nullable=False),
        sa.Column('selected_option', sa.String(length=100), nullable=False),
        sa.Column('score_value', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('is_safety_trigger', sa.Boolean(), nullable=False, server_default=sa.text('0')),
        sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.ForeignKeyConstraint(['assessment_id'], ['stress_assessments.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_stress_assessment_responses_assessment_id'), 'stress_assessment_responses', ['assessment_id'], unique=False)

    # 2. Clinical Trials & CTMS (SIH26046)
    op.create_table(
        'clinical_trials',
        sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
        sa.Column('trial_id', sa.String(length=100), nullable=False),
        sa.Column('title', sa.String(length=255), nullable=False),
        sa.Column('acronym', sa.String(length=60), nullable=True),
        sa.Column('objectives', sa.Text(), nullable=False),
        sa.Column('study_phase', sa.String(length=50), nullable=False, server_default='Phase II'),
        sa.Column('sponsor', sa.String(length=150), nullable=False, server_default='All India Institute of Ayurveda (AIIA)'),
        sa.Column('principal_investigator', sa.String(length=150), nullable=False),
        sa.Column('pi_user_id', sa.Integer(), nullable=True),
        sa.Column('intervention_type', sa.String(length=100), nullable=False, server_default='Ayurvedic Formulation'),
        sa.Column('intervention_details', sa.Text(), nullable=True),
        sa.Column('eligibility_criteria', sa.Text(), nullable=True),
        sa.Column('target_sample_size', sa.Integer(), nullable=False, server_default='100'),
        sa.Column('enrolled_count', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('study_duration_months', sa.Integer(), nullable=False, server_default='12'),
        sa.Column('start_date', sa.Date(), nullable=True),
        sa.Column('expected_end_date', sa.Date(), nullable=True),
        sa.Column('status', sa.String(length=50), nullable=False, server_default='Planning'),
        sa.Column('is_demo', sa.Boolean(), nullable=False, server_default=sa.text('0')),
        sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.ForeignKeyConstraint(['pi_user_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('trial_id')
    )
    op.create_index(op.f('ix_clinical_trials_trial_id'), 'clinical_trials', ['trial_id'], unique=True)

    op.create_table(
        'trial_protocols',
        sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
        sa.Column('trial_id', sa.Integer(), nullable=False),
        sa.Column('version', sa.String(length=20), nullable=False, server_default='1.0'),
        sa.Column('amendment_number', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('primary_endpoints', sa.Text(), nullable=False),
        sa.Column('secondary_endpoints', sa.Text(), nullable=True),
        sa.Column('visit_schedule', sa.Text(), nullable=True),
        sa.Column('assessments_schedule', sa.Text(), nullable=True),
        sa.Column('approval_status', sa.String(length=50), nullable=False, server_default='Approved'),
        sa.Column('effective_date', sa.Date(), nullable=True),
        sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.ForeignKeyConstraint(['trial_id'], ['clinical_trials.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_trial_protocols_trial_id'), 'trial_protocols', ['trial_id'], unique=False)

    op.create_table(
        'research_sites',
        sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
        sa.Column('trial_id', sa.Integer(), nullable=False),
        sa.Column('site_code', sa.String(length=50), nullable=False),
        sa.Column('facility_name', sa.String(length=200), nullable=False),
        sa.Column('organization', sa.String(length=150), nullable=False),
        sa.Column('city', sa.String(length=100), nullable=False),
        sa.Column('state', sa.String(length=100), nullable=False),
        sa.Column('investigator_name', sa.String(length=150), nullable=False),
        sa.Column('coordinator_name', sa.String(length=150), nullable=True),
        sa.Column('target_participants', sa.Integer(), nullable=False, server_default='50'),
        sa.Column('enrolled_participants', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('status', sa.String(length=50), nullable=False, server_default='Active'),
        sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.ForeignKeyConstraint(['trial_id'], ['clinical_trials.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_research_sites_trial_id'), 'research_sites', ['trial_id'], unique=False)

    op.create_table(
        'trial_participants',
        sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
        sa.Column('trial_id', sa.Integer(), nullable=False),
        sa.Column('site_id', sa.Integer(), nullable=False),
        sa.Column('subject_id', sa.String(length=50), nullable=False),
        sa.Column('patient_id', sa.Integer(), nullable=True),
        sa.Column('screening_date', sa.Date(), nullable=True),
        sa.Column('consent_obtained', sa.Boolean(), nullable=False, server_default=sa.text('1')),
        sa.Column('consent_date', sa.Date(), nullable=True),
        sa.Column('randomization_group', sa.String(length=100), nullable=True),
        sa.Column('screening_status', sa.String(length=50), nullable=False, server_default='Eligible'),
        sa.Column('study_status', sa.String(length=50), nullable=False, server_default='Enrolled'),
        sa.Column('is_demo', sa.Boolean(), nullable=False, server_default=sa.text('0')),
        sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.ForeignKeyConstraint(['patient_id'], ['patients.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['site_id'], ['research_sites.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['trial_id'], ['clinical_trials.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_trial_participants_trial_id'), 'trial_participants', ['trial_id'], unique=False)
    op.create_index(op.f('ix_trial_participants_site_id'), 'trial_participants', ['site_id'], unique=False)
    op.create_index(op.f('ix_trial_participants_subject_id'), 'trial_participants', ['subject_id'], unique=False)

    op.create_table(
        'trial_visits',
        sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
        sa.Column('participant_id', sa.Integer(), nullable=False),
        sa.Column('trial_id', sa.Integer(), nullable=False),
        sa.Column('visit_name', sa.String(length=100), nullable=False),
        sa.Column('visit_number', sa.Integer(), nullable=False, server_default='1'),
        sa.Column('planned_date', sa.Date(), nullable=False),
        sa.Column('actual_date', sa.Date(), nullable=True),
        sa.Column('status', sa.String(length=50), nullable=False, server_default='Scheduled'),
        sa.Column('crf_status', sa.String(length=50), nullable=False, server_default='Pending'),
        sa.Column('clinical_notes', sa.Text(), nullable=True),
        sa.Column('missing_data_items', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.ForeignKeyConstraint(['participant_id'], ['trial_participants.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['trial_id'], ['clinical_trials.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_trial_visits_participant_id'), 'trial_visits', ['participant_id'], unique=False)

    op.create_table(
        'protocol_deviations',
        sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
        sa.Column('trial_id', sa.Integer(), nullable=False),
        sa.Column('site_id', sa.Integer(), nullable=True),
        sa.Column('participant_id', sa.Integer(), nullable=True),
        sa.Column('deviation_code', sa.String(length=50), nullable=False),
        sa.Column('category', sa.String(length=100), nullable=False),
        sa.Column('severity', sa.String(length=50), nullable=False, server_default='Minor'),
        sa.Column('description', sa.Text(), nullable=False),
        sa.Column('identified_date', sa.Date(), nullable=False),
        sa.Column('corrective_action', sa.Text(), nullable=True),
        sa.Column('preventive_action', sa.Text(), nullable=True),
        sa.Column('status', sa.String(length=50), nullable=False, server_default='Open'),
        sa.Column('resolved_date', sa.Date(), nullable=True),
        sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.ForeignKeyConstraint(['participant_id'], ['trial_participants.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['site_id'], ['research_sites.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['trial_id'], ['clinical_trials.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_protocol_deviations_trial_id'), 'protocol_deviations', ['trial_id'], unique=False)

    op.create_table(
        'ethics_submissions',
        sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
        sa.Column('trial_id', sa.Integer(), nullable=False),
        sa.Column('committee_name', sa.String(length=200), nullable=False),
        sa.Column('submission_number', sa.String(length=100), nullable=False),
        sa.Column('submitted_date', sa.Date(), nullable=False),
        sa.Column('status', sa.String(length=50), nullable=False, server_default='Submitted'),
        sa.Column('approval_number', sa.String(length=100), nullable=True),
        sa.Column('approval_date', sa.Date(), nullable=True),
        sa.Column('valid_until', sa.Date(), nullable=True),
        sa.Column('review_comments', sa.Text(), nullable=True),
        sa.Column('document_reference', sa.String(length=255), nullable=True),
        sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.ForeignKeyConstraint(['trial_id'], ['clinical_trials.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_ethics_submissions_trial_id'), 'ethics_submissions', ['trial_id'], unique=False)

    op.create_table(
        'regulatory_submissions',
        sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
        sa.Column('trial_id', sa.Integer(), nullable=False),
        sa.Column('ctri_registration_number', sa.String(length=100), nullable=True),
        sa.Column('ctri_status', sa.String(length=50), nullable=False, server_default='Registered'),
        sa.Column('submission_date', sa.Date(), nullable=True),
        sa.Column('registration_date', sa.Date(), nullable=True),
        sa.Column('ndct_compliance_status', sa.String(length=50), nullable=False, server_default='Compliant'),
        sa.Column('ndct_checklist_summary', sa.Text(), nullable=True),
        sa.Column('annual_report_due_date', sa.Date(), nullable=True),
        sa.Column('regulatory_notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.ForeignKeyConstraint(['trial_id'], ['clinical_trials.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_regulatory_submissions_trial_id'), 'regulatory_submissions', ['trial_id'], unique=False)

    op.create_table(
        'adverse_events',
        sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
        sa.Column('trial_id', sa.Integer(), nullable=False),
        sa.Column('participant_id', sa.Integer(), nullable=False),
        sa.Column('ae_code', sa.String(length=50), nullable=False),
        sa.Column('term', sa.String(length=200), nullable=False),
        sa.Column('is_serious', sa.Boolean(), nullable=False, server_default=sa.text('0')),
        sa.Column('seriousness_criteria', sa.String(length=100), nullable=True),
        sa.Column('severity', sa.String(length=50), nullable=False, server_default='Mild'),
        sa.Column('onset_date', sa.Date(), nullable=False),
        sa.Column('resolution_date', sa.Date(), nullable=True),
        sa.Column('suspected_intervention', sa.String(length=200), nullable=False),
        sa.Column('causality_assessment', sa.String(length=50), nullable=False, server_default='Possible'),
        sa.Column('outcome', sa.String(length=50), nullable=False, server_default='Recovering'),
        sa.Column('action_taken_with_study_drug', sa.String(length=100), nullable=False, server_default='Dose Not Changed'),
        sa.Column('reported_to_ethics', sa.Boolean(), nullable=False, server_default=sa.text('1')),
        sa.Column('reported_to_cdsco', sa.Boolean(), nullable=False, server_default=sa.text('0')),
        sa.Column('status', sa.String(length=50), nullable=False, server_default='Open'),
        sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.ForeignKeyConstraint(['participant_id'], ['trial_participants.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['trial_id'], ['clinical_trials.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_adverse_events_trial_id'), 'adverse_events', ['trial_id'], unique=False)
    op.create_index(op.f('ix_adverse_events_participant_id'), 'adverse_events', ['participant_id'], unique=False)

    op.create_table(
        'trial_milestones',
        sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
        sa.Column('trial_id', sa.Integer(), nullable=False),
        sa.Column('title', sa.String(length=150), nullable=False),
        sa.Column('target_date', sa.Date(), nullable=False),
        sa.Column('completed_date', sa.Date(), nullable=True),
        sa.Column('status', sa.String(length=50), nullable=False, server_default='Pending'),
        sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.ForeignKeyConstraint(['trial_id'], ['clinical_trials.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_trial_milestones_trial_id'), 'trial_milestones', ['trial_id'], unique=False)

    op.create_table(
        'trial_documents',
        sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
        sa.Column('trial_id', sa.Integer(), nullable=False),
        sa.Column('title', sa.String(length=200), nullable=False),
        sa.Column('document_type', sa.String(length=100), nullable=False),
        sa.Column('file_path', sa.String(length=255), nullable=False),
        sa.Column('file_type', sa.String(length=20), nullable=False, server_default='pdf'),
        sa.Column('file_size', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('extracted_text', sa.Text(), nullable=True),
        sa.Column('ai_summary', sa.Text(), nullable=True),
        sa.Column('uploaded_by_user_id', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.ForeignKeyConstraint(['trial_id'], ['clinical_trials.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['uploaded_by_user_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_trial_documents_trial_id'), 'trial_documents', ['trial_id'], unique=False)

    op.create_table(
        'trial_audit_events',
        sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
        sa.Column('trial_id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=True),
        sa.Column('action', sa.String(length=100), nullable=False),
        sa.Column('entity_type', sa.String(length=100), nullable=False),
        sa.Column('entity_id', sa.String(length=50), nullable=False),
        sa.Column('details', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.ForeignKeyConstraint(['trial_id'], ['clinical_trials.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_trial_audit_events_trial_id'), 'trial_audit_events', ['trial_id'], unique=False)


def downgrade() -> None:
    op.drop_table('trial_audit_events')
    op.drop_table('trial_documents')
    op.drop_table('trial_milestones')
    op.drop_table('adverse_events')
    op.drop_table('regulatory_submissions')
    op.drop_table('ethics_submissions')
    op.drop_table('protocol_deviations')
    op.drop_table('trial_visits')
    op.drop_table('trial_participants')
    op.drop_table('research_sites')
    op.drop_table('trial_protocols')
    op.drop_table('clinical_trials')
    op.drop_table('stress_assessment_responses')
    op.drop_table('stress_assessments')
