
from sqlalchemy import (
    Column,
    Integer,
    String,
    Text,
    Boolean,
    ForeignKey,
    DateTime,
    JSON,
    func
)
from sqlalchemy.orm import relationship

from app.database import Base


class Project(Base):
    __tablename__ = "projects"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    created_at = Column(DateTime, server_default=func.now())

    endpoints = relationship(
        "Endpoint",
        back_populates="project",
        cascade="all, delete-orphan"
    )


class Endpoint(Base):
    __tablename__ = "endpoints"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(
        Integer,
        ForeignKey("projects.id", ondelete="CASCADE"),
        nullable=False
    )

    method = Column(String, nullable=False)
    path = Column(String, nullable=False)
    function_name = Column(String, nullable=False)
    description = Column(Text)
    response_type = Column(String)

    project = relationship("Project", back_populates="endpoints")

    parameters = relationship(
        "Parameter",
        back_populates="endpoint",
        cascade="all, delete-orphan"
    )

    schemas = relationship(
        "Schema",
        back_populates="endpoint",
        cascade="all, delete-orphan"
    )


class Parameter(Base):
    __tablename__ = "parameters"

    id = Column(Integer, primary_key=True, index=True)
    endpoint_id = Column(
        Integer,
        ForeignKey("endpoints.id", ondelete="CASCADE"),
        nullable=False
    )

    name = Column(String, nullable=False)
    type = Column(String)
    location = Column(String, nullable=False)
    required = Column(Boolean, default=False)
    default_value = Column(String, nullable=True)

    endpoint = relationship("Endpoint", back_populates="parameters")


class Schema(Base):
    __tablename__ = "schemas"

    id = Column(Integer, primary_key=True, index=True)
    endpoint_id = Column(
        Integer,
        ForeignKey("endpoints.id", ondelete="CASCADE"),
        nullable=False
    )

    schema_type = Column(String, nullable=False)
    schema_data = Column(JSON, nullable=False)

    endpoint = relationship("Endpoint", back_populates="schemas")
