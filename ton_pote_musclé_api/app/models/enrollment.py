from datetime import datetime
from uuid import UUID, uuid4

from sqlmodel import Field, SQLModel


class ProgramEnrollment(SQLModel, table=True):
    __tablename__ = "program_enrollments"

    id: UUID = Field(default_factory=uuid4, primary_key=True, index=True)
    user_id: UUID = Field(foreign_key="users.id", index=True)
    program_id: str = Field(index=True)
    completed_sessions: int = Field(default=0)
    enrolled_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)
