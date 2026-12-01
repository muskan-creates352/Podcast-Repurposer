from typing import List, Dict, Any, Optional, Set
from datetime import datetime, timezone, timedelta
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.models.episode import Episode
from app.models.clip import Clip
from app.models.content import GeneratedContent
from app.models.audit import AuditLog
from app.models.transcript import Transcript
from app.schemas.dashboard import StatsResponse, WeeklyEpisodeItem, ActivityItem, AgentStatusItem


def _iso_utc(dt: Optional[datetime]) -> Optional[str]:
    """Serialize DB datetimes (SQLite returns naive UTC) as ISO-8601 UTC strings."""
    if dt is None:
        return None
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc).isoformat()


def _sort_key(dt: Optional[datetime]) -> datetime:
    if dt is None:
        return datetime.min.replace(tzinfo=timezone.utc)
    return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)


def _format_last_active(dt: Optional[datetime]) -> str:
    if dt is None:
        return "No runs yet"
    now = datetime.now(timezone.utc)
    diff = max(0, int((now - _sort_key(dt)).total_seconds()))
    if diff < 60:
        return "Just now"
    mins = diff // 60
    if mins < 60:
        return f"{mins}m ago"
    hrs = mins // 60
    if hrs < 24:
        return f"{hrs}h ago"
    days = hrs // 24
    return f"{days}d ago"


def _compute_avg_turnaround_minutes(db: Session) -> float:
    """
    Computes average pipeline turnaround in minutes from actual AuditLog pairs
    (EPISODE_UPLOADED / TRANSCRIPTION_COMPLETED -> PIPELINE_COMPLETED) on the same episode.
    Returns 0.0 when no completed turnaround pair exists.
    """
    uploads: Dict[int, datetime] = {}
    for log in (
        db.query(AuditLog)
        .filter(AuditLog.action == "EPISODE_UPLOADED", AuditLog.resource_id.isnot(None))
        .order_by(AuditLog.created_at.asc())
        .all()
    ):
        uploads[log.resource_id] = _sort_key(log.created_at)

    completions = (
        db.query(AuditLog)
        .filter(AuditLog.action == "PIPELINE_COMPLETED", AuditLog.resource_id.isnot(None))
        .order_by(AuditLog.created_at.asc())
        .all()
    )

    durations_sec: List[float] = []
    for comp in completions:
        start_dt = uploads.get(comp.resource_id)
        if not start_dt:
            continue
        delta = (_sort_key(comp.created_at) - start_dt).total_seconds()
        # Only include valid same-run durations (0 < delta <= 1 hour)
        if 0 < delta <= 3600:
            durations_sec.append(delta)

    if not durations_sec:
        return 0.0
    avg_min = (sum(durations_sec) / len(durations_sec)) / 60.0
    return round(avg_min, 1)


def get_dashboard_stats(db: Session) -> StatsResponse:
    """
    Computes dashboard overview metrics strictly from persisted database records:
    - total_episodes
    - videos_imported
    - clips_generated
    - pending_reviews
    - avg_processing_time (minutes, from recorded upload -> completion pairs)
    - recent_activities
    """
    total_episodes = db.query(Episode).count()
    clips_generated = db.query(Clip).count()

    pending_clips = db.query(Clip).filter(Clip.status == "pending").count()
    pending_content = db.query(GeneratedContent).filter(GeneratedContent.status == "pending").count()
    pending_reviews = pending_clips + pending_content

    youtube_ep_ids: Set[int] = {
        row[0]
        for row in db.query(AuditLog.resource_id)
        .filter(AuditLog.action == "YOUTUBE_IMPORTED", AuditLog.resource_id.isnot(None))
        .all()
    }
    video_episodes_q = db.query(Episode).filter(
        (Episode.file_name.ilike("%youtube%"))
        | (Episode.file_name.ilike("%.mp4"))
        | (Episode.file_name.ilike("%.mov"))
        | (Episode.file_name.ilike("%.webm"))
        | (Episode.file_name.ilike("%video%"))
    )
    video_ep_ids = {ep.id for ep in video_episodes_q.all()} | youtube_ep_ids
    videos_imported = len(video_ep_ids)

    avg_processing_time = _compute_avg_turnaround_minutes(db)
    recent_activities = get_recent_activities(db, limit=25)

    return StatsResponse(
        total_episodes=total_episodes,
        videos_imported=videos_imported,
        clips_generated=clips_generated,
        pending_reviews=pending_reviews,
        avg_processing_time=avg_processing_time,
        recent_activities=recent_activities,
    )


def get_recent_activities(db: Session, limit: int = 25) -> List[ActivityItem]:
    """
    Builds the Recent Activity Timeline strictly from real persisted DB records
    and AuditLog transitions. Excludes seeded demo episodes (EPISODE_SEEDED)
    so fake/backdated seed timestamps never appear.
    """
    events: List[Dict[str, Any]] = []
    window = 40

    seeded_ep_ids: Set[int] = {
        row[0]
        for row in db.query(AuditLog.resource_id)
        .filter(AuditLog.action == "EPISODE_SEEDED", AuditLog.resource_id.isnot(None))
        .all()
    }

    all_episodes = db.query(Episode).all()
    episodes_by_id: Dict[int, Episode] = {ep.id: ep for ep in all_episodes}

    # 1. Podcast Uploaded (verified AuditLog)
    for log in (
        db.query(AuditLog)
        .filter(AuditLog.action == "EPISODE_UPLOADED")
        .order_by(AuditLog.created_at.desc())
        .limit(window)
        .all()
    ):
        ep = episodes_by_id.get(log.resource_id) if log.resource_id else None
        if not ep or ep.id in seeded_ep_ids:
            continue
        details = log.details or {}
        events.append({
            "id": f"audit-{log.id}",
            "action": "Podcast Uploaded",
            "target": ep.title,
            "description": details.get("filename") or "Uploaded audio/video recording",
            "at": log.created_at,
            "status": "completed",
            "type": "upload",
            "category": "uploads",
            "resource_type": "episode",
            "resource_id": str(ep.id),
            "episode_id": str(ep.id),
            "href": f"/episodes/{ep.id}",
        })

    # 2. YouTube Podcast Imported (only after verified YOUTUBE_IMPORTED audit log)
    for log in (
        db.query(AuditLog)
        .filter(AuditLog.action == "YOUTUBE_IMPORTED")
        .order_by(AuditLog.created_at.desc())
        .limit(window)
        .all()
    ):
        ep = episodes_by_id.get(log.resource_id) if log.resource_id else None
        if not ep or ep.id in seeded_ep_ids:
            continue
        details = log.details or {}
        channel = details.get("channel")
        events.append({
            "id": f"audit-{log.id}",
            "action": "YouTube Podcast Imported",
            "target": ep.title,
            "description": f"Imported from {channel}" if channel else "YouTube transcript & assets imported",
            "at": log.created_at,
            "status": "completed",
            "type": "video",
            "category": "uploads",
            "resource_type": "episode",
            "resource_id": str(ep.id),
            "episode_id": str(ep.id),
            "href": f"/episodes/{ep.id}",
        })

    # 3. Podcast Transcribed & Analyzed (explicit TRANSCRIPTION_COMPLETED audit logs, plus historical transcripts for non-seeded episodes)
    transcribed_ep_ids: Set[int] = set()
    for log in (
        db.query(AuditLog)
        .filter(AuditLog.action == "TRANSCRIPTION_COMPLETED")
        .order_by(AuditLog.created_at.desc())
        .limit(window)
        .all()
    ):
        ep = episodes_by_id.get(log.resource_id) if log.resource_id else None
        if not ep or ep.id in seeded_ep_ids:
            continue
        transcribed_ep_ids.add(ep.id)
        details = log.details or {}
        seg_count = details.get("segments_count")
        events.append({
            "id": f"audit-{log.id}",
            "action": "Podcast Transcribed & Analyzed",
            "target": ep.title,
            "description": f"{seg_count} timestamped speaker segments indexed" if seg_count else "Transcript & speaker diarization saved",
            "at": log.created_at,
            "status": "completed",
            "type": "podcast",
            "category": "transcriptions",
            "resource_type": "episode",
            "resource_id": str(ep.id),
            "episode_id": str(ep.id),
            "href": f"/episodes/{ep.id}",
        })

    for tr, title in (
        db.query(Transcript, Episode.title)
        .join(Episode, Episode.id == Transcript.episode_id)
        .order_by(Transcript.created_at.desc())
        .limit(window)
        .all()
    ):
        if tr.episode_id in seeded_ep_ids or tr.episode_id in transcribed_ep_ids:
            continue
        seg_count = len(tr.segments or []) if isinstance(tr.segments, list) else 0
        events.append({
            "id": f"tr-{tr.id}",
            "action": "Podcast Transcribed & Analyzed",
            "target": title,
            "description": f"{seg_count} timestamped speaker segments indexed" if seg_count else "Transcript saved",
            "at": tr.created_at,
            "status": "completed",
            "type": "podcast",
            "category": "transcriptions",
            "resource_type": "episode",
            "resource_id": str(tr.episode_id),
            "episode_id": str(tr.episode_id),
            "href": f"/episodes/{tr.episode_id}",
        })

    # 4. Viral Highlight Clips Generated (one event per non-seeded episode batch)
    for ep_id, title, count, best, last_at in (
        db.query(Clip.episode_id, Episode.title, func.count(Clip.id), func.max(Clip.score), func.max(Clip.created_at))
        .join(Episode, Episode.id == Clip.episode_id)
        .group_by(Clip.episode_id, Episode.title)
        .order_by(func.max(Clip.created_at).desc())
        .limit(window)
        .all()
    ):
        if ep_id in seeded_ep_ids:
            continue
        desc = "Extracted from episode transcript"
        if best is not None:
            score = best * 100 if best <= 1 else best
            desc = f"Top viral score {int(round(score))}/100"
        events.append({
            "id": f"clips-ep-{ep_id}",
            "action": "Viral Highlight Clip Generated" if count == 1 else f"{count} Viral Highlight Clips Generated",
            "target": title,
            "description": desc,
            "at": last_at,
            "status": "completed",
            "type": "clip",
            "category": "clips",
            "resource_type": "episode",
            "resource_id": str(ep_id),
            "episode_id": str(ep_id),
            "href": f"/clip-studio?episode={ep_id}",
        })

    # 5. Social Content Repurposed (one event per non-seeded episode batch)
    for ep_id, title, count, last_at in (
        db.query(GeneratedContent.episode_id, Episode.title, func.count(GeneratedContent.id), func.max(GeneratedContent.created_at))
        .join(Episode, Episode.id == GeneratedContent.episode_id)
        .group_by(GeneratedContent.episode_id, Episode.title)
        .order_by(func.max(GeneratedContent.created_at).desc())
        .limit(window)
        .all()
    ):
        if ep_id in seeded_ep_ids:
            continue
        events.append({
            "id": f"content-ep-{ep_id}",
            "action": "Social Content Repurposed",
            "target": title,
            "description": f"{count} multi-format asset{'s' if count != 1 else ''} generated",
            "at": last_at,
            "status": "completed",
            "type": "content",
            "category": "other",
            "resource_type": "episode",
            "resource_id": str(ep_id),
            "episode_id": str(ep_id),
            "href": f"/review?episode={ep_id}",
        })

    # 6. Episode Ready for Review (only from real transition AuditLog records)
    ready_seen_buckets: Set[str] = set()
    ready_logs = (
        db.query(AuditLog)
        .filter(AuditLog.action.in_(["EPISODE_READY_FOR_REVIEW", "PIPELINE_COMPLETED"]))
        .order_by(AuditLog.created_at.desc())
        .limit(window * 2)
        .all()
    )
    # Process EPISODE_READY_FOR_REVIEW first so it takes precedence over legacy PIPELINE_COMPLETED
    ready_logs_sorted = sorted(
        ready_logs,
        key=lambda l: (0 if l.action == "EPISODE_READY_FOR_REVIEW" else 1, -_sort_key(l.created_at).timestamp()),
    )
    for log in ready_logs_sorted:
        ep = episodes_by_id.get(log.resource_id) if log.resource_id else None
        if not ep or ep.id in seeded_ep_ids:
            continue
        if ep.status == "failed":
            continue
        bucket = f"{ep.id}:{int(_sort_key(log.created_at).timestamp() // 10)}"
        if bucket in ready_seen_buckets:
            continue
        ready_seen_buckets.add(bucket)
        events.append({
            "id": f"ready-{ep.id}-{log.id}",
            "action": "Episode Ready for Review",
            "target": ep.title,
            "description": "Pipeline completed; clips and drafts ready for approval",
            "at": log.created_at,
            "status": "ready_for_review",
            "type": "review",
            "category": "reviews",
            "resource_type": "episode",
            "resource_id": str(ep.id),
            "episode_id": str(ep.id),
            "href": f"/review?episode={ep.id}",
        })

    # 7. Pipeline Failed
    for log in (
        db.query(AuditLog)
        .filter(AuditLog.action == "PIPELINE_FAILED")
        .order_by(AuditLog.created_at.desc())
        .limit(window)
        .all()
    ):
        ep = episodes_by_id.get(log.resource_id) if log.resource_id else None
        if ep and ep.id in seeded_ep_ids:
            continue
        details = log.details or {}
        events.append({
            "id": f"audit-{log.id}",
            "action": "Pipeline Failed",
            "target": ep.title if ep else f"Episode #{log.resource_id}",
            "description": details.get("error") or "Processing error occurred before completion",
            "at": log.created_at,
            "status": "failed",
            "type": "failed",
            "category": "other",
            "resource_type": "episode",
            "resource_id": str(log.resource_id) if log.resource_id else None,
            "episode_id": str(ep.id) if ep else None,
            "href": f"/episodes/{ep.id}" if ep else None,
        })

    # 8. Clip / Content Approved or Rejected (deduplicated against rapid double-clicks)
    review_seen: List[tuple] = []
    for log in (
        db.query(AuditLog)
        .filter(AuditLog.action.in_(["CLIP_APPROVED", "CLIP_REJECTED", "CONTENT_APPROVED", "CONTENT_REJECTED"]))
        .order_by(AuditLog.created_at.desc())
        .limit(window)
        .all()
    ):
        ts_val = _sort_key(log.created_at).timestamp()
        if any(
            act == log.action and rid == log.resource_id and abs(prev_ts - ts_val) <= 10
            for act, rid, prev_ts in review_seen
        ):
            continue
        review_seen.append((log.action, log.resource_id, ts_val))

        kind, verdict = log.action.split("_", 1)
        target = "Clip" if kind == "CLIP" else "Content"
        desc = f"{target} {verdict.lower()} during editorial review"
        href: Optional[str] = None
        ep_id_str: Optional[str] = None

        if kind == "CLIP" and log.resource_id:
            clip = db.query(Clip).filter(Clip.id == log.resource_id).first()
            if clip:
                snippet = (clip.text or "").strip().replace("\n", " ")
                short_snip = snippet[:60] + ("..." if len(snippet) > 60 else "")
                ep = episodes_by_id.get(clip.episode_id)
                target = short_snip or f"Clip #{clip.id}"
                desc = ep.title if ep else f"Episode #{clip.episode_id}"
                ep_id_str = str(clip.episode_id)
                href = f"/review?episode={clip.episode_id}&clip={clip.id}"
        elif kind == "CONTENT" and log.resource_id:
            content = db.query(GeneratedContent).filter(GeneratedContent.id == log.resource_id).first()
            if content:
                ep = episodes_by_id.get(content.episode_id)
                target = f"{content.type.replace('_', ' ').title()} draft"
                desc = ep.title if ep else f"Episode #{content.episode_id}"
                ep_id_str = str(content.episode_id)
                href = f"/review?episode={content.episode_id}"

        events.append({
            "id": f"audit-{log.id}",
            "action": f"{'Clip' if kind == 'CLIP' else 'Content'} {verdict.title()}",
            "target": target,
            "description": desc,
            "at": log.created_at,
            "status": verdict.lower(),
            "type": "approved" if verdict == "APPROVED" else "rejected",
            "category": "reviews",
            "resource_type": log.resource_type,
            "resource_id": str(log.resource_id) if log.resource_id else None,
            "episode_id": ep_id_str,
            "href": href,
        })

    # Deduplicate by deterministic id, newest first
    unique: Dict[str, Dict[str, Any]] = {}
    for ev in events:
        if ev["at"] is None:
            continue
        unique.setdefault(ev["id"], ev)
    ordered = sorted(unique.values(), key=lambda e: _sort_key(e["at"]), reverse=True)[:limit]

    return [
        ActivityItem(
            id=ev["id"],
            action=ev["action"],
            target=ev["target"],
            description=ev.get("description"),
            time=_iso_utc(ev["at"]) or "",
            timestamp=_iso_utc(ev["at"]),
            status=ev["status"],
            type=ev["type"],
            category=ev.get("category"),
            resource_type=ev.get("resource_type"),
            resource_id=ev.get("resource_id"),
            episode_id=ev.get("episode_id"),
            href=ev.get("href"),
        )
        for ev in ordered
    ]


def _week_start_monday(dt: datetime) -> datetime:
    d = _sort_key(dt).date()
    monday = d - timedelta(days=d.weekday())
    return datetime(monday.year, monday.month, monday.day, tzinfo=timezone.utc)


def get_weekly_episodes(db: Session) -> List[WeeklyEpisodeItem]:
    """
    Returns real counts of Episodes and Clips grouped by ISO calendar week (Monday start).
    Uses up to the 6 most recent weeks that have persisted Episode or Clip records
    (padding consecutive weeks up to 6 entries when fewer than 6 active weeks exist),
    so historical weeks in the DB are visible without any hardcoded dummy numbers.
    """
    counts_by_week: Dict[datetime, Dict[str, int]] = {}

    for (created_at,) in db.query(Episode.created_at).all():
        if created_at is None:
            continue
        wk = _week_start_monday(created_at)
        counts_by_week.setdefault(wk, {"episodes": 0, "clips": 0})["episodes"] += 1

    for (created_at,) in db.query(Clip.created_at).all():
        if created_at is None:
            continue
        wk = _week_start_monday(created_at)
        counts_by_week.setdefault(wk, {"episodes": 0, "clips": 0})["clips"] += 1

    if not counts_by_week:
        this_monday = _week_start_monday(datetime.now(timezone.utc))
        weeks = [this_monday - timedelta(days=7 * i) for i in range(5, -1, -1)]
    else:
        active_weeks = sorted(counts_by_week.keys())
        if len(active_weeks) >= 6:
            weeks = active_weeks[-6:]
        else:
            latest = active_weeks[-1]
            week_set = set(active_weeks)
            cursor = latest
            while len(week_set) < 6:
                cursor = cursor - timedelta(days=7)
                week_set.add(cursor)
            weeks = sorted(week_set)

    return [
        WeeklyEpisodeItem(
            week=wk.strftime("%b %d"),
            count=counts_by_week.get(wk, {}).get("episodes", 0),
            episodes=counts_by_week.get(wk, {}).get("episodes", 0),
            clips=counts_by_week.get(wk, {}).get("clips", 0),
        )
        for wk in weeks
    ]


def get_agent_statuses(db: Session) -> List[AgentStatusItem]:
    """
    Derives truthful live status of the LangGraph multi-agent pipeline strictly from DB records.
    Never invents fake 'running' states or fabricated latency numbers when idle.
    """
    seeded_ep_ids: Set[int] = {
        row[0]
        for row in db.query(AuditLog.resource_id)
        .filter(AuditLog.action == "EPISODE_SEEDED", AuditLog.resource_id.isnot(None))
        .all()
    }

    transcribing_q = db.query(Episode).filter(Episode.status == "transcribing")
    processing_q = db.query(Episode).filter(Episode.status == "processing")
    if seeded_ep_ids:
        transcribing_q = transcribing_q.filter(Episode.id.notin_(seeded_ep_ids))
        processing_q = processing_q.filter(Episode.id.notin_(seeded_ep_ids))

    transcribing_ep = transcribing_q.order_by(Episode.id.desc()).first()
    processing_ep = processing_q.order_by(Episode.id.desc()).first()

    latest_tr = db.query(Transcript).order_by(Transcript.created_at.desc()).first()
    latest_clip = db.query(Clip).order_by(Clip.created_at.desc()).first()
    latest_content = db.query(GeneratedContent).order_by(GeneratedContent.created_at.desc()).first()
    total_clips = db.query(Clip).count()
    total_content = db.query(GeneratedContent).count()

    latest_fail = (
        db.query(AuditLog)
        .filter(AuditLog.action == "PIPELINE_FAILED")
        .order_by(AuditLog.created_at.desc())
        .first()
    )
    latest_ok = (
        db.query(AuditLog)
        .filter(AuditLog.action.in_(["EPISODE_READY_FOR_REVIEW", "PIPELINE_COMPLETED"]))
        .order_by(AuditLog.created_at.desc())
        .first()
    )

    avg_min = _compute_avg_turnaround_minutes(db)
    latency_label = f"{avg_min}m avg total" if avg_min > 0 else "On-demand"

    pipeline_failed_latest = bool(
        latest_fail and (not latest_ok or _sort_key(latest_fail.created_at) > _sort_key(latest_ok.created_at))
    )

    if transcribing_ep:
        asr_status = "running"
        asr_task = f"Transcribing '{transcribing_ep.title}'"
        asr_progress: Optional[int] = transcribing_ep.progress
        asr_active = _format_last_active(transcribing_ep.created_at)

        highlight_status = "waiting"
        highlight_task = "Queued until transcription completes"
        highlight_progress: Optional[int] = 0
        highlight_active = _format_last_active(latest_clip.created_at if latest_clip else None)

        content_status = "waiting"
        content_task = "Queued until transcription completes"
        content_progress: Optional[int] = 0
        content_active = _format_last_active(latest_content.created_at if latest_content else None)
    elif processing_ep:
        asr_status = "completed"
        asr_task = f"Transcript ready for '{processing_ep.title}'"
        asr_progress = 100
        asr_active = _format_last_active(latest_tr.created_at if latest_tr else processing_ep.created_at)

        highlight_status = "running"
        highlight_task = f"Extracting highlight clips for '{processing_ep.title}'"
        highlight_progress = processing_ep.progress
        highlight_active = "In progress"

        content_status = "running"
        content_task = f"Drafting blog, social & show notes for '{processing_ep.title}'"
        content_progress = processing_ep.progress
        content_active = "In progress"
    elif pipeline_failed_latest:
        err_msg = (latest_fail.details or {}).get("error") if latest_fail else None
        asr_status = "completed" if latest_tr else "idle"
        asr_task = "Last transcription saved" if latest_tr else "Awaiting episode upload"
        asr_progress = 100 if latest_tr else 0
        asr_active = _format_last_active(latest_tr.created_at if latest_tr else None)

        highlight_status = "failed"
        highlight_task = f"Last pipeline run failed: {err_msg}" if err_msg else "Last pipeline run failed"
        highlight_progress = 0
        highlight_active = _format_last_active(latest_fail.created_at if latest_fail else None)

        content_status = "failed"
        content_task = "Pipeline stopped before saving content drafts"
        content_progress = 0
        content_active = _format_last_active(latest_fail.created_at if latest_fail else None)
    else:
        asr_status = "completed" if latest_tr else "idle"
        asr_task = (
            f"Last transcript indexed ({len(latest_tr.segments or [])} segments)"
            if latest_tr
            else "Idle — awaiting audio upload"
        )
        asr_progress = 100 if latest_tr else 0
        asr_active = _format_last_active(latest_tr.created_at if latest_tr else None)

        highlight_status = "completed" if latest_clip else "idle"
        highlight_task = (
            f"{total_clips} highlight clips extracted across episodes"
            if latest_clip
            else "Idle — awaiting transcript"
        )
        highlight_progress = 100 if latest_clip else 0
        highlight_active = _format_last_active(latest_clip.created_at if latest_clip else None)

        content_status = "completed" if latest_content else "idle"
        content_task = (
            f"{total_content} multi-format drafts saved in library"
            if latest_content
            else "Idle — awaiting transcript"
        )
        content_progress = 100 if latest_content else 0
        content_active = _format_last_active(latest_content.created_at if latest_content else None)

    return [
        AgentStatusItem(
            id="agent_asr",
            name="Transcription Engine",
            description="Speech-to-text transcription, diarization & confidence scoring",
            status=asr_status,
            currentTask=asr_task,
            lastActive=asr_active,
            latency=latency_label,
            progress=asr_progress,
        ),
        AgentStatusItem(
            id="agent_highlight",
            name="Highlight / Clip Agent",
            description="Viral clip extraction, timestamp grounding & hook scoring",
            status=highlight_status,
            currentTask=highlight_task,
            lastActive=highlight_active,
            latency=latency_label,
            progress=highlight_progress,
        ),
        AgentStatusItem(
            id="agent_content",
            name="Multi-Format Content Agent",
            description="Generates SEO blog posts, social threads & show notes",
            status=content_status,
            currentTask=content_task,
            lastActive=content_active,
            latency=latency_label,
            progress=content_progress,
        ),
    ]
