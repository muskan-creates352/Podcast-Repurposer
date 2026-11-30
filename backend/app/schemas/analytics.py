from typing import List, Dict, Any, Optional
from pydantic import BaseModel, ConfigDict, Field
from app.schemas.dashboard import WeeklyEpisodeItem


class AnalyticsResponse(BaseModel):
    """
    Contract for GET /analytics and GET /analytics/overview:
    Includes both core backend test contract fields and rich chart breakdown arrays.
    """
    approval_rate: float
    avg_processing_time: float
    content_types_generated: Dict[str, int]
    episodes_per_week: List[WeeklyEpisodeItem]
    total_episodes: int
    total_clips: int
    pending_reviews: int
    approval_vs_rejection: List[Dict[str, Any]] = Field(default_factory=list)
    avg_processing_time_trend: List[Dict[str, Any]] = Field(default_factory=list)
    content_types_breakdown: List[Dict[str, Any]] = Field(default_factory=list)

    model_config = ConfigDict(from_attributes=True)
