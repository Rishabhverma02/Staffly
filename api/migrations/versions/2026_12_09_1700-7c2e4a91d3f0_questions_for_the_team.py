"""questions for the team

Approvals now hold the customer's question for the team (the AI already replied that the team will get
back to them), not AI replies waiting to be sent. The reply-review setting is gone: sensitive questions
always go to the team.

Revision ID: 7c2e4a91d3f0
Revises: 3516496d0508
Create Date: 2026-12-09 17:00:00.000000

"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "7c2e4a91d3f0"
down_revision: Union[str, Sequence[str], None] = "3516496d0508"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.add_column("approvals", sa.Column("question", sa.Text(), nullable=True))
    # Replies still held from the first version were never sent: close them, they'd make no sense now
    op.execute(
        "UPDATE approvals SET status = 'superseded', decision = 'superseded', decided_at = now() "
        "WHERE status = 'pending'"
    )
    op.drop_column("tenants", "reply_review")


def downgrade() -> None:
    """Downgrade schema."""
    op.add_column(
        "tenants",
        sa.Column("reply_review", sa.String(length=20), server_default="sensitive", nullable=False),
    )
    op.drop_column("approvals", "question")
