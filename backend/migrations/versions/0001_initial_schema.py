"""initial schema

Revision ID: 0001
Revises: 

"""
from alembic import op
import sqlalchemy as sa
from geoalchemy2 import Geography
from pgvector.sqlalchemy import VECTOR
from sqlalchemy.dialects import postgresql

revision = '0001'
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("CREATE EXTENSION IF NOT EXISTS postgis")
    op.execute("CREATE EXTENSION IF NOT EXISTS vector")

    op.create_table('accounts',
        sa.Column('id', sa.Uuid(), server_default=sa.text('gen_random_uuid()'), nullable=False),
        sa.Column('email', sa.String(length=320), nullable=False),
        sa.Column('password_hash', sa.String(length=255), nullable=False),
        sa.Column('role', sa.Enum('user', 'business', 'admin', name='role', native_enum=False, create_constraint=True, length=30), nullable=False),
        sa.Column('display_name', sa.String(length=120), nullable=False),
        sa.Column('language', sa.Enum('fr', 'ar', 'en', 'aeb-Arab', 'aeb-Latn', name='language', native_enum=False, create_constraint=True, length=30), server_default='fr', nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('clock_timestamp()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('clock_timestamp()'), nullable=False),
        sa.PrimaryKeyConstraint('id', name=op.f('pk_accounts'))
    )
    op.create_index('uq_accounts_email_lower', 'accounts', [sa.literal_column('lower(email)')], unique=True)
    op.create_table('criteria',
        sa.Column('code', sa.String(length=40), nullable=False),
        sa.Column('position', sa.SmallInteger(), nullable=False),
        sa.Column('auditor_note', sa.Text(), nullable=False),
        sa.PrimaryKeyConstraint('code', name=op.f('pk_criteria'))
    )
    op.create_table('needs',
        sa.Column('code', sa.String(length=40), nullable=False),
        sa.Column('position', sa.SmallInteger(), nullable=False),
        sa.PrimaryKeyConstraint('code', name=op.f('pk_needs'))
    )
    op.create_table('results',
        sa.Column('code', sa.String(length=40), nullable=False),
        sa.Column('position', sa.SmallInteger(), nullable=False),
        sa.PrimaryKeyConstraint('code', name=op.f('pk_results'))
    )
    op.create_table('criterion_names',
        sa.Column('criterion_code', sa.String(length=40), nullable=False),
        sa.Column('language', sa.Enum('fr', 'ar', 'en', 'aeb-Arab', 'aeb-Latn', name='language', native_enum=False, create_constraint=True, length=30), nullable=False),
        sa.Column('name', sa.String(length=120), nullable=False),
        sa.Column('needs_review', sa.Boolean(), server_default=sa.text('true'), nullable=False),
        sa.ForeignKeyConstraint(['criterion_code'], ['criteria.code'], name=op.f('fk_criterion_names_criterion_code'), ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('criterion_code', 'language', name=op.f('pk_criterion_names'))
    )
    op.create_table('criterion_needs',
        sa.Column('criterion_code', sa.String(length=40), nullable=False),
        sa.Column('need_code', sa.String(length=40), nullable=False),
        sa.Column('is_confirmed', sa.Boolean(), server_default=sa.text('false'), nullable=False),
        sa.ForeignKeyConstraint(['criterion_code'], ['criteria.code'], name=op.f('fk_criterion_needs_criterion_code'), ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['need_code'], ['needs.code'], name=op.f('fk_criterion_needs_need_code'), ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('criterion_code', 'need_code', name=op.f('pk_criterion_needs'))
    )
    op.create_table('criterion_results',
        sa.Column('criterion_code', sa.String(length=40), nullable=False),
        sa.Column('result_code', sa.String(length=40), nullable=False),
        sa.ForeignKeyConstraint(['criterion_code'], ['criteria.code'], name=op.f('fk_criterion_results_criterion_code'), ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['result_code'], ['results.code'], name=op.f('fk_criterion_results_result_code'), ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('criterion_code', 'result_code', name=op.f('pk_criterion_results'))
    )
    op.create_geospatial_table('establishments',
        sa.Column('id', sa.Uuid(), server_default=sa.text('gen_random_uuid()'), nullable=False),
        sa.Column('owner_id', sa.Uuid(), nullable=False),
        sa.Column('name', sa.String(length=200), nullable=False),
        sa.Column('category', sa.String(length=50), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('address', sa.String(length=300), nullable=False),
        sa.Column('city', sa.String(length=100), nullable=False),
        sa.Column('phone', sa.String(length=30), nullable=True),
        sa.Column('position', Geography(geometry_type='POINT', srid=4326, dimension=2, spatial_index=False, from_text='ST_GeogFromText', name='geography', nullable=False), nullable=False),
        sa.Column('visible_on_map', sa.Boolean(), server_default=sa.text('false'), nullable=False),
        sa.Column('is_sample', sa.Boolean(), server_default=sa.text('false'), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('clock_timestamp()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('clock_timestamp()'), nullable=False),
        sa.ForeignKeyConstraint(['owner_id'], ['accounts.id'], name=op.f('fk_establishments_owner_id')),
        sa.PrimaryKeyConstraint('id', name=op.f('pk_establishments'))
    )
    op.create_geospatial_index('idx_establishments_position', 'establishments', ['position'], unique=False, postgresql_using='gist', postgresql_ops={})
    op.create_index(op.f('ix_establishments_category'), 'establishments', ['category'], unique=False)
    op.create_index(op.f('ix_establishments_owner_id'), 'establishments', ['owner_id'], unique=False)
    op.create_table('need_names',
        sa.Column('need_code', sa.String(length=40), nullable=False),
        sa.Column('language', sa.Enum('fr', 'ar', 'en', 'aeb-Arab', 'aeb-Latn', name='language', native_enum=False, create_constraint=True, length=30), nullable=False),
        sa.Column('name', sa.String(length=120), nullable=False),
        sa.Column('needs_review', sa.Boolean(), server_default=sa.text('true'), nullable=False),
        sa.ForeignKeyConstraint(['need_code'], ['needs.code'], name=op.f('fk_need_names_need_code'), ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('need_code', 'language', name=op.f('pk_need_names'))
    )
    op.create_table('result_names',
        sa.Column('result_code', sa.String(length=40), nullable=False),
        sa.Column('language', sa.Enum('fr', 'ar', 'en', 'aeb-Arab', 'aeb-Latn', name='language', native_enum=False, create_constraint=True, length=30), nullable=False),
        sa.Column('name', sa.String(length=120), nullable=False),
        sa.Column('needs_review', sa.Boolean(), server_default=sa.text('true'), nullable=False),
        sa.ForeignKeyConstraint(['result_code'], ['results.code'], name=op.f('fk_result_names_result_code'), ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('result_code', 'language', name=op.f('pk_result_names'))
    )
    op.create_table('document_chunks',
        sa.Column('id', sa.Uuid(), server_default=sa.text('gen_random_uuid()'), nullable=False),
        sa.Column('source_type', sa.Enum('report', 'review', 'guidance', name='source_type', native_enum=False, create_constraint=True, length=30), nullable=False),
        sa.Column('source_id', sa.Uuid(), nullable=True),
        sa.Column('source_reference', sa.String(length=500), nullable=True),
        sa.Column('establishment_id', sa.Uuid(), nullable=True),
        sa.Column('chunk_index', sa.Integer(), server_default='0', nullable=False),
        sa.Column('text', sa.Text(), nullable=False),
        sa.Column('language', sa.Enum('fr', 'ar', 'en', 'aeb-Arab', 'aeb-Latn', name='language', native_enum=False, create_constraint=True, length=30), nullable=False),
        sa.Column('embedding', VECTOR(), nullable=True),
        sa.Column('embedding_model', sa.String(length=100), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('clock_timestamp()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('clock_timestamp()'), nullable=False),
        sa.ForeignKeyConstraint(['establishment_id'], ['establishments.id'], name=op.f('fk_document_chunks_establishment_id'), ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id', name=op.f('pk_document_chunks'))
    )
    op.create_index(op.f('ix_document_chunks_establishment_id'), 'document_chunks', ['establishment_id'], unique=False)
    op.create_index(op.f('ix_document_chunks_source_type_source_id'), 'document_chunks', ['source_type', 'source_id'], unique=False)
    op.create_table('promo_codes',
        sa.Column('id', sa.Uuid(), server_default=sa.text('gen_random_uuid()'), nullable=False),
        sa.Column('establishment_id', sa.Uuid(), nullable=False),
        sa.Column('code', sa.String(length=40), nullable=False),
        sa.Column('description', sa.Text(), nullable=False),
        sa.Column('valid_from', sa.Date(), nullable=True),
        sa.Column('valid_until', sa.Date(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('clock_timestamp()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('clock_timestamp()'), nullable=False),
        sa.CheckConstraint('valid_until >= valid_from', name=op.f('ck_promo_codes_valid_dates')),
        sa.ForeignKeyConstraint(['establishment_id'], ['establishments.id'], name=op.f('fk_promo_codes_establishment_id'), ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id', name=op.f('pk_promo_codes')),
        sa.UniqueConstraint('establishment_id', 'code', name=op.f('uq_promo_codes_establishment_id_code'))
    )
    op.create_table('requests',
        sa.Column('id', sa.Uuid(), server_default=sa.text('gen_random_uuid()'), nullable=False),
        sa.Column('establishment_id', sa.Uuid(), nullable=False),
        sa.Column('type', sa.Enum('opening', 'update', name='type', native_enum=False, create_constraint=True, length=30), nullable=False),
        sa.Column('status', sa.Enum('pending', 'visit_planned', 'visited', 'published', 'rejected', name='status', native_enum=False, create_constraint=True, length=30), server_default='pending', nullable=False),
        sa.Column('message', sa.Text(), nullable=True),
        sa.Column('rejection_reason', sa.Text(), nullable=True),
        sa.Column('published_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('clock_timestamp()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('clock_timestamp()'), nullable=False),
        sa.CheckConstraint("status <> 'rejected' OR rejection_reason IS NOT NULL", name=op.f('ck_requests_rejection_has_reason')),
        sa.ForeignKeyConstraint(['establishment_id'], ['establishments.id'], name=op.f('fk_requests_establishment_id'), ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id', name=op.f('pk_requests'))
    )
    op.create_index(op.f('ix_requests_establishment_id'), 'requests', ['establishment_id'], unique=False)
    op.create_index(op.f('ix_requests_status'), 'requests', ['status'], unique=False)
    op.create_table('reviews',
        sa.Column('id', sa.Uuid(), server_default=sa.text('gen_random_uuid()'), nullable=False),
        sa.Column('establishment_id', sa.Uuid(), nullable=False),
        sa.Column('account_id', sa.Uuid(), nullable=False),
        sa.Column('stars', sa.SmallInteger(), nullable=False),
        sa.Column('comment', sa.Text(), nullable=True),
        sa.Column('image_key', sa.String(length=300), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('clock_timestamp()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('clock_timestamp()'), nullable=False),
        sa.CheckConstraint('stars BETWEEN 1 AND 5', name=op.f('ck_reviews_stars_1_to_5')),
        sa.ForeignKeyConstraint(['account_id'], ['accounts.id'], name=op.f('fk_reviews_account_id'), ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['establishment_id'], ['establishments.id'], name=op.f('fk_reviews_establishment_id'), ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id', name=op.f('pk_reviews'))
    )
    op.create_index(op.f('ix_reviews_account_id'), 'reviews', ['account_id'], unique=False)
    op.create_index(op.f('ix_reviews_establishment_id'), 'reviews', ['establishment_id'], unique=False)
    op.create_table('audits',
        sa.Column('id', sa.Uuid(), server_default=sa.text('gen_random_uuid()'), nullable=False),
        sa.Column('request_id', sa.Uuid(), nullable=False),
        sa.Column('auditor_id', sa.Uuid(), nullable=False),
        sa.Column('status', sa.Enum('planned', 'in_progress', 'awaiting_confirmation', 'confirmed', name='status', native_enum=False, create_constraint=True, length=30), server_default='planned', nullable=False),
        sa.Column('planned_for', sa.DateTime(timezone=True), nullable=True),
        sa.Column('started_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('finished_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('confirmed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('clock_timestamp()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('clock_timestamp()'), nullable=False),
        sa.ForeignKeyConstraint(['auditor_id'], ['accounts.id'], name=op.f('fk_audits_auditor_id')),
        sa.ForeignKeyConstraint(['request_id'], ['requests.id'], name=op.f('fk_audits_request_id'), ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id', name=op.f('pk_audits')),
        sa.UniqueConstraint('request_id', name=op.f('uq_audits_request_id'))
    )
    op.create_index(op.f('ix_audits_auditor_id'), 'audits', ['auditor_id'], unique=False)
    op.create_table('audit_messages',
        sa.Column('id', sa.Uuid(), server_default=sa.text('gen_random_uuid()'), nullable=False),
        sa.Column('audit_id', sa.Uuid(), nullable=False),
        sa.Column('author', sa.Enum('auditor', 'chatbot', name='author', native_enum=False, create_constraint=True, length=30), nullable=False),
        sa.Column('text', sa.Text(), nullable=False),
        sa.Column('language', sa.Enum('fr', 'ar', 'en', 'aeb-Arab', 'aeb-Latn', name='language', native_enum=False, create_constraint=True, length=30), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('clock_timestamp()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('clock_timestamp()'), nullable=False),
        sa.ForeignKeyConstraint(['audit_id'], ['audits.id'], name=op.f('fk_audit_messages_audit_id'), ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id', name=op.f('pk_audit_messages'))
    )
    op.create_index(op.f('ix_audit_messages_audit_id'), 'audit_messages', ['audit_id'], unique=False)
    op.create_table('scores',
        sa.Column('id', sa.Uuid(), server_default=sa.text('gen_random_uuid()'), nullable=False),
        sa.Column('audit_id', sa.Uuid(), nullable=False),
        sa.Column('need_code', sa.String(length=40), nullable=True),
        sa.Column('suggested_value', sa.Numeric(precision=3, scale=1), nullable=True),
        sa.Column('confirmed_value', sa.Numeric(precision=3, scale=1), nullable=True),
        sa.Column('reason', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('clock_timestamp()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('clock_timestamp()'), nullable=False),
        sa.CheckConstraint('confirmed_value BETWEEN 0 AND 10', name=op.f('ck_scores_confirmed_out_of_10')),
        sa.CheckConstraint('suggested_value BETWEEN 0 AND 10', name=op.f('ck_scores_suggested_out_of_10')),
        sa.ForeignKeyConstraint(['audit_id'], ['audits.id'], name=op.f('fk_scores_audit_id'), ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['need_code'], ['needs.code'], name=op.f('fk_scores_need_code')),
        sa.PrimaryKeyConstraint('id', name=op.f('pk_scores')),
        sa.UniqueConstraint('audit_id', 'need_code', name=op.f('uq_scores_audit_id_need_code'), postgresql_nulls_not_distinct=True)
    )
    op.create_table('evidence',
        sa.Column('id', sa.Uuid(), server_default=sa.text('gen_random_uuid()'), nullable=False),
        sa.Column('audit_id', sa.Uuid(), nullable=False),
        sa.Column('criterion_code', sa.String(), nullable=False),
        sa.Column('result_code', sa.String(), nullable=False),
        sa.Column('note', sa.Text(), nullable=True),
        sa.Column('details', postgresql.JSONB(astext_type=sa.Text()), server_default=sa.text("'{}'::jsonb"), nullable=False),
        sa.Column('source_message_id', sa.Uuid(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('clock_timestamp()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('clock_timestamp()'), nullable=False),
        sa.ForeignKeyConstraint(['audit_id'], ['audits.id'], name=op.f('fk_evidence_audit_id'), ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['criterion_code', 'result_code'], ['criterion_results.criterion_code', 'criterion_results.result_code'], name=op.f('fk_evidence_criterion_code_result_code')),
        sa.ForeignKeyConstraint(['source_message_id'], ['audit_messages.id'], name=op.f('fk_evidence_source_message_id'), ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id', name=op.f('pk_evidence')),
        sa.UniqueConstraint('audit_id', 'criterion_code', name=op.f('uq_evidence_audit_id_criterion_code'))
    )


def downgrade() -> None:
    # The extensions are kept: another database user may need them.
    op.drop_table('evidence')
    op.drop_table('scores')
    op.drop_index(op.f('ix_audit_messages_audit_id'), table_name='audit_messages')
    op.drop_table('audit_messages')
    op.drop_index(op.f('ix_audits_auditor_id'), table_name='audits')
    op.drop_table('audits')
    op.drop_index(op.f('ix_reviews_establishment_id'), table_name='reviews')
    op.drop_index(op.f('ix_reviews_account_id'), table_name='reviews')
    op.drop_table('reviews')
    op.drop_index(op.f('ix_requests_status'), table_name='requests')
    op.drop_index(op.f('ix_requests_establishment_id'), table_name='requests')
    op.drop_table('requests')
    op.drop_table('promo_codes')
    op.drop_index(op.f('ix_document_chunks_source_type_source_id'), table_name='document_chunks')
    op.drop_index(op.f('ix_document_chunks_establishment_id'), table_name='document_chunks')
    op.drop_table('document_chunks')
    op.drop_table('result_names')
    op.drop_table('need_names')
    op.drop_index(op.f('ix_establishments_owner_id'), table_name='establishments')
    op.drop_index(op.f('ix_establishments_category'), table_name='establishments')
    op.drop_geospatial_index('idx_establishments_position', table_name='establishments', postgresql_using='gist', column_name='position')
    op.drop_geospatial_table('establishments')
    op.drop_table('criterion_results')
    op.drop_table('criterion_needs')
    op.drop_table('criterion_names')
    op.drop_table('results')
    op.drop_table('needs')
    op.drop_table('criteria')
    op.drop_index('uq_accounts_email_lower', table_name='accounts')
    op.drop_table('accounts')
