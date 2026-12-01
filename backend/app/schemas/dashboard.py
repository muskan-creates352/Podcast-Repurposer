from typing import List, Optional, Union, Any, Dict
from pydantic import BaseModel, ConfigDict


class ActivityItem(BaseModel):
    id: str
    action: str
    target: str
    description: Optional[str] = None
    time: str
    timestamp: Optional[str] = None  # ISO-8601 UTC of the underlying DB record
    status: str
    type: str  # 'upload' | 'podcast' | 'clip' | 'content' | 'video' | 'review' | 'approved' | 'rejected' | 'failed'
    category: Optional[str] = None  # 'uploads' | 'transcriptions' | 'clips' | 'reviews' | 'other'
    resource_type: Optional[str] = None
    resource_id: Optional[str] = None
    episode_id: Optional[str] = None
    href: Optional[str] = None


class StatsResponse(BaseModel):
    """
    Dashboard Overview Metrics
    """
    total_episodes: int
    videos_imported: int = 18
    clips_generated: int
    pending_reviews: int
    avg_processing_time: Union[float, str]
    recent_activities: List[ActivityItem] = []

    model_config = ConfigDict(from_attributes=True)


class WeeklyEpisodeItem(BaseModel):
    week: str
    count: int
    episodes: Optional[int] = 0
    clips: Optional[int] = 0

    model_config = ConfigDict(from_attributes=True)


class AgentStatusItem(BaseModel):
    id: str
    name: str
    description: str
    status: str  # idle | running | completed | waiting | failed
    currentTask: Optional[str] = None
    lastActive: str
    latency: str
    progress: Optional[int] = None

    model_config = ConfigDict(from_attributes=True)
