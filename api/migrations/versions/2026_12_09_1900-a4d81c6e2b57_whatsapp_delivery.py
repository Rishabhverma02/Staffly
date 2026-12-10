"""whatsapp delivery

Replies in WhatsApp chats are sent through the Cloud API; each keeps its delivery status.

Revision ID: a4d81c6e2b57
Revises: 7c2e4a91d3f0
Create Date: 2026-12-09 19:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'a4d81c6e2b57'
down_revision: Union[str, Sequence[str], None] = '7c2e4a91d3f0'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.add_column('messages', sa.Column('delivery_status', sa.String(length=20), nullable=True))
    op.add_column('messages', sa.Column('delivery_error', sa.Text(), nullable=True))


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_column('messages', 'delivery_error')
    op.drop_column('messages', 'delivery_status')
