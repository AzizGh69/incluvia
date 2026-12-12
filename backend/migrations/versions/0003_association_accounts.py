"""association accounts

Revision ID: 0003
Revises: 0002
"""

from alembic import op


revision = '0003'
down_revision = '0002'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.drop_constraint(op.f('ck_accounts_role'), 'accounts', type_='check')
    op.create_check_constraint(
        op.f('ck_accounts_role'), 'accounts', "role IN ('user', 'business', 'association', 'admin')"
    )


def downgrade() -> None:
    # Fails while association accounts exist: their visits must be given to someone else first.
    op.drop_constraint(op.f('ck_accounts_role'), 'accounts', type_='check')
    op.create_check_constraint(op.f('ck_accounts_role'), 'accounts', "role IN ('user', 'business', 'admin')")
