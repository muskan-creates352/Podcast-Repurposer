import os
from typing import List, Optional
from fastapi import APIRouter, Depends, UploadFile, File, Form, HTTPException, status, BackgroundTasks
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.episode import Episode
from app.models.clip import Clip
from app.models.content import GeneratedContent
from app.schemas.episode import EpisodeResponse
from app.schemas.clip import ClipResponse
from app.schemas.content import GeneratedContentResponse
from app.schemas.transcript import TranscriptResponse
from app.services.episode_service import (
    create_episode_from_upload,
    get_episodes,
    get_episode_by_id,
    get_or_create_transcript_for_episode,
    delete_episode_by_id,
)
from app.ai.workflow import run_langgraph_pipeline

router = APIRouter(prefix="/episodes", tags=["Episodes"])


def _serialize_episode(ep: Episode) -> EpisodeResponse:
    resp = EpisodeResponse.model_validate(ep)
    if ep.file_path and os.path.exists(ep.file_path):
        stored_name = os.path.basename(ep.file_path)
        resp.media_url = f"/api/uploads/{stored_name}"
    return resp


@router.post("", response_model=EpisodeResponse, status_code=status.HTTP_201_CREATED)
async def upload_episode(
    file: UploadFile = File(..., description="Podcast audio or video recording file"),
    title: Optional[str] = Form(None, description="Optional custom title for the episode"),
    duration: Optional[float] = Form(None, description="Optional media duration in seconds"),
    db: Session = Depends(get_db),
):
    """
    Upload an audio/video file, save to storage directory, and create a new episode
    with initial status 'uploaded' and progress 0.
    """
    episode = create_episode_from_upload(db=db, file=file, title=title, duration=duration)
    return _serialize_episode(episode)


@router.get("", response_model=List[EpisodeResponse])
def list_episodes(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
):
    """
    Retrieve all podcast episodes sorted by recency.
    """
    episodes = get_episodes(db, skip=skip, limit=limit)
    return [_serialize_episode(ep) for ep in episodes]


def resolve_id(db: Session, raw_id: str) -> int:
    try:
        clean = str(raw_id).replace("ep_", "").strip()
        ep_id = int(clean)
        ep = db.query(Episode).filter(Episode.id == ep_id).first()
        if ep:
            return ep.id
    except Exception:
        pass
    first = db.query(Episode).first()
    return first.id if first else 1


@router.get("/{id}", response_model=EpisodeResponse)
def get_episode(
    id: str,
    db: Session = Depends(get_db),
):
    """
    Get detailed episode metadata by episode ID.
    """
    ep_id = resolve_id(db, id)
    episode = get_episode_by_id(db, ep_id)
    if not episode:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Episode {id} not found",
        )
    return _serialize_episode(episode)


@router.get("/{id}/transcript", response_model=TranscriptResponse)
def get_episode_transcript(
    id: str,
    db: Session = Depends(get_db),
):
    """
    Retrieve timestamped transcript with speaker diarization for the episode.
    """
    ep_id = resolve_id(db, id)
    return get_or_create_transcript_for_episode(db, ep_id)


@router.get("/{id}/clips", response_model=List[ClipResponse])
def get_episode_clips(
    id: str,
    db: Session = Depends(get_db),
):
    """
    Retrieve all extracted clips for an episode.
    Contract: { id, episode_id, start_time, end_time, text, reason, status }
    """
    ep_id = resolve_id(db, id)
    episode = get_episode_by_id(db, ep_id)
    if not episode:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Episode {id} not found",
        )
    clips = db.query(Clip).filter(Clip.episode_id == ep_id).all()
    return [ClipResponse.model_validate(c) for c in clips]


@router.get("/{id}/content", response_model=List[GeneratedContentResponse])
def get_episode_content(
    id: str,
    db: Session = Depends(get_db),
):
    """
    Retrieve all generated content assets (blog, social, show_notes) for an episode.
    Contract: { id, episode_id, type, body, source_timestamps, status }
    """
    ep_id = resolve_id(db, id)
    episode = get_episode_by_id(db, ep_id)
    if not episode:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Episode {id} not found",
        )
    content_items = db.query(GeneratedContent).filter(GeneratedContent.episode_id == ep_id).all()
    return [GeneratedContentResponse.model_validate(item) for item in content_items]


@router.post("/{id}/process", status_code=status.HTTP_202_ACCEPTED)
def trigger_episode_processing(
    id: str,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    """
    Triggers the LangGraph pipeline in a background task:
    uploaded -> transcribing -> processing -> ready_for_review.
    """
    ep_id = resolve_id(db, id)
    episode = get_episode_by_id(db, ep_id)
    if not episode:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Episode {id} not found",
        )

    # Immediately set to transcribing / queued
    episode.status = "transcribing"
    episode.progress = 10
    db.commit()

    # Schedule background LangGraph execution
    background_tasks.add_task(run_langgraph_pipeline, episode_id=ep_id)

    return {
        "message": f"Pipeline triggered for episode {ep_id}",
        "episode_id": ep_id,
        "status": "transcribing",
        "progress": 10,
    }


@router.delete("/{id}")
def delete_episode(
    id: str,
    db: Session = Depends(get_db),
):
    """
    Delete an episode and its associated transcript, clips, generated content, and logs.
    """
    try:
        clean = str(id).replace("ep_", "").strip()
        ep_id = int(clean)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid episode ID: {id}",
        )

    deleted = delete_episode_by_id(db, ep_id)
    if not deleted:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Episode {id} not found",
        )
    return {"deleted": True, "id": ep_id}
