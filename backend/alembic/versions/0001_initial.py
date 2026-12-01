"""initial schema

Revision ID: 0001_initial
Revises:
Create Date: 2026-12-01
"""
from alembic import op
import sqlalchemy as sa

revision = "0001_initial"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "users",
        sa.Column("id", sa.String(64), primary_key=True),
        sa.Column("phone", sa.String(20), nullable=False, unique=True),
        sa.Column("name", sa.String(120), nullable=False, server_default=""),
        sa.Column("occupation", sa.String(40), nullable=False, server_default="delivery_rider"),
        sa.Column("payout_frequency", sa.String(20), nullable=False, server_default="weekly"),
        sa.Column("language", sa.String(8), nullable=False, server_default="en"),
        sa.Column("emergency_goal_paise", sa.Integer(), nullable=False, server_default="200000"),
        sa.Column("lookahead_days", sa.Integer(), nullable=False, server_default="14"),
        sa.Column("created_at", sa.String(40), nullable=False),
        sa.Column("updated_at", sa.String(40), nullable=False),
    )
    op.create_table(
        "wallets",
        sa.Column("id", sa.String(80), primary_key=True),
        sa.Column("user_id", sa.String(64), sa.ForeignKey("users.id", ondelete="CASCADE")),
        sa.Column("kind", sa.String(16), nullable=False),
        sa.Column("balance_paise", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("updated_at", sa.String(40), nullable=False),
    )
    op.create_table(
        "transactions",
        sa.Column("id", sa.String(64), primary_key=True),
        sa.Column("user_id", sa.String(64), sa.ForeignKey("users.id", ondelete="CASCADE")),
        sa.Column("type", sa.String(16), nullable=False),
        sa.Column("amount_paise", sa.Integer(), nullable=False),
        sa.Column("category", sa.String(40), nullable=False),
        sa.Column("payment_mode", sa.String(16), nullable=False),
        sa.Column("note", sa.Text(), nullable=True),
        sa.Column("source", sa.String(16), nullable=False, server_default="manual"),
        sa.Column("occurred_at", sa.String(40), nullable=False),
        sa.Column("updated_at", sa.String(40), nullable=False),
        sa.Column("deleted_at", sa.String(40), nullable=True),
    )
    op.create_table(
        "bills",
        sa.Column("id", sa.String(64), primary_key=True),
        sa.Column("user_id", sa.String(64), sa.ForeignKey("users.id", ondelete="CASCADE")),
        sa.Column("title", sa.String(120), nullable=False),
        sa.Column("amount_paise", sa.Integer(), nullable=False),
        sa.Column("due_date", sa.String(16), nullable=False),
        sa.Column("recurrence", sa.String(16), nullable=False, server_default="monthly"),
        sa.Column("reserved_paise", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("status", sa.String(16), nullable=False, server_default="unpaid"),
        sa.Column("updated_at", sa.String(40), nullable=False),
        sa.Column("deleted_at", sa.String(40), nullable=True),
    )


def downgrade() -> None:
    op.drop_table("bills")
    op.drop_table("transactions")
    op.drop_table("wallets")
    op.drop_table("users")
