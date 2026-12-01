from datetime import datetime
from typing import Optional, Literal
from pydantic import BaseModel, ConfigDict, Field


EpisodeStatus = Literal[
    "uploaded",
    "transcribing",
    "processing",
    "ready_for_review",
    "published",
    "failed",
]


class EpisodeBase(BaseModel):
    title: str


class EpisodeCreate(EpisodeBase):
    pass


class EpisodeResponse(BaseModel):
    """
    Exact API Contract:
    Episode: { id, title, status, duration, created_at, progress }
    Plus optional file_name / media_url for real browser audio/video playback.
    """
    id: int
    title: str
    status: str
    duration: float
    created_at: datetime
    progress: int
    file_name: Optional[str] = None
    media_url: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)
