import os
from datetime import timezone
from typing import List, Dict, Any, Optional
from fastapi import APIRouter, HTTPException, status, Depends
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.models.clip import Clip
from app.schemas.clip_export import ClipExportRequest, ClipExportResponse
from app.services.ffmpeg_service import render_clip_with_ffmpeg, EXPORTS_DIR

router = APIRouter(tags=["Clips & Export"])


def _find_clip_export_url(clip_id: int) -> Optional[str]:
    """
    Checks EXPORTS_DIR for an actual rendered MP4 belonging to clip_id.
    Returns its /api/exports/{filename} URL if found, otherwise None.
    """
    if not EXPORTS_DIR.exists():
        return None
    matches = sorted(
        list(EXPORTS_DIR.glob(f"clip_{clip_id}_*.mp4")) + list(EXPORTS_DIR.glob(f"clip_{clip_id}.mp4")),
        key=lambda p: p.stat().st_mtime,
        reverse=True,
    )
    for match in matches:
        if match.is_file() and match.stat().st_size > 1000:
            return f"/api/exports/{match.name}"
    return None


def _iso_utc(dt) -> Optional[str]:
    if dt is None:
        return None
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc).isoformat()


@router.get("/clips")
def list_all_clips(db: Session = Depends(get_db)) -> List[Dict[str, Any]]:
    """
    Returns real highlight clips from the database ordered newest first,
    enriched with episode title, actual viral score, timestamps, and export URL if exported.
    Never returns fabricated placeholder clips when the database has none.
    """
    db_clips = (
        db.query(Clip)
        .options(joinedload(Clip.episode))
        .order_by(Clip.created_at.desc(), Clip.id.desc())
        .all()
    )
    out: List[Dict[str, Any]] = []
    for c in db_clips:
        start_min = int(c.start_time // 60)
        start_sec = int(c.start_time % 60)
        end_min = int(c.end_time // 60)
        end_sec = int(c.end_time % 60)

        viral_score: Optional[int] = None
        if c.score is not None:
            viral_score = int(round(c.score * 100 if c.score <= 1 else c.score))

        ep = c.episode
        media_url: Optional[str] = None
        if ep and ep.file_path and os.path.exists(ep.file_path) and os.path.getsize(ep.file_path) > 1000:
            media_url = f"/api/uploads/{os.path.basename(ep.file_path)}"

        out.append({
            "id": str(c.id),
            "episode_id": str(c.episode_id),
            "episode_title": ep.title if ep else None,
            "start_time": f"{start_min:02d}:{start_sec:02d}",
            "end_time": f"{end_min:02d}:{end_sec:02d}",
            "start_seconds": float(c.start_time),
            "end_seconds": float(c.end_time),
            "text": c.text or "",
            "title": (c.text or "").strip()[:56] or f"Clip #{c.id}",
            "quote": c.text or "",
            "reason": c.reason or "",
            "viral_score": viral_score,
            "status": c.status or "pending",
            "created_at": _iso_utc(c.created_at),
            "export_url": _find_clip_export_url(c.id),
            "media_url": media_url,
        })
    return out


@router.post("/clips/export", response_model=ClipExportResponse, status_code=status.HTTP_200_OK)
def export_clip(req: ClipExportRequest):
    """
    Renders an actual MP4 video clip with specified aspect ratio (9:16, 16:9, 1:1),
    burned-in styled subtitles, and timing using system FFmpeg.
    """
    return render_clip_with_ffmpeg(req)


@router.get("/exports")
def list_exports():
    """
    Returns a list of all rendered video clips and exported files.
    """
    files = []
    if EXPORTS_DIR.exists():
        for f in sorted(EXPORTS_DIR.glob("*.mp4"), key=os.path.getmtime, reverse=True):
            stat = f.stat()
            size_mb = round(stat.st_size / (1024 * 1024), 2)
            files.append({
                "id": f.name,
                "name": f.name,
                "filename": f.name,
                "format": "MP4 Video (9:16)" if "9x16" in f.name else ("MP4 Video (16:9)" if "16x9" in f.name else "MP4 Video (1:1)"),
                "size": f"{max(size_mb, 0.05)} MB",
                "size_bytes": stat.st_size,
                "download_url": f"/api/exports/{f.name}",
                "created_at": str(int(stat.st_mtime)),
            })
    return {"exports": files, "total": len(files)}


@router.get("/exports/{filename}")
def download_export(filename: str):
    """
    Serves the actual exported MP4 video file for direct preview or browser download.
    """
    file_path = EXPORTS_DIR / filename
    if not file_path.exists():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Exported video file {filename} not found",
        )
    return FileResponse(
        path=str(file_path),
        media_type="video/mp4",
        filename=filename,
    )
