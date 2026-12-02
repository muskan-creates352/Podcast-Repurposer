import io
import asyncio
from datetime import datetime, timezone
from unittest.mock import patch

from app.models.episode import Episode
from app.models.clip import Clip
from app.models.audit import AuditLog
from app.ai.workflow import run_langgraph_pipeline


def test_full_activity_timeline_and_deduplication(client, db_session):
    # 1. Seed a demo episode marked EPISODE_SEEDED -> must stay hidden from timeline
    seeded_ep = Episode(
        title="Seeded Demo Episode Should Stay Hidden",
        status="ready_for_review",
        duration=120.0,
        progress=100,
    )
    db_session.add(seeded_ep)
    db_session.commit()
    db_session.add(
        AuditLog(
            action="EPISODE_SEEDED",
            resource_type="episode",
            resource_id=seeded_ep.id,
            created_at=datetime(2026, 9, 1, tzinfo=timezone.utc),
        )
    )
    db_session.commit()

    # 2. Upload a real episode
    fake_audio = io.BytesIO(b"RIFF....WAVEfmt ....data....test_audio_payload")
    up_res = client.post(
        "/api/episodes",
        files={"file": ("timeline_test.mp3", fake_audio, "audio/mpeg")},
        data={"title": "Real Uploaded Episode"},
    )
    assert up_res.status_code == 201
    ep_id = up_res.json()["id"]

    # Verify Podcast Uploaded appears
    stats1 = client.get("/api/dashboard/stats").json()
    actions1 = [a["action"] for a in stats1["recent_activities"]]
    assert "Podcast Uploaded" in actions1
    assert all(a["target"] != "Seeded Demo Episode Should Stay Hidden" for a in stats1["recent_activities"])

    # 3. Run pipeline -> Transcription, Clips, Content, Ready for Review
    asyncio.run(run_langgraph_pipeline(episode_id=ep_id))

    stats2 = client.get("/api/dashboard/stats").json()
    acts2 = stats2["recent_activities"]
    actions2 = [a["action"] for a in acts2]
    assert "Podcast Uploaded" in actions2
    assert "Podcast Transcribed & Analyzed" in actions2
    assert any("Viral Highlight Clip" in act for act in actions2)
    assert "Social Content Repurposed" in actions2
    assert "Episode Ready for Review" in actions2

    # Ensure unique IDs (no duplicate events)
    ids2 = [a["id"] for a in acts2]
    assert len(ids2) == len(set(ids2))

    # 4. Approve and reject clips (and test duplicate prevention on repeated status PATCH)
    clips = client.get(f"/api/episodes/{ep_id}/clips").json()
    assert len(clips) >= 2
    c1_id = clips[0]["id"]
    c2_id = clips[1]["id"]

    assert client.patch(f"/api/clips/{c1_id}/review", json={"status": "approved"}).status_code == 200
    assert client.patch(f"/api/clips/{c1_id}/review", json={"status": "approved"}).status_code == 200
    assert client.patch(f"/api/clips/{c2_id}/review", json={"status": "rejected"}).status_code == 200

    stats3 = client.get("/api/dashboard/stats").json()
    acts3 = stats3["recent_activities"]
    approved_events = [a for a in acts3 if a["action"] == "Clip Approved" and a["resource_id"] == str(c1_id)]
    rejected_events = [a for a in acts3 if a["action"] == "Clip Rejected" and a["resource_id"] == str(c2_id)]
    assert len(approved_events) == 1
    assert len(rejected_events) == 1
    assert approved_events[0]["href"] == f"/review?episode={ep_id}&clip={c1_id}"


def test_pipeline_failure_records_failed_without_ready_event(client, db_session):
    ep = Episode(title="Failing Pipeline Episode", status="uploaded", duration=30.0, progress=10)
    db_session.add(ep)
    db_session.commit()
    ep_id = ep.id
    db_session.expire_all()
    db_session.rollback()

    with patch("app.ai.workflow.transcribe_episode_audio", side_effect=RuntimeError("ASR boom")):
        asyncio.run(run_langgraph_pipeline(episode_id=ep_id))

    ep_res = client.get(f"/api/episodes/{ep_id}").json()
    assert ep_res["status"] == "failed"

    stats = client.get("/api/dashboard/stats").json()
    ep_acts = [a for a in stats["recent_activities"] if a.get("episode_id") == str(ep_id)]
    assert any(a["action"] == "Pipeline Failed" and a["type"] == "failed" for a in ep_acts)
    assert not any(a["action"] == "Episode Ready for Review" for a in ep_acts)


def test_youtube_import_records_verified_activity(client, db_session):
    with (
        patch("app.services.youtube_service.fetch_youtube_metadata", return_value={
            "title": "Real YouTube Episode",
            "channel": "AI Channel",
            "duration_sec": 90,
            "duration_formatted": "01:30",
            "author_url": "https://youtube.com/@ai",
            "thumbnail": "https://img.youtube.com/vi/dQw4w9WgXcQ/hqdefault.jpg",
        }),
        patch("app.services.youtube_service.fetch_youtube_transcript", return_value=(
            True,
            [
                {"start": 0.0, "end": 30.0, "speaker": "Host", "text": "Intro"},
                {"start": 30.0, "end": 60.0, "speaker": "Host", "text": "Middle"},
                {"start": 60.0, "end": 90.0, "speaker": "Host", "text": "Outro"},
            ],
            "Intro Middle Outro",
            "",
        )),
        patch("app.services.youtube_service.generate_podcast_intelligence_groq", return_value=None),
    ):
        res = client.post(
            "/api/youtube/import",
            json={
                "url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
                "language": "en",
                "clip_duration": 15,
                "duration": 90,
            },
        )
        assert res.status_code == 200
        ep_id = res.json()["episode_id"]

    ep_clips = client.get(f"/api/episodes/{ep_id}/clips").json()
    assert len(ep_clips) >= 1
    assert ep_clips[0]["end_time"] - ep_clips[0]["start_time"] <= 15.0

    stats = client.get("/api/dashboard/stats").json()
    ep_acts = [a for a in stats["recent_activities"] if a.get("episode_id") == str(ep_id)]
    actions = {a["action"] for a in ep_acts}
    assert "YouTube Podcast Imported" in actions
    assert "Episode Ready for Review" in actions


def test_clips_endpoint_returns_real_data_only(client, db_session):
    # Clear prior session clips to verify empty state returns [] (no fabricated placeholders)
    db_session.query(Clip).delete()
    db_session.commit()

    empty_res = client.get("/api/clips")
    assert empty_res.status_code == 200
    assert empty_res.json() == []

    ep = Episode(title="Clip Feed Episode", status="ready_for_review", duration=100.0, progress=100)
    db_session.add(ep)
    db_session.commit()

    clip = Clip(
        episode_id=ep.id,
        start_time=12.0,
        end_time=45.0,
        text="Actual grounded clip quote",
        reason="Strong hook",
        status="pending",
        score=0.91,
    )
    db_session.add(clip)
    db_session.commit()

    clips_res = client.get("/api/clips")
    assert clips_res.status_code == 200
    data = clips_res.json()
    assert len(data) == 1
    assert data[0]["episode_title"] == "Clip Feed Episode"
    assert data[0]["viral_score"] == 91
    assert data[0]["export_url"] is None


def test_delete_episode_endpoint(client, db_session):
    ep = Episode(title="Disposable Episode", status="uploaded", duration=25.0, progress=0)
    db_session.add(ep)
    db_session.commit()
    ep_id = ep.id

    del_res = client.delete(f"/api/episodes/{ep_id}")
    assert del_res.status_code == 200
    assert del_res.json()["deleted"] is True

    # Deleting again returns 404
    del_again = client.delete(f"/api/episodes/{ep_id}")
    assert del_again.status_code == 404


def test_episode_upload_persists_optional_duration(client):
    fake_audio = io.BytesIO(b"RIFF....WAVEfmt ....data....duration_test")
    res = client.post(
        "/api/episodes",
        files={"file": ("dur_test.mp3", fake_audio, "audio/mpeg")},
        data={"title": "Duration Upload Episode", "duration": "185"},
    )
    assert res.status_code == 201
    assert res.json()["duration"] == 185.0
