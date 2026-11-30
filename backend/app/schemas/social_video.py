from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field, model_validator


class SocialVideoImportRequest(BaseModel):
    url: Optional[str] = None
    platform: str = "auto"  # "instagram" | "youtube_shorts" | "upload"
    title: Optional[str] = None


class SpokenQuote(BaseModel):
    quote: str
    speaker: str = "Creator"
    timestamp: str  # e.g. "00:15"
    context: str = "Highlight moment"


class EducationalTerm(BaseModel):
    term: str
    simple_explanation: Optional[str] = None
    example: Optional[str] = None
    definition: Optional[str] = None
    context_in_video: Optional[str] = None

    @model_validator(mode="before")
    def populate_fields(cls, values):
        if isinstance(values, dict):
            if "definition" in values and not values.get("simple_explanation"):
                values["simple_explanation"] = values["definition"]
            if "context_in_video" in values and not values.get("example"):
                values["example"] = values["context_in_video"]
            if "simple_explanation" in values and not values.get("definition"):
                values["definition"] = values["simple_explanation"]
            if "example" in values and not values.get("context_in_video"):
                values["context_in_video"] = values["example"]
        return values


class VisualFrameInsight(BaseModel):
    timestamp: str
    scene_type: Optional[str] = "Talking Head"
    detected_elements: Optional[List[str]] = Field(default_factory=list)
    on_screen_text: Optional[str] = ""
    visual_description: Optional[str] = None
    audio_alignment: Optional[str] = None

    @model_validator(mode="before")
    def populate_fields(cls, values):
        if isinstance(values, dict):
            if "visual_description" in values and (not values.get("scene_type") or values.get("scene_type") == "Talking Head"):
                values["scene_type"] = values["visual_description"]
            if "onscreen_text" in values and not values.get("on_screen_text"):
                values["on_screen_text"] = values["onscreen_text"]
            if not values.get("detected_elements"):
                values["detected_elements"] = ["Presenter", "On-screen graphics"]
        return values


class SocialVideoAnalysisResponse(BaseModel):
    video_id: str
    title: str
    platform: str
    duration: str
    thumbnail_url: str
    explanation_3_5_sentences: str
    main_message: str
    main_topics: List[str]
    summary_30s: str
    summary_detailed: str
    summary_beginner: str
    discussion_points: List[str]
    key_takeaways: List[str]
    spoken_quotes: List[SpokenQuote]
    educational_terms: List[EducationalTerm]
    visual_insights: List[VisualFrameInsight] = Field(default_factory=list)
    repurposed_content: Dict[str, str] = Field(default_factory=dict)

    @model_validator(mode="before")
    def map_aliases(cls, values):
        if isinstance(values, dict):
            if "visual_frames" in values and ("visual_insights" not in values or not values.get("visual_insights")):
                values["visual_insights"] = values["visual_frames"]
            if "repurposed_content" not in values or not values.get("repurposed_content"):
                import re
                t = values.get("title", "AI Podcast Repurposing")
                clean_t = re.sub(r"#\S+", "", t).strip()
                if not clean_t or len(clean_t) < 4:
                    clean_t = "AI Podcast Repurposing"
                values["repurposed_content"] = {
                    "instagram_caption": f"Are you still editing vertical clips manually? 🤯\n\nHere is a practical breakdown of how top teams repurpose '{clean_t}' into 10+ social assets using AI.\n\nSave this for your next recording day! 🚀 #ContentCreator #AItools #PodcastTips #VideoMarketing",
                    "reel_script": f"[HOOK 0-3s]: Stop scrubbing through hours of audio by hand for '{clean_t}'.\n[BODY 3-20s]: With a multi-agent pipeline, Whisper diarizes the audio, highlight scoring finds viral moments, and FFmpeg burns subtitles automatically.\n[CTA 20-30s]: Try Podcast Repurposer to turn long recordings into endless content!",
                    "linkedin_post": f"Single-prompt AI workflows fail on long media. Context drifts and quotes lose timestamps.\n\nHere is the deterministic pipeline we built for '{clean_t}':\n1. Deterministic State Machines over naive prompt chains\n2. Mandatory millisecond audio grounding\n3. High-contrast 9:16 mobile subtitle burn-in\n\nWhat is your biggest workflow bottleneck when repurposing episodes?",
                    "shorts_description": f"How to master '{clean_t}' in under 60 seconds using multi-agent state graphs. #shorts #tech #podcast",
                    "blog_summary": f"In this breakdown, we examine the core frameworks from '{clean_t}' and how automated workflows generate 10x distribution leverage.",
                    "educational_notes": "Key concept: Deterministic cyclical graphs isolate transcription, highlight scoring, and drafting into independent nodes to prevent cascading errors.",
                    "relevant_hashtags": "#PodcastRepurposing #GenAI #VideoEditing #CreatorEconomy #Groq #TechTips",
                    "content_hooks": "1. Stop scrubbing audio manually in 2026.\n2. The #1 mistake ruining vertical video watch-time.\n3. How to get 10x distribution from 1 recording.",
                    "seo_titles": f"How to Repurpose '{clean_t}' with AI (2026 Guide)",
                    "seo_descriptions": f"Quick practical breakdown of '{clean_t}' for creators and media teams.",
                }
        return values


class SocialVideoChatRequest(BaseModel):
    video_id: str
    message: Optional[str] = None
    question: Optional[str] = None
    video_title: Optional[str] = None
    context: Optional[str] = None
    language: str = "english"  # "english" | "hindi" | "hinglish" | "en" | "hi"
    history: Optional[List[Dict[str, str]]] = None


class SocialVideoChatResponse(BaseModel):
    video_id: str
    reply: str
    language: str
    cited_timestamp: Optional[str] = None
    source: Optional[str] = "grounded"
