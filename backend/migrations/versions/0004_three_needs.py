"""three needs: the sensory need is removed (D-52)

The ontology loader only adds and updates, so the rows are deleted here. The scores matter most: a place is on the map
only when it has exactly one confirmed score for each area, so a leftover score would hide every published place.
The evidence stays: ambiance and animal_friendly are still recorded on every visit.

Revision ID: 0004
Revises: 0003
"""

from alembic import op


revision = '0004'
down_revision = '0003'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("DELETE FROM scores WHERE need_code = 'sensory'")
    op.execute("DELETE FROM criterion_needs WHERE need_code = 'sensory'")
    op.execute("DELETE FROM need_names WHERE need_code = 'sensory'")
    op.execute("DELETE FROM needs WHERE code = 'sensory'")


def downgrade() -> None:
    """Nothing to change in the tables. The deleted scores are lost.

    The older code shows a place only with its five scores: load its ontology, then confirm the visits again or load
    the sample data again.
    """
