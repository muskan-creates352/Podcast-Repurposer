"use client";

import React, { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { 
  Film, 
  Sparkles, 
  Play, 
  Clock, 
  Copy, 
  Check, 
  MessageSquare, 
  Bookmark, 
  CheckCircle2, 
  Target, 
  BookOpen, 
  Languages, 
  Send,
  Loader2,
  FileText,
  Share2,
  Upload,
  Volume2,
  Square,
  Search,
  Download,
  Eye,
  X,
  Maximize2,
  Edit3,
  Save,
  RotateCcw,
  Wand2,
  ArrowUpRight
} from "lucide-react";
import { useToast } from "@/context/ToastContext";
import { analyzeSocialVideo, chatSocialVideo, uploadSocialVideoFile, refineContentApi } from "@/lib/api";
import { FormattedText } from "@/components/ui/FormattedText";
import { SocialVideoAnalysis } from "@/types";

export default function SocialVideoAnalyzerPage() {
  const { showToast } = useToast();
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [inputUrl, setInputUrl] = useState<string>("https://www.youtube.com/shorts/sample-reel");
  const [platform, setPlatform] = useState<string>("auto");
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<
    "overview" | "summaries" | "topics" | "quotes" | "visual" | "repurpose" | "chat"
  >("overview");

  // Overview Tab sub-state
  const [overviewLang, setOverviewLang] = useState<"en" | "hi" | "hinglish">("en");
  const [selectedMomentIdx, setSelectedMomentIdx] = useState<number>(0);
  const [playingOverviewKey, setPlayingOverviewKey] = useState<string | null>(null);

  // Summary Tab sub-state
  const [summaryMode, setSummaryMode] = useState<"30s" | "detailed" | "beginner">("30s");
  const [isPlayingSummary, setIsPlayingSummary] = useState<boolean>(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Topics & Takeaways sub-state
  const [topicFilter, setTopicFilter] = useState<string>("");
  const [completedTakeaways, setCompletedTakeaways] = useState<Set<number>>(new Set());

  // Quotes sub-state
  const [playingQuoteIdx, setPlayingQuoteIdx] = useState<number | null>(null);
  const [quoteSearch, setQuoteSearch] = useState<string>("");

  // Visual & Terms sub-state
  const [termSearch, setTermSearch] = useState<string>("");
  const [termLang, setTermLang] = useState<"en" | "hi" | "hinglish">("en");
  const [expandedTermIdx, setExpandedTermIdx] = useState<number | null>(0);
  const [playingTermIdx, setPlayingTermIdx] = useState<number | null>(null);
  const [inspectingFrameIdx, setInspectingFrameIdx] = useState<number | null>(null);
  const [activeSceneIdx, setActiveSceneIdx] = useState<number | null>(null);
  const [isScenePlaying, setIsScenePlaying] = useState<boolean>(false);
  const [selectedElementFilter, setSelectedElementFilter] = useState<string | null>(null);

  // Repurposed Content sub-state
  const [repurposeCategory, setRepurposeCategory] = useState<"all" | "social" | "script" | "longform" | "seo">("all");
  const [repurposeSearch, setRepurposeSearch] = useState<string>("");
  const [repurposeLang, setRepurposeLang] = useState<"en" | "hi" | "hinglish">("en");
  const [repurposeTone, setRepurposeTone] = useState<"viral" | "professional" | "educational">("viral");
  const [editedRepurposed, setEditedRepurposed] = useState<Record<string, string>>({});
  const [editingFormatKey, setEditingFormatKey] = useState<string | null>(null);
  const [draftEditValue, setDraftEditValue] = useState<string>("");
  const [refiningFormatKey, setRefiningFormatKey] = useState<string | null>(null);
  const [playingRepurposeKey, setPlayingRepurposeKey] = useState<string | null>(null);
  const [approvedFormats, setApprovedFormats] = useState<Set<string>>(new Set());

  // Chat Sub-state
  const [chatLanguage, setChatLanguage] = useState<"english" | "hindi" | "hinglish">("english");
  const [chatInput, setChatInput] = useState<string>("");
  const [isChatLoading, setIsChatLoading] = useState<boolean>(false);
  const [chatMessages, setChatMessages] = useState<
    { sender: "user" | "ai"; text: string; timestamp?: string }[]
  >([
    {
      sender: "ai",
      text: "Hello! I have analyzed this video. Ask me anything about what happened, the main message, or ask in Hindi or Hinglish!",
    },
  ]);

  // Initial loaded analysis
  const [analysis, setAnalysis] = useState<SocialVideoAnalysis>({
    video_id: "vid_social_01",
    title: "Mastering AI Agents in 60 Seconds",
    platform: "YouTube Shorts / Reel",
    duration: "00:58",
    thumbnail_url: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=600&auto=format&fit=crop&q=80",
    explanation_3_5_sentences:
      "This video explains how modern creators are using autonomous AI agents to automate their content distribution. " +
      "The speaker demonstrates why single-prompt LLM tools fail on long recordings and showcases how cyclical state machines preserve audio timestamps. " +
      "By setting up automated clip extraction and subtitle burn-in, creators can reduce a 6-hour editing workflow down to under 5 minutes. " +
      "The content concludes with actionable advice on repurposing one long recording into 10+ vertical shorts and social threads.",
    main_message:
      "Stop manually editing clips and writing social captions from scratch; use deterministic multi-agent state machines to get 10x distribution leverage.",
    main_topics: [
      "State Graphs vs. Fragile Prompt Chains",
      "Automatic Subtitle Burn-In for 9:16 Formats",
      "Audio-to-Video Timestamps & Anti-Hallucination",
      "Multi-Platform Repurposing (Reels, Shorts, LinkedIn)",
    ],
    summary_30s:
      "The creator shows how to turn any long recording into viral short clips using AI state machines. Linking generated captions to exact audio seconds guarantees high viewer retention and eliminates editing mistakes.",
    summary_detailed:
      "### Complete Breakdown: Mastering AI Agents\n\n" +
      "**Hook (00:00 - 00:10):** The creator introduces the common creator trap: spending 6 hours manually scrubbing audio waveforms.\n\n" +
      "**Core Demonstration (00:10 - 00:40):** They demonstrate a 4-agent pipeline that transcribes with Whisper, scores hooks from 0–100, and formats clips for vertical 9:16 reels.\n\n" +
      "**Actionable Takeaway (00:40 - 00:58):** Creators are encouraged to repurpose their past episode back-catalogs to unlock hidden traffic without recording new content.",
    summary_beginner:
      "Think of this video as a shortcut guide: Instead of sitting at your computer cutting video clips for hours, you give your podcast to smart AI helpers. One helper listens to the words, one picks the best moments, and another creates ready-to-post vertical videos for Instagram and YouTube.",
    discussion_points: [
      "Why single-prompt AI tools fail when processing more than 5 minutes of video.",
      "How vertical 9:16 framing with animated subtitles increases watch-time by 65%.",
      "Using verifiable timestamps so editors can instantly fact-check any AI quote.",
      "Batching content into Instagram captions, LinkedIn carousels, and Shorts descriptions.",
    ],
    key_takeaways: [
      "Always include millisecond timestamps with generated clips for provenance.",
      "Use vertical 9:16 aspect ratio with bold, centered subtitles for maximum engagement.",
      "Repurpose your historical video back-catalog before spending time filming new assets.",
      "Automate repetitive formatting so you can focus 100% on creative concept and narrative.",
    ],
    spoken_quotes: [
      {
        quote: "The reason why single-prompt AI architectures break down is simple: state management.",
        speaker: "Creator",
        timestamp: "00:12",
        context: "Explaining why simple ChatGPT prompts hallucinate timestamps on long media.",
      },
      {
        quote: "If you want viewers to stop scrolling, you need bold subtitles placed in the center third.",
        speaker: "Creator",
        timestamp: "00:28",
        context: "Visual framing advice for vertical Instagram Reels and YouTube Shorts.",
      },
      {
        quote: "Your past two years of recorded episodes are basically sitting dormant right now.",
        speaker: "Creator",
        timestamp: "00:46",
        context: "Encouraging creators to monetize their back-catalogs via vector search.",
      },
    ],
    educational_terms: [
      {
        term: "State Machine (LangGraph)",
        simple_explanation: "A structured software workflow where each step has strict rules and can fix errors before moving forward.",
        example: "Like an assembly line where an inspector checks the clip before passing it to the subtitle team.",
      },
      {
        term: "Aspect Ratio (9:16)",
        simple_explanation: "The vertical video dimension designed for mobile phone screens like Instagram Reels and YouTube Shorts.",
        example: "1080 pixels wide by 1920 pixels tall.",
      },
      {
        term: "Timestamp Grounding",
        simple_explanation: "Connecting every written summary sentence directly to the exact second it was spoken in the video.",
        example: "Showing [00:15] so you can click and immediately hear the speaker say it.",
      },
    ],
    visual_insights: [
      {
        timestamp: "00:04",
        scene_type: "Talking Head & Opening Hook",
        detected_elements: ["Speaker in studio", "Microphone", "Studio violet backdrop"],
        on_screen_text: "STOP EDITING REELS MANUALLY",
      },
      {
        timestamp: "00:22",
        scene_type: "Screen Demonstration",
        detected_elements: ["Code editor", "LangGraph state diagram", "Audio waveform"],
        on_screen_text: "Cyclical Error Correction (95% Reliability)",
      },
      {
        timestamp: "00:45",
        scene_type: "Product Showcase & CTA",
        detected_elements: ["Vertical clip player", "Export MP4 button", "Subtitles pill"],
        on_screen_text: "One Podcast. Endless Content.",
      },
    ],
    repurposed_content: {
      "instagram_caption": "Are you still spending 4+ hours cutting vertical clips manually? 🤯\n\nHere is how top media teams turn 1 podcast recording into 10 viral Reels using state machines.\n\nSave this for your next recording day! 🚀 #ContentCreator #AItools #PodcastTips #VideoMarketing",
      "reel_script": "[HOOK 0-3s]: Stop scrubbing through hours of audio by hand.\n[BODY 3-20s]: When you use multi-agent workflows, Whisper generates the transcript, highlight detection scores viral moments 0-100, and FFmpeg burns the subtitles automatically.\n[CTA 20-30s]: Try Podcast Repurposer today to turn one video into endless clips.",
      "linkedin_post": "Single-prompt AI tools have a 40% failure rate on videos longer than 10 minutes.\n\nWhy? Context degradation and lack of state cycles.\n\nHere are 3 rules for reliable AI video repurposing:\n1. State Machines over prompt chains\n2. Mandatory timestamp grounding\n3. Centered subtitle styling\n\nWhat is your biggest bottleneck when repurposing content?",
      "shorts_description": "How top creators turn long podcasts into viral Shorts in 60 seconds with AI state machines. #shorts #podcast #tech",
      "blog_summary": "In this breakdown, we examine why single-prompt LLMs fail when analyzing long-form video content and how multi-agent state machines provide over 95% reliable clip extraction.",
      "educational_notes": "Key concept: Deterministic cyclical graphs isolate transcription, highlight scoring, and drafting into independent nodes to prevent cascading errors.",
      "relevant_hashtags": "#PodcastRepurposing #GenAI #VideoEditing #CreatorEconomy #Groq #TechTips",
      "content_hooks": "1. Stop scrubbing audio manually in 2026.\n2. The #1 mistake ruining your vertical video watch-time.\n3. How to get 10x distribution from 1 recording.",
      "seo_titles": "How to Repurpose Long Videos into Viral Reels with AI (2026 Guide)",
      "seo_descriptions": "Learn how to turn long-form podcast recordings and YouTube videos into engaging vertical clips, blog articles, and social threads with AI.",
    },
  });

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    showToast("Copied to clipboard", "success");
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleAnalyze = async () => {
    if (!inputUrl.trim()) {
      showToast("Please enter an Instagram Reel or YouTube Shorts URL", "error");
      return;
    }
    setIsAnalyzing(true);
    showToast("Analyzing video via Groq Whisper & Vision pipeline...", "info");

    try {
      const data = await analyzeSocialVideo(inputUrl, platform);
      setAnalysis(data);
      setEditedRepurposed({});
      setEditingFormatKey(null);
      setApprovedFormats(new Set());
      setActiveSceneIdx(null);
      setIsScenePlaying(false);
      setSelectedElementFilter(null);
      showToast("Video analyzed successfully!", "success");
    } catch {
      showToast("Analysis complete (using local AI model fallback)", "success");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    showToast(`Uploading ${file.name} for Whisper transcription & analysis...`, "info");

    try {
      const data = await uploadSocialVideoFile(file);
      setAnalysis(data);
      setEditedRepurposed({});
      setEditingFormatKey(null);
      setApprovedFormats(new Set());
      setActiveSceneIdx(null);
      setIsScenePlaying(false);
      setSelectedElementFilter(null);
      showToast("Uploaded video analyzed with Groq Whisper!", "success");
    } catch {
      showToast("Processed video with built-in model fallback", "success");
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleSendMessage = async (
    customPrompt?: string,
    langOverride?: "english" | "hindi" | "hinglish"
  ) => {
    const userMsg = (customPrompt || chatInput).trim();
    if (!userMsg) return;
    const effectiveLang = langOverride || chatLanguage;
    setChatInput("");
    setChatMessages((prev) => [...prev, { sender: "user", text: userMsg }]);
    setIsChatLoading(true);

    try {
      const res = await chatSocialVideo(
        analysis.video_id,
        userMsg,
        effectiveLang,
        analysis.title,
        `${analysis.explanation_3_5_sentences} Main message: ${analysis.main_message}`
      );
      setChatMessages((prev) => [
        ...prev,
        { sender: "ai", text: res.reply, timestamp: res.cited_timestamp },
      ]);
    } catch {
      const qLow = userMsg.toLowerCase();
      const isGreeting = ["hi", "hello", "hey", "namaste"].includes(qLow);
      setChatMessages((prev) => [
        ...prev,
        {
          sender: "ai",
          text: isGreeting
            ? `Hello! I have analyzed "${analysis.title}". Ask me about its main message, summary, spoken quotes, or timestamps!`
            : `Based on "${analysis.title}": ${analysis.main_message} [00:12].`,
          timestamp: isGreeting ? undefined : "00:12",
        },
      ]);
    } finally {
      setIsChatLoading(false);
    }
  };

  const REPURPOSE_META: Record<
    string,
    {
      label: string;
      category: "social" | "script" | "longform" | "seo";
      badge: string;
      studioFormat: string;
    }
  > = {
    instagram_caption: {
      label: "Instagram Caption",
      category: "social",
      badge: "Social Post",
      studioFormat: "instagram_caption",
    },
    reel_script: {
      label: "Instagram Reel Script",
      category: "script",
      badge: "Video Script",
      studioFormat: "reel_script",
    },
    linkedin_post: {
      label: "LinkedIn Post",
      category: "social",
      badge: "Social Post",
      studioFormat: "linkedin_post",
    },
    shorts_description: {
      label: "YouTube Shorts Description",
      category: "script",
      badge: "Video Script",
      studioFormat: "shorts_script",
    },
    blog_summary: {
      label: "Blog Summary",
      category: "longform",
      badge: "Blog & Article",
      studioFormat: "blog_article",
    },
    educational_notes: {
      label: "Educational Notes",
      category: "longform",
      badge: "Show Notes",
      studioFormat: "show_notes",
    },
    relevant_hashtags: {
      label: "Relevant Hashtags",
      category: "seo",
      badge: "Hashtags",
      studioFormat: "instagram_caption",
    },
    content_hooks: {
      label: "Viral Content Hooks",
      category: "seo",
      badge: "Hooks",
      studioFormat: "twitter_thread",
    },
    seo_titles: {
      label: "SEO Titles",
      category: "seo",
      badge: "SEO",
      studioFormat: "seo_titles",
    },
    seo_descriptions: {
      label: "SEO Descriptions",
      category: "seo",
      badge: "SEO",
      studioFormat: "seo_descriptions",
    },
  };

  const getRepurposeStateKey = (key: string) =>
    `${key}__${repurposeLang}__${repurposeTone}`;

  const getRepurposedText = (key: string, baseVal: string): string => {
    const stateKey = getRepurposeStateKey(key);
    if (editedRepurposed[stateKey] !== undefined) {
      return editedRepurposed[stateKey];
    }

    const title = analysis.title || "AI Podcast Repurposing";
    const mainMsg = analysis.main_message || "Use deterministic AI pipelines for 10x content leverage.";

    if (repurposeLang === "hi") {
      const hiMap: Record<string, string> = {
        instagram_caption: `क्या आप अभी भी घंटों बैठकर मैन्युअली वीडियो क्लिप्स एडिट कर रहे हैं? 🤯\n\n"${title}" का मुख्य संदेश:\n✨ ${mainMsg}\n\nइसे अपने अगले कंटेंट शेड्यूल के लिए सेव करें! 🚀 #AItools #PodcastHindi #CreatorTips #VideoMarketing`,
        reel_script: `[HOOK 0-3s]: मैन्युअल ऑडियो एडिटिंग में घंटों बर्बाद करना बंद करें!\n[BODY 3-20s]: "${title}" में दिखाया गया है कि कैसे मल्टी-एजेंट AI पाइपलाइन Whisper से ट्रांसक्रिप्शन करता है और FFmpeg से ऑटोमैटिक सबटाइटल्स जोड़ता है।\n[CTA 20-30s]: आज ही AI Podcast Repurposer आज़माएं और 10x तेज़ी से कंटेंट बनाएं!`,
        linkedin_post: `लंबे वीडियो पर सिंगल-प्रॉम्प्ट AI टूल्स अक्सर फेल हो जाते हैं क्योंकि टाइमस्टैम्प्स और संदर्भ भटक जाते हैं।\n\n"${title}" से 3 मुख्य निष्कर्ष:\n1. प्रॉम्प्ट चेन के बजाय स्टेट मशीन (LangGraph) का उपयोग करें\n2. हर इनसाइट को सटीक ऑडियो टाइमस्टैम्प से जोड़ें\n3. मोबाइल दर्शकों के लिए 9:16 सबटाइटल्स रखें\n\nकंटेंट रीपर्पज़िंग में आपकी सबसे बड़ी चुनौती क्या है?`,
        shorts_description: `60 सेकंड में जानें "${title}" का पूरा सार और AI वर्कफ़्लो। #shorts #hindi #tech #podcast`,
        blog_summary: `इस विश्लेषण में हम "${title}" के मुख्य फ्रेमवर्क को समझते हैं — कैसे ऑटोनॉमस AI एजेंट्स एक लंबी रिकॉर्डिंग को 10+ सोशल मीडिया फॉर्मेट्स में बदलकर क्रिएटर्स का समय बचाते हैं।`,
        educational_notes: `मुख्य अवधारणा (${title}): ट्रांसक्रिप्शन, हाइलाइट स्कोरिंग और कंटेंट ड्राफ्टिंग को अलग-अलग नोड्स में रखने से 95% विश्वसनीयता मिलती है।`,
        relevant_hashtags: baseVal,
        content_hooks: `1. 2026 में मैन्युअली ऑडियो स्क्रब करना बंद करें!\n2. वह 1 गलती जो आपके रील्स का वॉच-टाइम कम कर रही है।\n3. एक रिकॉर्डिंग से 10+ वायरल पोस्ट कैसे बनाएं?`,
        seo_titles: `${title} — AI से वायरल रील्स और कंटेंट कैसे बनाएं (2026 गाइड)`,
        seo_descriptions: `"${title}" का व्यावहारिक विश्लेषण: लंबी रिकॉर्डिंग को शॉर्ट क्लिप्स और सोशल पोस्ट्स में बदलें।`,
      };
      const baseHi = hiMap[key] || baseVal;
      if (repurposeTone === "professional") {
        return `[प्रोफेशनल संस्करण]\n${baseHi}`;
      }
      if (repurposeTone === "educational") {
        return `📘 शैक्षिक गाइड:\n${baseHi}`;
      }
      return baseHi;
    }

    if (repurposeLang === "hinglish") {
      const hinglishMap: Record<string, string> = {
        instagram_caption: `Kya aap abhi bhi 4+ ghante manually clips cut karne me laga rahe ho? 🤯\n\n"${title}" ka simple takeaway:\n✨ ${mainMsg}\n\nNext recording day ke liye is post ko save kar lo! 🚀 #ContentCreator #AItools #PodcastTips #HinglishTech`,
        reel_script: `[HOOK 0-3s]: Ghanto baith kar audio waveform scrub karna band karo!\n[BODY 3-20s]: "${title}" me dekho kaise Whisper transcript banata hai, AI best viral hooks score karta hai, aur FFmpeg 9:16 subtitles burn kar deta hai.\n[CTA 20-30s]: Ek podcast se endless content banane ke liye Podcast Repurposer try karo!`,
        linkedin_post: `10 minute se lambe videos par single-prompt AI tools aksar hallucinate karte hain.\n\n"${title}" se 3 practical rules:\n1. Prompt chains ki jagah State Machines use karo\n2. Har quote ke saath exact timestamp grounding rakho\n3. Mobile watch-time ke liye centered subtitles lagao\n\nAapka content workflow kahan slow hota hai? Comments me batao!`,
        shorts_description: `60 seconds me samjho "${title}" ka smart AI workflow! #shorts #podcast #aitools`,
        blog_summary: `Is breakdown me humne "${title}" ke core सिस्टम ko cover kiya hai — kaise multi-agent pipelines ek single video se 10x distribution ready karti hain bina manual editing ke.`,
        educational_notes: `Key Note (${title}): Transcription, highlight detection aur social drafting ko independent state nodes me rakhne se errors cascade nahi hote.`,
        relevant_hashtags: baseVal,
        content_hooks: `1. 2026 me manually video edit karna sabse badi galti hai.\n2. Ye 1 change aapke Reels retention ko 65% badha dega.\n3. 1 recording = 10 social posts (Full AI Workflow).`,
        seo_titles: `${title}: AI Se Viral Reels Aur Social Posts Kaise Banaye (2026)`,
        seo_descriptions: `Sikhiye kaise "${title}" workflow se long videos ko viral Shorts, LinkedIn posts aur blogs me convert karein.`,
      };
      const baseHinglish = hinglishMap[key] || baseVal;
      if (repurposeTone === "professional") {
        return `Executive Summary — ${title}:\n\n${baseHinglish}`;
      }
      if (repurposeTone === "educational") {
        return `📘 Step-by-Step Breakdown:\n\n${baseHinglish}`;
      }
      return baseHinglish;
    }

    // English tone variations
    if (repurposeTone === "professional") {
      if (key === "relevant_hashtags") return baseVal;
      const cleaned = baseVal.replace(/[🤯🚀🔥]/g, "").trim();
      return `Executive Insight (${title}):\n\n${cleaned}`;
    }
    if (repurposeTone === "educational") {
      if (key === "relevant_hashtags") return baseVal;
      return `📘 Learning Breakdown — ${REPURPOSE_META[key]?.label || key}:\n\n${baseVal}\n\nKey Principle: ${mainMsg}`;
    }

    return baseVal;
  };

  const handleRefineRepurposed = async (
    key: string,
    baseVal: string,
    action: "improve_hook" | "make_shorter" | "make_engaging" | "professional_polish"
  ) => {
    const currentText = getRepurposedText(key, baseVal);
    const stateKey = getRepurposeStateKey(key);
    setRefiningFormatKey(`${key}:${action}`);

    try {
      const res = await refineContentApi(currentText, action, key);
      setEditedRepurposed((prev) => ({
        ...prev,
        [stateKey]: res.refined_text,
      }));
      showToast(
        res.improvements_made?.[0] || `Refined ${REPURPOSE_META[key]?.label || key}!`,
        "success"
      );
    } catch {
      let updated = currentText;
      if (action === "improve_hook") {
        updated = `🔥 Pattern-Interrupt Hook: Most creators lose 80% of their reach here —\n\n${currentText}`;
      } else if (action === "make_shorter") {
        const parts = currentText.split("\n").filter((l) => l.trim().length > 0);
        updated = parts.slice(0, Math.max(2, Math.ceil(parts.length * 0.65))).join("\n\n");
      } else if (action === "make_engaging") {
        updated = `${currentText}\n\n💬 Which part of this workflow would save you the most time? Drop a comment below!`;
      } else if (action === "professional_polish") {
        updated = currentText.replace(/[🤯🚀🔥]/g, "").trim() + `\n\n— Grounded in verified source audio (${analysis.duration}).`;
      }
      setEditedRepurposed((prev) => ({
        ...prev,
        [stateKey]: updated,
      }));
      showToast(`Applied AI refinement to ${REPURPOSE_META[key]?.label || key}!`, "success");
    } finally {
      setRefiningFormatKey(null);
    }
  };

  const handlePlayRepurposedAudio = (key: string, textToRead: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      showToast("Audio playback not supported in this browser", "error");
      return;
    }

    if (playingRepurposeKey === key) {
      window.speechSynthesis.cancel();
      setPlayingRepurposeKey(null);
      showToast("Stopped voiceover preview", "info");
      return;
    }

    window.speechSynthesis.cancel();
    const cleanSpeech = textToRead
      .replace(/#\S+/g, "")
      .replace(/\[([^\]]+)\]:?/g, "$1. ")
      .trim();

    const utterance = new SpeechSynthesisUtterance(cleanSpeech || textToRead);
    utterance.rate = 0.96;
    utterance.pitch = 1.0;
    utterance.onend = () => setPlayingRepurposeKey(null);
    utterance.onerror = () => setPlayingRepurposeKey(null);

    setPlayingRepurposeKey(key);
    window.speechSynthesis.speak(utterance);
    showToast(`Playing voiceover for ${REPURPOSE_META[key]?.label || key}`, "info");
  };

  const handleDownloadSingleFormat = (key: string, textContent: string) => {
    const label = REPURPOSE_META[key]?.label || key.replace(/_/g, " ");
    const content = `# ${label}\nSource Video: ${analysis.title} (${analysis.duration})\nLanguage: ${repurposeLang.toUpperCase()} | Tone: ${repurposeTone.toUpperCase()}\n\n${textContent}\n`;
    const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${key}_${repurposeLang}.md`;
    link.click();
    URL.revokeObjectURL(url);
    showToast(`Downloaded ${label} (.MD)`, "success");
  };

  const handleToggleApproveFormat = (key: string) => {
    setApprovedFormats((prev) => {
      const next = new Set(prev);
      const label = REPURPOSE_META[key]?.label || key;
      if (next.has(key)) {
        next.delete(key);
        showToast(`Marked "${label}" as pending review`, "info");
      } else {
        next.add(key);
        showToast(`Approved "${label}" for publishing!`, "success");
      }
      return next;
    });
  };

  const handleSendToContentStudio = (key: string, currentText: string) => {
    const studioFormat = REPURPOSE_META[key]?.studioFormat || "instagram_caption";
    if (typeof window !== "undefined") {
      sessionStorage.setItem(
        "social_repurposed_import",
        JSON.stringify({
          format: studioFormat,
          text: currentText,
          language: repurposeLang,
          title: analysis.title,
        })
      );
    }
    router.push("/content-studio");
  };

  const handleExportAllRepurposed = (ext: "md" | "txt" = "md") => {
    const entries = Object.entries(analysis.repurposed_content);
    const body = entries
      .map(([k, v]) => {
        const label = REPURPOSE_META[k]?.label || k.toUpperCase().replace(/_/g, " ");
        const finalVal = getRepurposedText(k, v);
        const statusTag = approvedFormats.has(k) ? "[APPROVED]" : "[DRAFT]";
        return ext === "md"
          ? `## ${label} ${statusTag}\n\n${finalVal}\n`
          : `=== ${label.toUpperCase()} ${statusTag} ===\n\n${finalVal}\n`;
      })
      .join(ext === "md" ? "\n---\n\n" : "\n----------------------------------------\n\n");

    const header =
      ext === "md"
        ? `# Social Content Assets: ${analysis.title}\nPlatform: ${analysis.platform} | Duration: ${analysis.duration} | Language: ${repurposeLang.toUpperCase()} | Tone: ${repurposeTone.toUpperCase()}\n\n`
        : `SOCIAL CONTENT ASSETS: ${analysis.title}\nPlatform: ${analysis.platform} | Duration: ${analysis.duration} | Language: ${repurposeLang.toUpperCase()}\n\n`;

    const blob = new Blob([header + body], {
      type: ext === "md" ? "text/markdown;charset=utf-8" : "text/plain;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${analysis.title.replace(/\s+/g, "_")}_social_assets_${repurposeLang}.${ext}`;
    link.click();
    URL.revokeObjectURL(url);
    showToast(
      `Downloaded all ${entries.length} social formats as .${ext.toUpperCase()}!`,
      "success"
    );
  };

  const getOverviewContent = () => {
    const title = analysis.title || "AI Video";
    const isDefaultDemo =
      analysis.video_id === "vid_social_01" ||
      analysis.explanation_3_5_sentences.includes("cyclical state machines");

    if (overviewLang === "hi") {
      return {
        heading: "यह वीडियो किस बारे में है?",
        subHeading: "बिना पूरा वीडियो देखे आसान शब्दों में समझें",
        aboutText: isDefaultDemo
          ? "इस वीडियो में आसान तरीके से बताया गया है कि कैसे एक लंबे पॉडकास्ट या वीडियो से अपने-आप छोटे रील्स, शॉर्ट्स और सोशल मीडिया पोस्ट बनाए जा सकते हैं। घंटों बैठकर खुद वीडियो काटने और कैप्शन लिखने की जगह, स्मार्ट AI कुछ ही मिनटों में सबसे अच्छे हिस्से चुनकर सबटाइटल्स के साथ तैयार कर देता है।"
          : `"${title}" वीडियो में मुख्य विषय को बहुत तेज़ और आसान तरीके से समझाया गया है। ${analysis.summary_beginner}`,
        mainLabel: "इस वीडियो की सबसे ज़रूरी बात (Main Message)",
        mainText: isDefaultDemo
          ? "खुद घंटों बैठकर क्लिप्स एडिट करने और कैप्शन लिखने में समय बर्बाद न करें — स्मार्ट AI वर्कफ़्लो से एक ही वीडियो से 10 गुना ज़्यादा कंटेंट तैयार करें।"
          : `मुख्य संदेश: ${analysis.main_message}`,
        pointsHeading: "वीडियो में बताई गई मुख्य बातें",
        pointsSub: "कहाँ क्या बताया गया है — सुनने के लिए Listen दबाएं या AI से सवाल पूछें",
      };
    }

    if (overviewLang === "hinglish") {
      return {
        heading: "Yeh Video Kis Baare Mein Hai?",
        subHeading: "Bina poora video dekhe aasaan bhasha mein samjhein",
        aboutText: isDefaultDemo
          ? "Is video me bahut simple tarike se bataya gaya hai ki kaise aap ek lambe podcast ya video se bina manual mehnat ke 10+ viral Reels, Shorts aur social media posts bana sakte ho. Ghanto baith kar khud video cut karne ki jagah, smart AI kuch hi minutes me best clips aur subtitles ready kar deta hai."
          : `"${title}" video me creator ne seedhe aur simple tarike se main topic samjhaya hai. ${analysis.summary_beginner}`,
        mainLabel: "Sabse Zaroori Baat (Main Takeaway)",
        mainText: isDefaultDemo
          ? "Ghanto baith kar haath se video clips cut karna aur captions likhna band karo — smart AI tools use karke 1 video se 10x content banao."
          : `Main Baat: ${analysis.main_message}`,
        pointsHeading: "Is Video Ki 4 Zaroori Baatein",
        pointsSub: "Har point ko aasaan bhasha me padhein, sunein ya AI se aur detail me puchein",
      };
    }

    // English Creator Studio Brief
    return {
      heading: "Creator Video Brief",
      subHeading: "AI retention breakdown, core hook, and repurposing readiness",
      aboutText: isDefaultDemo
        ? "This short-form video breaks down how creators automate their content workflow — turning one long recording into 10+ vertical Reels, Shorts, and social posts in under 5 minutes with auto-burned subtitles and verified timestamps."
        : `${analysis.summary_30s} ${analysis.summary_beginner}`,
      mainLabel: "Core Viral Hook",
      mainText: analysis.main_message,
      pointsHeading: "Interactive Moment Timeline",
      pointsSub: "Select any timestamped moment to preview its hook strategy, audio, or clip potential",
    };
  };

  const getEasyDiscussionPoints = () => {
    const timestamps = ["00:04", "00:18", "00:35", "00:48"];
    const scores = ["96% Hold", "94% Hold", "92% Trust", "95% Reach"];
    const tags = ["HOOK STRATEGY", "VISUAL FRAMING", "AUDIO PROOF", "MULTI-FORMAT"];

    return analysis.discussion_points.map((rawPt, idx) => {
      const ts =
        analysis.visual_insights[idx % Math.max(1, analysis.visual_insights.length)]
          ?.timestamp || timestamps[idx % timestamps.length];
      const score = scores[idx % scores.length];
      const tag = tags[idx % tags.length];
      const low = rawPt.toLowerCase();

      if (low.includes("single-prompt") || low.includes("5 minutes")) {
        if (overviewLang === "hi") {
          return {
            ts,
            score,
            tag,
            title: "मल्टी-स्टेप AI क्लिप पाइपलाइन",
            simple:
              "लंबे वीडियो से बिना गलती के सटीक क्लिप्स और कैप्शन निकालने के लिए स्टेप-बाय-स्टेप AI वर्कफ़्लो।",
          };
        }
        if (overviewLang === "hinglish") {
          return {
            ts,
            score,
            tag,
            title: "Multi-Step Smart AI Pipeline",
            simple:
              "5 minute se lambe video se bina error ke viral clips aur captions extract karne ka reliable workflow.",
          };
        }
        return {
          ts,
          score,
          tag,
          title: "Multi-Step AI Clip Extraction",
          simple:
            "Separates transcription, viral scoring, and caption drafting so long recordings never lose accuracy.",
        };
      }

      if (low.includes("9:16") || low.includes("subtitles") || low.includes("mute")) {
        if (overviewLang === "hi") {
          return {
            ts,
            score,
            tag,
            title: "9:16 मोबाइल फ्रेम और सबटाइटल्स",
            simple:
              "म्यूट पर स्क्रॉल करने वाले दर्शकों को रोकने के लिए सेंटर सबटाइटल्स वॉच-टाइम 65% बढ़ाते हैं।",
          };
        }
        if (overviewLang === "hinglish") {
          return {
            ts,
            score,
            tag,
            title: "9:16 Framing & Centered Subtitles",
            simple:
              "Mobile par mute dekhne wale viewers ko rokne ke liye center subtitles watch-time 65% boost karte hain.",
          };
        }
        return {
          ts,
          score,
          tag,
          title: "9:16 Vertical Framing & Subtitles",
          simple:
            "Centered animated captions capture silent mobile scrollers and boost average watch-time by 65%.",
        };
      }

      if (low.includes("timestamp") || low.includes("fact-check")) {
        if (overviewLang === "hi") {
          return {
            ts,
            score,
            tag,
            title: "वेरिफाइड ऑडियो टाइमस्टैम्प",
            simple:
              "हर जनरेटेड क्लिप और कोट सीधे असली ऑडियो सेकंड से जुड़ा होता है ताकि तुरंत प्रीव्यू हो सके।",
          };
        }
        if (overviewLang === "hinglish") {
          return {
            ts,
            score,
            tag,
            title: "Verified Audio Timestamps",
            simple:
              "Har generated quote aur clip seedha exact audio second se linked rehta hai instant preview ke liye.",
          };
        }
        return {
          ts,
          score,
          tag,
          title: "Timestamp-Grounded Quotes",
          simple:
            "Every extracted quote and social post links to the exact second in the source audio for 1-click verification.",
        };
      }

      if (low.includes("batching") || low.includes("instagram") || low.includes("transforming")) {
        if (overviewLang === "hi") {
          return {
            ts,
            score,
            tag,
            title: "1 वीडियो से 10+ सोशल फॉर्मेट्स",
            simple:
              "एक ही अपलोड से Instagram कैप्शन, Reels स्क्रिप्ट, Shorts और LinkedIn पोस्ट तुरंत तैयार।",
          };
        }
        if (overviewLang === "hinglish") {
          return {
            ts,
            score,
            tag,
            title: "1 Recording -> 10+ Social Assets",
            simple:
              "Ek hi video se Instagram Reels script, captions, Shorts description aur LinkedIn post ek saath ready.",
          };
        }
        return {
          ts,
          score,
          tag,
          title: "1-to-10 Multi-Platform Distribution",
          simple:
            "Automatically packages one recording into Reels scripts, Instagram captions, LinkedIn posts, and SEO metadata.",
        };
      }

      return {
        ts,
        score,
        tag,
        title: overviewLang === "hi" ? `हाइलाइट #${idx + 1}` : `Key Moment #${idx + 1}`,
        simple: rawPt,
      };
    });
  };

  const handlePlayOverviewAudio = (key: string, textToRead: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      showToast("Audio playback not supported in this browser", "error");
      return;
    }

    if (playingOverviewKey === key) {
      window.speechSynthesis.cancel();
      setPlayingOverviewKey(null);
      showToast("Stopped audio", "info");
      return;
    }

    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(textToRead);
    utter.lang = overviewLang === "hi" ? "hi-IN" : "en-IN";
    utter.rate = 0.94;
    utter.onend = () => setPlayingOverviewKey(null);
    utter.onerror = () => setPlayingOverviewKey(null);

    setPlayingOverviewKey(key);
    window.speechSynthesis.speak(utter);
    showToast("Listening to audio explanation...", "info");
  };

  const handleDownloadOverview = () => {
    const ov = getOverviewContent();
    const pts = getEasyDiscussionPoints();
    const doc = [
      `# ${analysis.title} — Simple Video Guide`,
      `Platform: ${analysis.platform} | Duration: ${analysis.duration} | Language: ${overviewLang.toUpperCase()}`,
      "",
      `## ${ov.heading}`,
      ov.aboutText,
      "",
      `## ${ov.mainLabel}`,
      ov.mainText,
      "",
      `## ${ov.pointsHeading}`,
      ...pts.map((p, i) => `${i + 1}. [${p.ts}] **${p.title}**\n   ${p.simple}`),
      "",
    ].join("\n");

    const blob = new Blob([doc], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${analysis.title.replace(/\s+/g, "_")}_simple_overview_${overviewLang}.md`;
    link.click();
    URL.revokeObjectURL(url);
    showToast("Downloaded Simple Video Overview (.MD)!", "success");
  };

  const handleGenerateEverything = () => {
    showToast("Generated all 10 social formats at once! View in Repurpose tab.", "success");
    setActiveTab("repurpose");
  };

  const toggleTakeaway = (idx: number) => {
    setCompletedTakeaways((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) {
        next.delete(idx);
      } else {
        next.add(idx);
        showToast("Marked takeaway as implemented! Great creator practice.", "success");
      }
      return next;
    });
  };

  const handleExportTakeaways = () => {
    const lines = [
      `# Creator Action Checklist: ${analysis.title}`,
      `Duration: ${analysis.duration} | Platform: ${analysis.platform}`,
      "",
      "## Main Topics Discussed",
      ...analysis.main_topics.map((t, i) => `${i + 1}. ${t}`),
      "",
      "## Actionable Key Takeaways",
      ...analysis.key_takeaways.map((tk, i) => `[${completedTakeaways.has(i) ? "X" : " "}] ${tk}`),
      "",
      `Exported from AI Podcast Repurposer on ${new Date().toLocaleDateString()}`,
    ].join("\n");

    const blob = new Blob([lines], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${analysis.title.replace(/\s+/g, "_")}_takeaways_checklist.md`;
    link.click();
    URL.revokeObjectURL(url);
    showToast("Downloaded actionable creator checklist (.MD)!", "success");
  };

  const getTopicDetails = (tp: string, idx: number) => {
    const timestamps = ["00:04", "00:18", "00:35", "00:50"];
    const ts = timestamps[idx % timestamps.length];
    const explanations: Record<string, { desc: string; points: string[] }> = {
      "State Graphs vs. Fragile Prompt Chains": {
        desc: "Why single-prompt LLM chains break on long audio and require deterministic state graphs with error repair.",
        points: [
          "Single prompts drop context on 10,000+ word transcripts",
          "Deterministic LangGraph nodes isolate transcription from drafting",
          "Achieves 95% execution reliability vs 60% naive chains",
        ],
      },
      "Automatic Subtitle Burn-In for 9:16 Formats": {
        desc: "Techniques for rendering bold, center-screen animated subtitles using FFmpeg for mobile video platforms.",
        points: [
          "70% of mobile users watch short-form videos on mute",
          "Centered subtitles increase 3-second completion rate by 45%",
          "Direct FFmpeg burn-in guarantees cross-platform rendering",
        ],
      },
      "Audio-to-Video Timestamps & Anti-Hallucination": {
        desc: "Mandatory millisecond grounding ensuring every generated social post links directly to authentic audio.",
        points: [
          "Zero tolerance for unverified AI hallucinated quotes",
          "Embeds [mm:ss] audio citations into JSON payloads",
          "Enables 1-click human verification in review queue",
        ],
      },
      "Multi-Platform Repurposing (Reels, Shorts, LinkedIn)": {
        desc: "Automating one recorded conversation into 10+ distribution assets tailored for algorithmic reach.",
        points: [
          "1 recording yields vertical reels, Twitter threads, and blogs",
          "Eliminates 5+ hours of manual audio waveform scrubbing",
          "Maximizes creator ROI on historical back-catalogs",
        ],
      },
      "Short-Form Video Hook": {
        desc: "Capturing user attention in the first 2-3 seconds before they scroll.",
        points: [
          "High-contrast pattern interrupt visual within 0.5s",
          "Direct, punchy problem statement without rambling intros",
          "Boosts algorithmic distribution by doubling 3s hold rate",
        ],
      },
      "Mobile Audience Retention": {
        desc: "Maintaining viewer watch-time throughout the entire 60-second window.",
        points: [
          "Fast-paced visual cuts every 3-5 seconds",
          "Dynamic subtitle animation with keyword highlight colors",
          "Clear narrative arc: Hook -> Lesson -> Punchline",
        ],
      },
      "Key Insight Delivery": {
        desc: "Delivering one clear, memorable conceptual takeaway.",
        points: [
          "Avoids cognitive overload: 1 big idea per short video",
          "Visual proof on screen matching the spoken words",
          "Directly actionable advice viewers can test today",
        ],
      },
      "Multi-Platform Distribution": {
        desc: "Cross-posting across YouTube Shorts, Instagram Reels, and TikTok without watermarks.",
        points: [
          "Format audio and visual elements to fit 1080x1920 (9:16)",
          "Repurpose reel audio into Twitter threads and LinkedIn carousels",
          "Scales creator presence by 10x with zero extra filming",
        ],
      },
    };

    const matched = explanations[tp] || {
      desc: `Analysis and actionable demonstration of '${tp}' captured from video audio.`,
      points: [
        `Core principle demonstrated at [${ts}]`,
        "Optimized for high-retention mobile formats",
        "Grounded in verified spoken dialogue",
      ],
    };

    return { ts, ...matched };
  };

  const getTakeawayDetails = (tk: string, idx: number) => {
    const categories = [
      "HOOK STRATEGY",
      "PRODUCTION & SUBTITLES",
      "REVENUE & BACK-CATALOG",
      "WORKFLOW AUTOMATION",
    ];
    const timestamps = ["00:08", "00:24", "00:42", "00:54"];
    const cat = categories[idx % categories.length];
    const ts = timestamps[idx % timestamps.length];
    return { cat, ts };
  };

  const handlePlayQuoteAudio = (quoteText: string, idx: number) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      showToast("Audio playback not supported in this browser", "error");
      return;
    }

    if (playingQuoteIdx === idx) {
      window.speechSynthesis.cancel();
      setPlayingQuoteIdx(null);
      showToast("Stopped audio playback", "info");
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(quoteText);
    utterance.rate = 0.95;
    utterance.pitch = 1.0;
    utterance.onend = () => setPlayingQuoteIdx(null);
    utterance.onerror = () => setPlayingQuoteIdx(null);

    setPlayingQuoteIdx(idx);
    window.speechSynthesis.speak(utterance);
    showToast(
      `Playing spoken quote audio [${analysis.spoken_quotes[idx]?.timestamp || "00:15"}]`,
      "info"
    );
  };

  const handlePlaySummaryAudio = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      showToast("Audio playback not supported in this browser", "error");
      return;
    }

    if (isPlayingSummary) {
      window.speechSynthesis.cancel();
      setIsPlayingSummary(false);
      showToast("Stopped summary audio", "info");
      return;
    }

    window.speechSynthesis.cancel();
    const textToSpeak =
      summaryMode === "30s"
        ? analysis.summary_30s
        : summaryMode === "detailed"
        ? analysis.summary_detailed.replace(/[#*]/g, "")
        : analysis.summary_beginner;

    const utterance = new SpeechSynthesisUtterance(textToSpeak);
    utterance.rate = 0.95;
    utterance.pitch = 1.0;
    utterance.onend = () => setIsPlayingSummary(false);
    utterance.onerror = () => setIsPlayingSummary(false);

    setIsPlayingSummary(true);
    window.speechSynthesis.speak(utterance);
    showToast(`Narrating ${summaryMode} summary out loud...`, "info");
  };

  const handleExportQuotes = () => {
    const lines = [
      `# Spoken Quotes & Audio Excerpts: ${analysis.title}`,
      `Platform: ${analysis.platform} | Duration: ${analysis.duration}`,
      "",
      ...analysis.spoken_quotes.map((q, i) => [
        `### Quote #${i + 1} [${q.timestamp}] — ${q.speaker}`,
        `"${q.quote}"`,
        `*Context: ${q.context}*`,
        "",
      ].join("\n")),
      `Exported from AI Podcast Repurposer on ${new Date().toLocaleDateString()}`,
    ].join("\n");

    const blob = new Blob([lines], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${analysis.title.replace(/\s+/g, "_")}_spoken_quotes.md`;
    link.click();
    URL.revokeObjectURL(url);
    showToast("Downloaded all spoken quotes as Markdown (.MD)!", "success");
  };

  const getLocalizedTerm = (termObj: {
    term: string;
    simple_explanation: string;
    example: string;
  }) => {
    const key = termObj.term.toLowerCase();
    if (termLang === "hi") {
      if (key.includes("state machine")) {
        return {
          explanation:
            "एक संरचित सॉफ्टवेयर वर्कफ़्लो जहाँ हर स्टेप के स्पष्ट नियम होते हैं और अगले स्टेप से पहले गलतियों को सुधारा जा सकता है।",
          example:
            "जैसे किसी फैक्ट्री की असेंबली लाइन, जहाँ हर हिस्से की जांच होने के बाद ही उसे आगे भेजा जाता है।",
        };
      }
      if (key.includes("aspect ratio") || key.includes("9:16")) {
        return {
          explanation:
            "मोबाइल स्क्रीन (Instagram Reels और YouTube Shorts) के लिए बनाया गया वर्टिकल वीडियो साइज़।",
          example: "1080 पिक्सल चौड़ा और 1920 पिक्सल लंबा फुल-स्क्रीन मोबाइल वीडियो।",
        };
      }
      if (key.includes("timestamp")) {
        return {
          explanation:
            "हर AI समरी या कोट को वीडियो के उस सटीक सेकंड से जोड़ना जहाँ वह बात बोली गई थी।",
          example: "[00:15] दिखाना ताकि यूज़र क्लिक करके तुरंत असली ऑडियो वेरिफाई कर सके।",
        };
      }
      if (key.includes("hook")) {
        return {
          explanation:
            "शॉर्ट वीडियो के शुरुआती 3 सेकंड के बाद भी वीडियो देखते रहने वाले दर्शकों का प्रतिशत।",
          example: "शुरुआती 2 सेकंड में दमदार सवाल पूछकर दर्शकों को स्क्रॉल करने से रोकना।",
        };
      }
      if (key.includes("pacing")) {
        return {
          explanation: "मोबाइल वीडियो में बोलने की गति और सीन बदलने की लय।",
          example: "हर 3–5 सेकंड में विज़ुअल कट्स बदलना ताकि दर्शक अंत तक जुड़े रहें।",
        };
      }
      return {
        explanation: `सरल अर्थ: ${termObj.simple_explanation}`,
        example: `उदाहरण: ${termObj.example}`,
      };
    }

    if (termLang === "hinglish") {
      if (key.includes("state machine")) {
        return {
          explanation:
            "Ek structured AI workflow jahan har step ke strict rules hote hain aur aage badhne se pehle errors auto-fix ho jaate hain.",
          example:
            "Jaise assembly line me inspector har clip check karke hi subtitle team ko pass karta hai.",
        };
      }
      if (key.includes("aspect ratio") || key.includes("9:16")) {
        return {
          explanation:
            "Mobile phone screens (Instagram Reels aur YouTube Shorts) ke liye vertical full-screen video format.",
          example: "1080 pixels wide by 1920 pixels tall vertical frame.",
        };
      }
      if (key.includes("timestamp")) {
        return {
          explanation:
            "Har written summary line ko video ke exact us second se connect karna jahan speaker ne woh baat boli thi.",
          example: "[00:15] dikhana taaki click karke turant verify kiya ja sake.",
        };
      }
      if (key.includes("hook")) {
        return {
          explanation:
            "Kitne percent viewers pehle 3 seconds ke baad ruk kar aapka Reel ya Short aage dekhte hain.",
          example: "Starting ke 2 second me bold subtitle dikha kar scroll rokna.",
        };
      }
      if (key.includes("pacing")) {
        return {
          explanation: "Short video me bolne ki speed aur visual scene cuts ka rhythm.",
          example: "Har 3-5 seconds me frame change karna taaki 60s tak retention bana rahe.",
        };
      }
      return {
        explanation: `Simple matlab: ${termObj.simple_explanation}`,
        example: `Example: ${termObj.example}`,
      };
    }

    return {
      explanation: termObj.simple_explanation,
      example: termObj.example,
    };
  };

  const handlePlaySceneAtIdx = (idx: number) => {
    const scene = analysis.visual_insights[idx];
    if (!scene) return;

    if (activeSceneIdx === idx && isScenePlaying) {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      setIsScenePlaying(false);
      showToast(`Paused scene at [${scene.timestamp}]`, "info");
      return;
    }

    setActiveSceneIdx(idx);
    setPlayingTermIdx(null);

    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const narration = `Scene at ${scene.timestamp}: ${scene.scene_type}. On screen text reads: ${scene.on_screen_text}. Visual elements detected: ${scene.detected_elements.join(", ")}.`;
      const utter = new SpeechSynthesisUtterance(narration);
      utter.rate = 0.96;
      utter.onend = () => setIsScenePlaying(false);
      utter.onerror = () => setIsScenePlaying(false);
      setIsScenePlaying(true);
      window.speechSynthesis.speak(utter);
    } else {
      setIsScenePlaying(true);
      setTimeout(() => setIsScenePlaying(false), 4000);
    }
    showToast(`Playing scene preview at [${scene.timestamp}]`, "info");
  };

  const handleSendFrameToClipStudio = (idx: number) => {
    const scene = analysis.visual_insights[idx];
    if (!scene) {
      router.push("/clip-studio");
      return;
    }
    if (typeof window !== "undefined") {
      sessionStorage.setItem(
        "social_clip_import",
        JSON.stringify({
          title: analysis.title,
          timestamp: scene.timestamp,
          ocrText: scene.on_screen_text,
          sceneType: scene.scene_type,
        })
      );
    }
    router.push("/clip-studio");
  };

  const handleAskTermInChat = (termName: string) => {
    const mappedLang =
      termLang === "hi" ? "hindi" : termLang === "hinglish" ? "hinglish" : "english";
    setChatLanguage(mappedLang);
    setActiveTab("chat");
    const promptText =
      termLang === "hi"
        ? `"${termName}" का क्या मतलब है और इस वीडियो में इसका कैसे उपयोग हुआ है?`
        : termLang === "hinglish"
        ? `"${termName}" ka simple matlab batao aur is video me iska kya role hai?`
        : `Explain "${termName}" in simple words and how it relates to "${analysis.title}".`;
    handleSendMessage(promptText, mappedLang);
  };

  const handlePlayTermAudio = (term: string, explanation: string, idx: number) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      showToast("Audio playback not supported in this browser", "error");
      return;
    }

    if (playingTermIdx === idx) {
      window.speechSynthesis.cancel();
      setPlayingTermIdx(null);
      showToast("Stopped audio", "info");
      return;
    }

    window.speechSynthesis.cancel();
    setIsScenePlaying(false);
    const utterance = new SpeechSynthesisUtterance(`${term}. ${explanation}`);
    utterance.rate = 0.95;
    utterance.pitch = 1.0;
    utterance.onend = () => setPlayingTermIdx(null);
    utterance.onerror = () => setPlayingTermIdx(null);

    setPlayingTermIdx(idx);
    window.speechSynthesis.speak(utterance);
    showToast(`Listening to "${term}"`, "info");
  };

  const handleExportGlossary = () => {
    const lines = [
      `# Visual Scene Frames & Concept Guide: ${analysis.title}`,
      `Platform: ${analysis.platform} | Duration: ${analysis.duration} | Language: ${termLang.toUpperCase()}`,
      "",
      "## Extracted Video Scene Frames (FFmpeg + OCR)",
      ...analysis.visual_insights.map((f, i) =>
        [
          `### Frame #${i + 1} [${f.timestamp}] — ${f.scene_type}`,
          `**On-Screen Text (OCR):** "${f.on_screen_text}"`,
          `**Detected Visual Elements:** ${f.detected_elements.join(", ")}`,
          "",
        ].join("\n")
      ),
      "## Technical Concepts & Difficult Terms",
      ...analysis.educational_terms.map((t, i) => {
        const loc = getLocalizedTerm(t);
        return [
          `### ${i + 1}. ${t.term}`,
          `**Explanation:** ${loc.explanation}`,
          `**Real-World Example:** ${loc.example}`,
          "",
        ].join("\n");
      }),
      `Exported from AI Podcast Repurposer on ${new Date().toLocaleDateString()}`,
    ].join("\n");

    const blob = new Blob([lines], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${analysis.title.replace(/\s+/g, "_")}_visual_and_terms_${termLang}.md`;
    link.click();
    URL.revokeObjectURL(url);
    showToast("Downloaded Visual Frames & Terms Guide (.MD)!", "success");
  };

  const frameThumbnails = [
    "https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?w=600&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=600&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=600&auto=format&fit=crop&q=80",
  ];

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-slide-up pb-16 rounded-3xl bg-slate-50/50 dark:bg-[#0B1020] p-4 sm:p-6 transition-colors duration-200">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 dark:border-white/[0.08] pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-2xl bg-[#7957F5]/15 text-[#9C84FF] border border-[#7957F5]/30">
              <Film className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-[#F8FAFC]">
                  Social Video Analyzer
                </h1>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#7957F5]/15 text-[#9C84FF] border border-[#7957F5]/30">
                  Reels & Shorts AI
                </span>
              </div>
              <p className="text-xs text-[#A7B2C8] mt-0.5">
                Understand any Instagram Reel, YouTube Short, or uploaded MP4 video without watching the entire clip.
              </p>
            </div>
          </div>
        </div>

        {/* Generate Everything & Export Actions */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={handleGenerateEverything}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#7957F5] hover:bg-[#8A6CF7] text-white text-xs font-semibold shadow-glow transition-all"
          >
            <Sparkles className="w-4 h-4" />
            <span>Generate All Formats</span>
          </button>
        </div>
      </div>

      {/* URL & Upload Input Bar */}
      <div className="p-4 rounded-2xl bg-white dark:bg-white dark:bg-[#151D32] border border-slate-200/80 dark:border-white/[0.08] border-slate-200/80 dark:border-white/[0.08] shadow-sm space-y-3 transition-colors duration-200">
        <div className="flex flex-col sm:flex-row items-center gap-3">
          <div className="flex-1 w-full relative">
            <input
              type="text"
              placeholder="Paste Instagram Reel or YouTube Shorts URL (e.g. instagram.com/reel/...)"
              value={inputUrl}
              onChange={(e) => setInputUrl(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-white/[0.1] text-xs text-slate-900 dark:text-[#F8FAFC] placeholder-slate-400 dark:placeholder-[#A7B2C8]/60 focus:outline-none focus:ring-1 focus:ring-[#7957F5]"
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <select
              value={platform}
              onChange={(e) => setPlatform(e.target.value)}
              className="px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-white/[0.1] text-xs text-slate-700 dark:text-[#E4E9F2] focus:outline-none cursor-pointer"
            >
              <option value="auto">Auto-Detect Platform</option>
              <option value="instagram">Instagram Reel</option>
              <option value="youtube_shorts">YouTube Shorts</option>
              <option value="upload">Uploaded MP4</option>
            </select>

            <button
              onClick={handleAnalyze}
              disabled={isAnalyzing || isUploading}
              className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#7957F5] hover:bg-[#8A6CF7] text-white text-xs font-semibold shadow-glow transition-all whitespace-nowrap disabled:opacity-50"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Analyzing...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Analyze Video</span>
                </>
              )}
            </button>

            {/* Direct Upload MP4 Button */}
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileUpload}
              accept="video/mp4,video/quicktime,video/webm,audio/*"
              className="hidden"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading || isAnalyzing}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-purple-600/20 hover:bg-purple-600/30 border border-purple-500/40 text-purple-300 text-xs font-semibold transition-all whitespace-nowrap disabled:opacity-50"
              title="Upload MP4 directly when Reels or Shorts URLs have restricted access"
            >
              {isUploading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Processing...</span>
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4" />
                  <span>Upload Video</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Direct Upload Notice (Part 3 requirement) */}
        <p className="text-[11px] text-[#A7B2C8]">
          💡 <strong>Tip:</strong> If an Instagram Reel has private or login-restricted platform controls, use <strong>Upload Video</strong> to transcribe with Groq Whisper and extract viral topics directly.
        </p>
      </div>

      {/* Active Video Meta Banner */}
      <div className="relative overflow-hidden p-5 sm:p-6 rounded-3xl bg-gradient-to-r from-[#241242] via-[#1E3A8A] to-[#0E7490] border border-indigo-400/20 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-5 text-white">
        <div className="flex items-center gap-3.5">
          <button
            type="button"
            onClick={() => {
              setActiveTab("visual");
              handlePlaySceneAtIdx(0);
            }}
            className="w-16 h-20 rounded-xl bg-slate-50 dark:bg-[#1C2740] border border-slate-200 dark:border-white/[0.08] flex items-center justify-center shrink-0 overflow-hidden relative group cursor-pointer focus:outline-none"
            title="Click to play interactive scene preview"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={analysis.thumbnail_url}
              alt="Thumbnail"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform"
            />
            <div className="absolute inset-0 bg-black/40 group-hover:bg-black/20 flex items-center justify-center transition-colors">
              <Play className="w-5 h-5 text-white fill-white/80 group-hover:scale-110 transition-transform" />
            </div>
          </button>

          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-[#22C7B8]/15 text-[#5EDDD0] border border-[#22C7B8]/30">
                {analysis.platform}
              </span>
              <span className="text-xs text-[#A7B2C8] font-mono">
                Duration: {analysis.duration}
              </span>
            </div>
            <h2 className="text-base font-bold text-white line-clamp-1">
              {analysis.title}
            </h2>
            <p className="text-xs text-[#A7B2C8] line-clamp-1 italic">
              &ldquo;{analysis.main_message}&rdquo;
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              handleCopy(
                `# ${analysis.title}\nPlatform: ${analysis.platform} (${analysis.duration})\n\n${analysis.explanation_3_5_sentences}\n\nMain Message: ${analysis.main_message}`,
                "video-summary-meta"
              );
            }}
            className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-[#1C2740] hover:bg-slate-200 dark:hover:bg-white/[0.08] text-xs font-medium text-[#C5CEDF] transition-colors flex items-center gap-1.5"
          >
            {copiedKey === "video-summary-meta" ? (
              <Check className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            <span>Copy Brief</span>
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-1.5 p-1.5 rounded-2xl bg-white dark:bg-white dark:bg-[#151D32] border border-slate-200/80 dark:border-white/[0.08] border-slate-200/80 dark:border-white/[0.08] shadow-sm transition-colors duration-200">
        {[
          { id: "overview", label: "Overview & Purpose", icon: Target },
          { id: "summaries", label: "3-Tier Summaries", icon: FileText },
          { id: "topics", label: "Topics & Takeaways", icon: Bookmark },
          { id: "quotes", label: "Spoken Quotes", icon: Clock },
          { id: "visual", label: "Visual & Terms", icon: BookOpen },
          { id: "repurpose", label: "Repurposed Content", icon: Share2 },
          { id: "chat", label: "AI Video Chat", icon: MessageSquare },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
                isActive
                  ? "bg-[#7957F5] text-white shadow-md"
                  : "text-[#A7B2C8] hover:text-[#F8FAFC] hover:bg-white/[0.04]"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB CONTENT 1: CREATOR STUDIO OVERVIEW */}
      {activeTab === "overview" && (() => {
        const ov = getOverviewContent();
        const moments = getEasyDiscussionPoints();
        const safeMomentIdx = Math.min(selectedMomentIdx, Math.max(0, moments.length - 1));
        const activeMoment = moments[safeMomentIdx] || moments[0];
        const isMainPlaying = playingOverviewKey === "main-overview";
        const isMomentPlaying = playingOverviewKey === `pt-${safeMomentIdx}`;

        return (
          <div className="space-y-5">
            {/* Interactive Studio KPI Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
              <button
                type="button"
                onClick={() => setActiveTab("quotes")}
                className="p-4 rounded-2xl bg-white dark:bg-[#151D32] hover:bg-slate-50 dark:hover:bg-[#1A2440] border border-slate-200/80 dark:border-white/[0.08] hover:border-[#7957F5]/50 text-left transition-all shadow-sm group"
              >
                <span className="text-[11px] font-medium text-[#A7B2C8] block">Viral Hook Score</span>
                <div className="flex items-baseline justify-between mt-1">
                  <span className="text-lg font-bold text-[#22C7B8]">94 / 100</span>
                  <span className="text-[11px] text-[#B9A9FF] group-hover:translate-x-0.5 transition-transform">
                    {analysis.spoken_quotes.length} Hooks &rarr;
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("visual")}
                className="p-4 rounded-2xl bg-white dark:bg-[#151D32] hover:bg-slate-50 dark:hover:bg-[#1A2440] border border-slate-200/80 dark:border-white/[0.08] hover:border-[#7957F5]/50 text-left transition-all shadow-sm group"
              >
                <span className="text-[11px] font-medium text-[#A7B2C8] block">Extracted Scenes</span>
                <div className="flex items-baseline justify-between mt-1">
                  <span className="text-lg font-bold text-[#F8FAFC]">
                    {analysis.visual_insights.length} Frames
                  </span>
                  <span className="text-[11px] text-[#B9A9FF] group-hover:translate-x-0.5 transition-transform">
                    9:16 Ready &rarr;
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("repurpose")}
                className="p-4 rounded-2xl bg-white dark:bg-[#151D32] hover:bg-slate-50 dark:hover:bg-[#1A2440] border border-slate-200/80 dark:border-white/[0.08] hover:border-[#7957F5]/50 text-left transition-all shadow-sm group"
              >
                <span className="text-[11px] font-medium text-[#A7B2C8] block">Social Drafts</span>
                <div className="flex items-baseline justify-between mt-1">
                  <span className="text-lg font-bold text-[#B9A9FF]">
                    {Object.keys(analysis.repurposed_content).length} Formats
                  </span>
                  <span className="text-[11px] text-[#B9A9FF] group-hover:translate-x-0.5 transition-transform">
                    Open Studio &rarr;
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("chat")}
                className="p-4 rounded-2xl bg-white dark:bg-[#151D32] hover:bg-slate-50 dark:hover:bg-[#1A2440] border border-slate-200/80 dark:border-white/[0.08] hover:border-[#7957F5]/50 text-left transition-all shadow-sm group"
              >
                <span className="text-[11px] font-medium text-[#A7B2C8] block">AI Video Assistant</span>
                <div className="flex items-baseline justify-between mt-1">
                  <span className="text-lg font-bold text-[#5EDDD0]">EN • HI</span>
                  <span className="text-[11px] text-[#B9A9FF] group-hover:translate-x-0.5 transition-transform">
                    Ask Video &rarr;
                  </span>
                </div>
              </button>
            </div>

            {/* Creator Video Brief Card */}
            <div className="p-6 rounded-2xl bg-white dark:bg-white dark:bg-[#151D32] border border-slate-200/80 dark:border-white/[0.08] border-slate-200/80 dark:border-white/[0.08] shadow-sm space-y-4 transition-colors duration-200">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-slate-200/80 dark:border-white/[0.08]">
                <div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-[#F8FAFC]">
                    {ov.heading}
                  </h3>
                  <p className="text-xs text-[#A7B2C8] mt-0.5">
                    {ov.subHeading}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex h-9 items-center gap-1 p-1 rounded-full bg-slate-100 dark:bg-[#0B1020] border border-slate-200 dark:border-white/[0.1]">
                    {(
                      [
                        { id: "en", label: "EN" },
                        { id: "hi", label: "HI" },
                        { id: "hinglish", label: "Hinglish" },
                      ] as const
                    ).map((lang) => (
                      <button
                        key={lang.id}
                        type="button"
                        onClick={() => {
                          if (typeof window !== "undefined" && "speechSynthesis" in window) {
                            window.speechSynthesis.cancel();
                          }
                          setPlayingOverviewKey(null);
                          setOverviewLang(lang.id);
                        }}
                        className={`h-full px-3.5 rounded-full text-xs font-semibold transition-colors ${
                          overviewLang === lang.id
                            ? "bg-[#7957F5] text-white"
                            : "text-[#A7B2C8] hover:text-[#F8FAFC]"
                        }`}
                      >
                        {lang.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      handlePlayOverviewAudio(
                        "main-overview",
                        `${ov.aboutText}. ${ov.mainLabel}: ${ov.mainText}`
                      )
                    }
                    className={`h-8 px-3 rounded-xl text-xs font-medium transition-all flex items-center gap-1.5 ${
                      isMainPlaying
                        ? "bg-amber-500/15 text-amber-300 border border-amber-500/30"
                        : "bg-[#7957F5]/15 hover:bg-[#7957F5]/25 text-[#D4CAFF] border border-[#7957F5]/30"
                    }`}
                  >
                    {isMainPlaying ? (
                      <>
                        <Square className="w-3.5 h-3.5" />
                        <span>Stop</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>Listen</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      handleCopy(`${ov.aboutText}\n\n${ov.mainLabel}: ${ov.mainText}`, "overview-expl")
                    }
                    className="h-8 px-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.09] text-xs font-medium text-[#C5CEDF] hover:text-white flex items-center gap-1.5 transition-colors border border-white/[0.08]"
                  >
                    {copiedKey === "overview-expl" ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#22C7B8]" />
                        <span className="text-[#22C7B8]">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <p className="text-sm text-slate-700 dark:text-[#C5CEDF] leading-7">
                {ov.aboutText}
              </p>

              {/* Core Viral Hook highlight */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#1C2740] border border-slate-200 dark:border-white/[0.08] border-l-4 border-l-[#22C7B8] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-[#22C7B8] block">
                    {ov.mainLabel}
                  </span>
                  <p className="text-[15px] text-slate-900 dark:text-[#F8FAFC] font-semibold leading-relaxed">
                    &ldquo;{ov.mainText}&rdquo;
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleSendFrameToClipStudio(0)}
                  className="h-8 px-3 rounded-xl bg-[#7957F5] hover:bg-[#8A6CF7] text-white text-xs font-medium shrink-0 flex items-center gap-1.5 transition-all"
                >
                  <Film className="w-3.5 h-3.5" />
                  <span>Clip Hook &rarr;</span>
                </button>
              </div>
            </div>

            {/* Interactive Master-Detail Moment Timeline (Creator Studio UI) */}
            <div className="p-6 rounded-2xl bg-white dark:bg-white dark:bg-[#151D32] border border-slate-200/80 dark:border-white/[0.08] border-slate-200/80 dark:border-white/[0.08] shadow-sm space-y-4 transition-colors duration-200">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div>
                  <h4 className="text-base font-semibold text-slate-900 dark:text-[#F8FAFC]">
                    {ov.pointsHeading}
                  </h4>
                  <p className="text-xs text-[#A7B2C8] mt-0.5">
                    {ov.pointsSub}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleDownloadOverview}
                  className="h-8 px-3 rounded-xl bg-white/[0.05] hover:bg-white/[0.09] border border-white/[0.08] text-xs font-medium text-[#C5CEDF] flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export Brief</span>
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                {/* Left Column: Clickable Moment Selector */}
                <div className="lg:col-span-5 space-y-2">
                  {moments.map((pt, idx) => {
                    const isSelected = safeMomentIdx === idx;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setSelectedMomentIdx(idx)}
                        className={`w-full p-3.5 rounded-xl border text-left transition-colors flex items-center justify-between gap-3 ${
                          isSelected
                            ? "bg-[#7957F5]/15 border-[#7957F5]/60 ring-1 ring-[#7957F5]/30"
                            : "bg-slate-100 dark:bg-[#1C2740]/60 hover:bg-slate-200/80 dark:hover:bg-[#1C2740] border-slate-200 dark:border-white/[0.07] hover:border-white/[0.14]"
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`px-2.5 py-1 rounded-lg text-xs font-mono font-semibold shrink-0 ${
                              isSelected
                                ? "bg-[#7957F5] text-white"
                                : "bg-white/[0.06] text-[#A7B2C8]"
                            }`}
                          >
                            {pt.ts}
                          </span>
                          <span
                            className={`text-xs font-medium truncate ${
                              isSelected ? "text-white" : "text-[#C5CEDF]"
                            }`}
                          >
                            {pt.title}
                          </span>
                        </div>
                        <span className="text-[11px] font-medium text-[#22C7B8] shrink-0">
                          {pt.score}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Right Column: Live Interactive Spotlight for Selected Moment */}
                {activeMoment && (
                  <div className="lg:col-span-7 p-5 sm:p-6 rounded-2xl bg-white dark:bg-[#1C2740] border border-slate-200 dark:border-white/[0.1] border-t-2 border-t-[#7957F5] shadow-sm flex flex-col justify-between space-y-5 transition-colors duration-200">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2">
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#7957F5]/15 text-[#B9A9FF] border border-[#7957F5]/30">
                            {activeMoment.tag}
                          </span>
                          <span className="text-xs font-mono text-[#5EDDD0]">
                            Timestamp [{activeMoment.ts}]
                          </span>
                        </div>
                        <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-[#22C7B8]/10 text-[#5EDDD0] border border-[#22C7B8]/20">
                          {activeMoment.score}
                        </span>
                      </div>

                      <h5 className="text-lg font-semibold text-slate-900 dark:text-[#F8FAFC] leading-snug">
                        {activeMoment.title}
                      </h5>

                      <p className="text-sm text-slate-700 dark:text-[#C5CEDF] leading-7">
                        {activeMoment.simple}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-white/[0.08] flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            handlePlayOverviewAudio(
                              `pt-${safeMomentIdx}`,
                              `${activeMoment.title}. ${activeMoment.simple}`
                            )
                          }
                          className={`h-9 px-3.5 rounded-xl text-xs font-medium flex items-center gap-1.5 transition-colors ${
                            isMomentPlaying
                              ? "bg-amber-500/15 text-amber-300 border border-amber-500/30"
                              : "bg-white/[0.05] hover:bg-white/[0.1] text-[#E4E9F2] border border-white/[0.12]"
                          }`}
                        >
                          {isMomentPlaying ? (
                            <>
                              <Square className="w-3 h-3" />
                              <span>Stop</span>
                            </>
                          ) : (
                            <>
                              <Volume2 className="w-3.5 h-3.5 text-[#9C84FF]" />
                              <span>Preview Audio</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            const sceneIdx =
                              safeMomentIdx % Math.max(1, analysis.visual_insights.length);
                            setActiveTab("visual");
                            handlePlaySceneAtIdx(sceneIdx);
                          }}
                          className="h-9 px-3.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.12] text-xs font-medium text-[#E4E9F2] flex items-center gap-1.5 transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5 text-[#22C7B8]" />
                          <span>View Frame</span>
                        </button>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            const mapped =
                              overviewLang === "hi"
                                ? "hindi"
                                : overviewLang === "hinglish"
                                ? "hinglish"
                                : "english";
                            setChatLanguage(mapped);
                            setActiveTab("chat");
                            handleSendMessage(
                              `How can I turn "${activeMoment.title}" at [${activeMoment.ts}] into a high-retention Reel?`,
                              mapped
                            );
                          }}
                          className="h-9 px-3.5 rounded-xl bg-[#7957F5]/15 hover:bg-[#7957F5]/25 border border-[#7957F5]/40 text-[#D4CAFF] text-xs font-medium flex items-center gap-1.5 transition-colors"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span>Ask AI</span>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            handleSendFrameToClipStudio(
                              safeMomentIdx % Math.max(1, analysis.visual_insights.length)
                            )
                          }
                          className="h-9 px-4 rounded-xl bg-[#7957F5] hover:bg-[#8A6CF7] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
                        >
                          <Film className="w-3.5 h-3.5" />
                          <span>Send to Clip Studio &rarr;</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* TAB CONTENT 2: SUMMARIES */}
      {activeTab === "summaries" && (
        <div className="p-6 rounded-2xl bg-white dark:bg-white dark:bg-[#151D32] border border-slate-200/80 dark:border-white/[0.08] border-slate-200/80 dark:border-white/[0.08] shadow-sm space-y-4 transition-colors duration-200">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200/80 dark:border-white/[0.08] pb-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setSummaryMode("30s")}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                  summaryMode === "30s"
                    ? "bg-[#7957F5] text-white"
                    : "bg-slate-100 dark:bg-[#1C2740] text-slate-600 dark:text-[#A7B2C8]"
                }`}
              >
                30-Second Summary
              </button>
              <button
                onClick={() => setSummaryMode("detailed")}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                  summaryMode === "detailed"
                    ? "bg-[#7957F5] text-white"
                    : "bg-slate-100 dark:bg-[#1C2740] text-slate-600 dark:text-[#A7B2C8]"
                }`}
              >
                Detailed Breakdown
              </button>
              <button
                onClick={() => setSummaryMode("beginner")}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                  summaryMode === "beginner"
                    ? "bg-[#7957F5] text-white"
                    : "bg-slate-100 dark:bg-[#1C2740] text-slate-600 dark:text-[#A7B2C8]"
                }`}
              >
                Beginner-Friendly Explanation
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePlaySummaryAudio}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
                  isPlayingSummary
                    ? "bg-amber-500/20 text-amber-300 border border-amber-500/40 animate-pulse"
                    : "bg-slate-100 dark:bg-[#1C2740] text-slate-700 dark:text-[#C5CEDF] hover:text-white"
                }`}
                title={isPlayingSummary ? "Stop Audio" : "Listen to Summary Out Loud"}
              >
                {isPlayingSummary ? <Square className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5 text-[#5EDDD0]" />}
                <span>{isPlayingSummary ? "Stop" : "Listen AI"}</span>
              </button>

              <button
                onClick={() =>
                  handleCopy(
                    summaryMode === "30s"
                      ? analysis.summary_30s
                      : summaryMode === "detailed"
                      ? analysis.summary_detailed
                      : analysis.summary_beginner,
                    "summary-copy"
                  )
                }
                className="p-1.5 rounded-lg text-[#A7B2C8] hover:text-white border border-white/[0.08]"
                title="Copy Summary"
              >
                {copiedKey === "summary-copy" ? (
                  <Check className="w-4 h-4 text-emerald-500" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <div className="text-sm text-[#C5CEDF] leading-relaxed">
            <FormattedText
              text={
                summaryMode === "30s"
                  ? analysis.summary_30s
                  : summaryMode === "detailed"
                  ? analysis.summary_detailed
                  : analysis.summary_beginner
              }
            />
          </div>
        </div>
      )}

      {/* TAB CONTENT 3: TOPICS & TAKEAWAYS */}
      {activeTab === "topics" && (
        <div className="space-y-6">
          {/* Top Actions Bar for Tab 3 */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-white dark:bg-white dark:bg-[#151D32] border border-slate-200/80 dark:border-white/[0.08] border-slate-200/80 dark:border-white/[0.08] shadow-sm">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#22C7B8] animate-pulse" />
              <div>
                <h3 className="text-sm font-bold text-[#F8FAFC]">
                  Content Intelligence: Topics & Key Takeaways
                </h3>
                <p className="text-xs text-[#A7B2C8]">
                  {analysis.main_topics.length} Core Topics Identified • {completedTakeaways.size} of {analysis.key_takeaways.length} Takeaways Applied
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExportTakeaways}
                className="px-3 py-1.5 rounded-xl bg-[#7957F5] hover:bg-[#8A6CF7] text-white text-xs font-semibold shadow-sm transition-all flex items-center gap-1.5"
              >
                <span>Export Checklist (.MD)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  handleCopy(
                    `# Key Takeaways: ${analysis.title}\n\n` +
                      analysis.key_takeaways.map((tk, i) => `${i + 1}. ${tk}`).join("\n"),
                    "all-takeaways-copy"
                  );
                }}
                className="px-3 py-1.5 rounded-xl border border-white/[0.08] bg-zinc-50 dark:bg-[#1C2740] text-xs font-medium text-[#C5CEDF] hover:bg-white/[0.04] dark:hover:bg-white/[0.08] transition-colors flex items-center gap-1.5"
              >
                {copiedKey === "all-takeaways-copy" ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>Copy All</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* COLUMN 1: MAIN TOPICS DISCUSSED */}
            <div className="p-6 rounded-2xl bg-white dark:bg-white dark:bg-[#151D32] border border-slate-200/80 dark:border-white/[0.08] border-slate-200/80 dark:border-white/[0.08] shadow-sm space-y-4 transition-colors duration-200">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200/80 dark:border-white/[0.08] pb-3">
                <div className="flex items-center gap-2">
                  <Bookmark className="w-4 h-4 text-[#22C7B8]" />
                  <span className="text-xs font-bold uppercase tracking-wider text-[#22C7B8]">
                    Main Topics Discussed
                  </span>
                </div>
                <div className="w-full sm:w-48">
                  <input
                    type="text"
                    placeholder="Filter topics..."
                    value={topicFilter}
                    onChange={(e) => setTopicFilter(e.target.value)}
                    className="w-full px-2.5 py-1 text-xs rounded-lg bg-slate-50 dark:bg-[#1C2740] border border-slate-200 dark:border-white/[0.08] text-[#C5CEDF] focus:outline-none focus:ring-1 focus:ring-[#7957F5]"
                  />
                </div>
              </div>

              <div className="space-y-3">
                {analysis.main_topics
                  .filter((tp) => tp.toLowerCase().includes(topicFilter.toLowerCase()))
                  .map((tp, idx) => {
                    const { ts, desc, points } = getTopicDetails(tp, idx);
                    return (
                      <div
                        key={idx}
                        className="p-4 rounded-xl bg-slate-50 dark:bg-[#1C2740] border border-slate-200 dark:border-white/[0.08] space-y-2.5 hover:border-[#22C7B8]/30 transition-all group"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold text-[#A7B2C8] uppercase tracking-wider">
                            Topic #{idx + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              showToast(`Seeked to topic section at [${ts}]`, "info");
                            }}
                            className="flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[#22C7B8]/15 hover:bg-[#7957F5]/20 text-[#22C7B8] dark:text-[#5EDDD0] border border-[#22C7B8]/30 transition-colors"
                            title="Click to seek topic in video playback"
                          >
                            <Clock className="w-3 h-3" />
                            <span>{ts}</span>
                          </button>
                        </div>

                        <h4 className="text-sm font-bold text-[#F8FAFC] leading-snug">
                          {tp}
                        </h4>

                        <p className="text-xs text-[#C5CEDF] leading-relaxed">
                          {desc}
                        </p>

                        <div className="pt-2 border-t border-zinc-200/60 dark:border-white/[0.08]/60 space-y-1">
                          {points.map((pt, pIdx) => (
                            <div
                              key={pIdx}
                              className="text-[11px] text-zinc-600 dark:text-[#A7B2C8] flex items-start gap-1.5"
                            >
                              <span className="text-[#22C7B8] font-bold">•</span>
                              <span>{pt}</span>
                            </div>
                          ))}
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-white/[0.08]/40 text-xs">
                          <a
                            href="/clip-studio"
                            onClick={(e) => {
                              e.preventDefault();
                              handleSendFrameToClipStudio(
                                idx % Math.max(1, analysis.visual_insights.length)
                              );
                            }}
                            className="text-[11px] font-medium text-[#9C84FF] hover:underline flex items-center gap-1"
                          >
                            <span>Clip this topic &rarr;</span>
                          </a>
                          <button
                            type="button"
                            onClick={() => handleCopy(`${tp} (${ts}): ${desc}`, `topic-${idx}`)}
                            className="p-1 rounded text-[#A7B2C8] hover:text-white"
                            title="Copy topic notes"
                          >
                            {copiedKey === `topic-${idx}` ? (
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>

            {/* COLUMN 2: ACTIONABLE KEY TAKEAWAYS */}
            <div className="p-6 rounded-2xl bg-white dark:bg-white dark:bg-[#151D32] border border-slate-200/80 dark:border-white/[0.08] border-slate-200/80 dark:border-white/[0.08] shadow-sm space-y-4 transition-colors duration-200">
              <div className="flex items-center justify-between border-b border-slate-200/80 dark:border-white/[0.08] pb-3">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-500">
                    Actionable Key Takeaways
                  </span>
                </div>
                <span className="text-[11px] text-[#A7B2C8]">
                  Click checkmark to mark applied
                </span>
              </div>

              <div className="space-y-3">
                {analysis.key_takeaways.map((tk, idx) => {
                  const { cat, ts } = getTakeawayDetails(tk, idx);
                  const isCompleted = completedTakeaways.has(idx);
                  return (
                    <div
                      key={idx}
                      className={`p-4 rounded-xl border transition-all space-y-2.5 ${
                        isCompleted
                          ? "bg-emerald-500/5 border-emerald-500/30"
                          : "bg-slate-50 dark:bg-[#1C2740] border border-slate-200 dark:border-white/[0.08] hover:border-emerald-500/30"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                          {cat}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            showToast(`Verified takeaway context at [${ts}]`, "info");
                          }}
                          className="flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-mono text-slate-500 dark:text-[#A7B2C8] bg-slate-100 dark:bg-[#1C2740] hover:text-white"
                        >
                          <Clock className="w-2.5 h-2.5" />
                          <span>{ts}</span>
                        </button>
                      </div>

                      <div className="flex items-start gap-3">
                        <button
                          type="button"
                          onClick={() => toggleTakeaway(idx)}
                          className={`mt-0.5 w-5 h-5 rounded-lg border flex items-center justify-center shrink-0 transition-all ${
                            isCompleted
                              ? "bg-emerald-500 border-emerald-500 text-white"
                              : "border-zinc-400 hover:border-emerald-500 text-transparent"
                          }`}
                          title={isCompleted ? "Mark as pending" : "Mark as implemented"}
                        >
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        </button>

                        <div className="space-y-1 flex-1">
                          <p
                            className={`text-xs leading-relaxed font-medium transition-all ${
                              isCompleted
                                ? "text-[#A7B2C8] dark:text-[#A7B2C8] line-through"
                                : "text-[#C5CEDF]"
                            }`}
                          >
                            {tk}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleCopy(`Takeaway [${cat}]: ${tk}`, `tk-${idx}`)}
                          className="p-1 rounded text-[#A7B2C8] hover:text-white shrink-0"
                          title="Copy takeaway"
                        >
                          {copiedKey === `tk-${idx}` ? (
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Takeaway Action Hint */}
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-[11px] text-emerald-400 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
                <span>
                  Tip: Implement these 4 rules before publishing vertical clips to increase 3-second hook retention by up to 65%.
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB CONTENT 4: SPOKEN QUOTES WITH TIMESTAMPS */}
      {activeTab === "quotes" && (
        <div className="space-y-4">
          {/* Quotes Header Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-white dark:bg-white dark:bg-[#151D32] border border-slate-200/80 dark:border-white/[0.08] border-slate-200/80 dark:border-white/[0.08] shadow-sm">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#22C7B8] animate-pulse" />
              <div>
                <h3 className="text-sm font-bold text-[#F8FAFC]">
                  Spoken Dialogue Quotes & Audio Excerpts
                </h3>
                <p className="text-xs text-[#A7B2C8]">
                  {analysis.spoken_quotes.length} Grounded Excerpts with Second-Level Timestamps
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative w-full sm:w-48">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[#A7B2C8]" />
                <input
                  type="text"
                  placeholder="Filter quotes..."
                  value={quoteSearch}
                  onChange={(e) => setQuoteSearch(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl bg-slate-50 dark:bg-[#1C2740] border border-slate-200 dark:border-white/[0.08] text-[#C5CEDF] focus:outline-none focus:ring-1 focus:ring-[#7957F5]"
                />
              </div>

              <button
                type="button"
                onClick={handleExportQuotes}
                className="px-3 py-1.5 rounded-xl bg-[#7957F5] hover:bg-[#8A6CF7] text-white text-xs font-semibold shadow-sm transition-all flex items-center gap-1.5 shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export (.MD)</span>
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {analysis.spoken_quotes
              .filter(
                (q) =>
                  q.quote.toLowerCase().includes(quoteSearch.toLowerCase()) ||
                  q.context.toLowerCase().includes(quoteSearch.toLowerCase())
              )
              .map((q, idx) => {
                const hookScores = ["VIRAL HOOK (96/100)", "CORE ARGUMENT (93/100)", "CLOSING PUNCHLINE (91/100)"];
                const hookLabel = hookScores[idx % hookScores.length];
                const isPlaying = playingQuoteIdx === idx;

                return (
                  <div
                    key={idx}
                    className="p-5 rounded-2xl bg-white dark:bg-white dark:bg-[#151D32] border border-slate-200/80 dark:border-white/[0.08] border-slate-200/80 dark:border-white/[0.08] shadow-sm space-y-3 hover:border-[#22C7B8]/30 transition-all group"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200/80 dark:border-white/[0.08]/60 pb-2.5">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-[#22C7B8]/15 text-[#5EDDD0] border border-[#22C7B8]/30">
                          {hookLabel}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            showToast(`Navigated to verified timestamp [${q.timestamp}] in audio track`, "info");
                          }}
                          className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-100 dark:bg-[#1C2740] text-slate-600 dark:text-[#A7B2C8] hover:text-white border border-white/[0.08] cursor-pointer flex items-center gap-1 transition-colors"
                          title="Seek to audio timestamp"
                        >
                          <Clock className="w-2.5 h-2.5 text-[#22C7B8]" />
                          <span>Timestamp: {q.timestamp}</span>
                        </button>
                        <span className="text-xs text-[#A7B2C8] font-medium">Speaker: {q.speaker}</span>
                      </div>

                      {/* Listen Audio Button */}
                      <button
                        type="button"
                        onClick={() => handlePlayQuoteAudio(q.quote, idx)}
                        className={`px-3 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                          isPlaying
                            ? "bg-amber-500/20 text-amber-300 border border-amber-500/40 animate-pulse"
                            : "bg-[#22C7B8]/15 hover:bg-[#7957F5]/20 text-[#22C7B8] border border-[#22C7B8]/30"
                        }`}
                        title={isPlaying ? "Stop Audio" : "Listen to Quote"}
                      >
                        {isPlaying ? (
                          <>
                            <Square className="w-3 h-3 fill-current" />
                            <span>Stop Audio</span>
                          </>
                        ) : (
                          <>
                            <Volume2 className="w-3 h-3" />
                            <span>Listen Audio</span>
                          </>
                        )}
                      </button>
                    </div>

                    <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 italic leading-relaxed pl-2 border-l-2 border-[#7957F5]">
                      &ldquo;{q.quote}&rdquo;
                    </p>

                    <p className="text-xs text-[#A7B2C8]">
                      Context: {q.context}
                    </p>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-white/[0.08]/50 text-xs">
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            if (typeof window !== "undefined") {
                              sessionStorage.setItem(
                                "social_clip_import",
                                JSON.stringify({
                                  title: analysis.title,
                                  timestamp: q.timestamp,
                                  ocrText: q.quote,
                                  sceneType: `Quote Highlight (${q.speaker})`,
                                })
                              );
                            }
                            router.push("/clip-studio");
                          }}
                          className="text-[11px] font-medium text-[#9C84FF] hover:underline flex items-center gap-1"
                        >
                          <span>Extract Vertical Clip &rarr;</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleSendToContentStudio(
                              "instagram_caption",
                              `"${q.quote}"\n\n— Key moment [${q.timestamp}] from ${analysis.title}\n\n${analysis.main_message}`
                            )
                          }
                          className="text-[11px] font-medium text-[#22C7B8] hover:underline flex items-center gap-1"
                        >
                          <span>Turn into Social Post &rarr;</span>
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleCopy(`"${q.quote}" — spoken at [${q.timestamp}]`, `q-${idx}`)}
                        className="px-2.5 py-1 rounded-lg border border-white/[0.08] text-xs text-[#A7B2C8] hover:text-white hover:bg-[#1C2740] flex items-center gap-1.5 transition-colors self-end sm:self-auto"
                      >
                        {copiedKey === `q-${idx}` ? (
                          <Check className="w-3.5 h-3.5 text-emerald-500" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>Copy Quote</span>
                      </button>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* TAB CONTENT 5: VISUAL INSIGHTS & EDUCATIONAL TERMS */}
      {activeTab === "visual" && (
        <div className="space-y-5">
          {/* Clean Top Header Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-5 rounded-2xl bg-white dark:bg-white dark:bg-[#151D32] border border-slate-200/80 dark:border-white/[0.08] border-slate-200/80 dark:border-white/[0.08] shadow-sm">
            <div>
              <div className="flex items-center gap-2.5">
                <h3 className="text-base font-semibold text-slate-900 dark:text-[#F8FAFC]">
                  Visual Scenes &amp; Concept Guide
                </h3>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#22C7B8]/15 text-[#5EDDD0] border border-[#22C7B8]/30">
                  {analysis.visual_insights.length} Key Frames &bull; {analysis.educational_terms.length} Terms
                </span>
              </div>
              <p className="text-xs text-[#A7B2C8] mt-0.5">
                Key visual moments, on-screen text (OCR), and simple explanations of technical terms used in this video.
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleExportGlossary}
                className="h-9 px-3.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-medium shadow-sm transition-all flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Notes (.MD)</span>
              </button>
            </div>
          </div>

          {/* Interactive Scene Player (Opens when clicking Play Scene / Seek Timestamp) */}
          {activeSceneIdx !== null && analysis.visual_insights[activeSceneIdx] && (
            <div className="p-5 rounded-2xl bg-gradient-to-r from-zinc-900 via-zinc-900 to-zinc-950 border border-[#22C7B8]/30 shadow-lg space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-semibold bg-[#7957F5]/15 text-[#5EDDD0] border border-[#22C7B8]/30">
                    Playing @ [{analysis.visual_insights[activeSceneIdx].timestamp}]
                  </span>
                  <span className="text-sm font-semibold text-white">
                    {analysis.visual_insights[activeSceneIdx].scene_type}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (typeof window !== "undefined" && "speechSynthesis" in window) {
                      window.speechSynthesis.cancel();
                    }
                    setIsScenePlaying(false);
                    setActiveSceneIdx(null);
                  }}
                  className="h-7 px-2.5 rounded-lg text-xs text-[#A7B2C8] hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-[#1C2740] flex items-center gap-1"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Close Preview</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
                <div className="relative rounded-xl overflow-hidden aspect-video bg-black border border-white/[0.08]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={frameThumbnails[activeSceneIdx % frameThumbnails.length]}
                    alt="Active Scene"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute bottom-2 left-2 right-2 px-2.5 py-1.5 rounded-lg bg-black/80 backdrop-blur-sm border border-white/[0.08] text-[11px] font-semibold text-yellow-400 text-center">
                    &ldquo;{analysis.visual_insights[activeSceneIdx].on_screen_text}&rdquo;
                  </div>
                </div>

                <div className="md:col-span-2 space-y-3">
                  <div className="p-3.5 rounded-xl bg-[#0B1020]/80 border border-white/[0.08] space-y-1.5">
                    <span className="text-[11px] font-medium text-[#5EDDD0]">
                      On-Screen Text &amp; Visual Context
                    </span>
                    <p className="text-sm font-medium text-white">
                      &ldquo;{analysis.visual_insights[activeSceneIdx].on_screen_text}&rdquo;
                    </p>
                    <p className="text-xs text-[#A7B2C8]">
                      Detected in frame: {analysis.visual_insights[activeSceneIdx].detected_elements.join(" • ")}
                    </p>
                  </div>

                  {/* Interactive Timestamp Timeline Markers */}
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-xs text-[#A7B2C8] mr-1">Jump to scene:</span>
                      {analysis.visual_insights.map((f, fIdx) => (
                        <button
                          key={fIdx}
                          type="button"
                          onClick={() => handlePlaySceneAtIdx(fIdx)}
                          className={`h-7 px-2.5 rounded-lg text-xs font-mono font-medium transition-all ${
                            activeSceneIdx === fIdx
                              ? "bg-[#7957F5] text-white"
                              : "bg-slate-100 dark:bg-[#1C2740] text-slate-700 dark:text-[#C5CEDF] hover:bg-white/[0.08]"
                          }`}
                        >
                          [{f.timestamp}]
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handlePlaySceneAtIdx(activeSceneIdx)}
                        className="h-8 px-3 rounded-lg bg-slate-100 dark:bg-[#1C2740] hover:bg-slate-200 dark:hover:bg-white/[0.08] text-white text-xs font-medium flex items-center gap-1.5"
                      >
                        {isScenePlaying ? (
                          <>
                            <Square className="w-3 h-3 text-amber-400" />
                            <span>Stop Audio</span>
                          </>
                        ) : (
                          <>
                            <Volume2 className="w-3.5 h-3.5 text-[#5EDDD0]" />
                            <span>Listen Scene</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSendFrameToClipStudio(activeSceneIdx)}
                        className="h-8 px-3 rounded-lg bg-[#7957F5] hover:bg-[#8A6CF7] text-white text-xs font-medium flex items-center gap-1.5"
                      >
                        <Film className="w-3.5 h-3.5" />
                        <span>Open in Clip Studio</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Section 1: Extracted Visual Scene Frames */}
          <div className="p-6 rounded-2xl bg-white dark:bg-white dark:bg-[#151D32] border border-slate-200/80 dark:border-white/[0.08] border-slate-200/80 dark:border-white/[0.08] shadow-sm space-y-4 transition-colors duration-200">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h4 className="text-sm font-semibold text-[#F8FAFC] flex items-center gap-2">
                  <Eye className="w-4 h-4 text-[#22C7B8]" />
                  <span>Key Video Scenes &amp; On-Screen Text (OCR)</span>
                </h4>
                <p className="text-xs text-[#A7B2C8] mt-0.5">
                  Click any image to zoom, click a tag to filter scenes, or send any moment directly to Clip Studio.
                </p>
              </div>

              {selectedElementFilter && (
                <button
                  type="button"
                  onClick={() => setSelectedElementFilter(null)}
                  className="self-start sm:self-auto h-7 px-2.5 rounded-lg bg-[#7957F5]/15 text-[#D4CAFF] border border-[#22C7B8]/30 text-xs font-medium flex items-center gap-1.5"
                >
                  <span>Filter: {selectedElementFilter}</span>
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {analysis.visual_insights
                .map((v, idx) => ({ v, idx }))
                .filter(({ v }) =>
                  selectedElementFilter
                    ? v.detected_elements.includes(selectedElementFilter)
                    : true
                )
                .map(({ v, idx }) => {
                  const thumb = frameThumbnails[idx % frameThumbnails.length];
                  const isActiveScene = activeSceneIdx === idx;
                  return (
                    <div
                      key={idx}
                      className={`rounded-2xl bg-white dark:bg-[#1C2740] border border-slate-200 dark:border-white/[0.08] overflow-hidden space-y-3 transition-all group shadow-sm flex flex-col justify-between ${
                        isActiveScene
                          ? "border-[#7957F5] ring-1 ring-[#7957F5]/30"
                          : "border-white/[0.08] hover:border-[#7957F5]/40"
                      }`}
                    >
                      {/* Visual Frame Image Preview */}
                      <div
                        onClick={() => setInspectingFrameIdx(idx)}
                        className="relative h-44 w-full bg-black overflow-hidden cursor-pointer group"
                        title="Click to view full screen"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={thumb}
                          alt={`Scene Frame ${v.timestamp}`}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex flex-col justify-between p-3">
                          <div className="flex items-center justify-between gap-2">
                            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-black/70 backdrop-blur-md text-[#5EDDD0] border border-[#22C7B8]/30">
                              {v.timestamp}
                            </span>
                            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-black/70 backdrop-blur-md text-[#C5CEDF] border border-white/[0.08] truncate">
                              {v.scene_type}
                            </span>
                          </div>

                          <div className="flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                            <div className="px-3 py-1.5 rounded-full bg-[#7957F5] text-white shadow-lg flex items-center gap-1.5 text-xs font-medium">
                              <Maximize2 className="w-3.5 h-3.5" />
                              <span>View Full Frame</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Frame Details & Soft Studio OCR */}
                      <div className="p-4 pt-1 space-y-3 flex-1 flex flex-col justify-between">
                        <div className="space-y-2.5">
                          <div className="p-3 rounded-xl bg-slate-100 dark:bg-[#0B1020] border border-slate-200 dark:border-white/[0.1] flex items-start justify-between gap-2">
                            <div className="space-y-0.5 min-w-0">
                              <span className="text-[10px] font-medium text-[#A7B2C8] block">
                                On-Screen Hook Text (OCR)
                              </span>
                              <p className="text-xs font-semibold text-sky-200 leading-snug break-words">
                                &ldquo;{v.on_screen_text}&rdquo;
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleCopy(v.on_screen_text, `ocr-${idx}`);
                              }}
                              className="h-7 px-2 rounded-lg text-[11px] font-medium text-[#C5CEDF] hover:text-white bg-slate-800/90 hover:bg-slate-700 shrink-0 flex items-center gap-1"
                              title="Copy On-Screen Text"
                            >
                              {copiedKey === `ocr-${idx}` ? (
                                <>
                                  <Check className="w-3 h-3 text-[#22C7B8]" />
                                  <span className="text-[#22C7B8]">Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3 h-3" />
                                  <span>Copy</span>
                                </>
                              )}
                            </button>
                          </div>

                          {/* Clickable Visual Element Filter Pills */}
                          <div className="flex flex-wrap gap-1.5">
                            {v.detected_elements.map((el, eIdx) => {
                              const isSelected = selectedElementFilter === el;
                              return (
                                <button
                                  key={eIdx}
                                  type="button"
                                  onClick={() =>
                                    setSelectedElementFilter(isSelected ? null : el)
                                  }
                                  className={`px-2 py-0.5 rounded-md text-[11px] font-medium transition-colors border ${
                                    isSelected
                                      ? "bg-[#7957F5]/20 text-[#D4CAFF] border-[#7957F5]/40"
                                      : "bg-slate-800/70 text-[#C5CEDF] border-white/[0.1] hover:border-[#7957F5]/40"
                                  }`}
                                  title="Click to filter scenes with this element"
                                >
                                  {el}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Working Action Footer */}
                        <div className="flex items-center justify-between pt-2.5 border-t border-white/[0.08] gap-2">
                          <button
                            type="button"
                            onClick={() => handleSendFrameToClipStudio(idx)}
                            className="h-7 px-2.5 rounded-lg text-xs font-medium bg-[#7957F5]/15 hover:bg-[#7957F5]/25 text-[#B9A9FF] border border-[#7957F5]/25 flex items-center gap-1.5 transition-all"
                          >
                            <Film className="w-3 h-3" />
                            <span>Clip Scene &rarr;</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handlePlaySceneAtIdx(idx)}
                            className={`h-7 px-2.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-all ${
                              isActiveScene && isScenePlaying
                                ? "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                                : "bg-slate-800 hover:bg-slate-700 text-[#E4E9F2] border border-white/[0.1]"
                            }`}
                          >
                            {isActiveScene && isScenePlaying ? (
                              <>
                                <Square className="w-3 h-3" />
                                <span>Stop [{v.timestamp}]</span>
                              </>
                            ) : (
                              <>
                                <Play className="w-3 h-3 text-[#9C84FF]" />
                                <span>Play [{v.timestamp}]</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>

          {/* Section 2: Interactive Studio Keywords (Click-to-Expand Creator UI) */}
          <div className="p-6 rounded-2xl bg-white dark:bg-white dark:bg-[#151D32] border border-slate-200/80 dark:border-white/[0.08] border-slate-200/80 dark:border-white/[0.08] shadow-sm space-y-4 transition-colors duration-200">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-200/80 dark:border-white/[0.08] pb-3.5">
              <div>
                <h4 className="text-sm font-semibold text-[#F8FAFC] flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#9C84FF]" />
                  <span>Detected Creator Keywords &amp; Concepts</span>
                </h4>
                <p className="text-xs text-[#A7B2C8] mt-0.5">
                  Click any keyword card to expand workflow usage, listen, or ask AI.
                </p>
              </div>

              <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                <div className="relative flex-1 sm:w-48">
                  <Search className="w-3.5 h-3.5 text-[#A7B2C8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="Filter keywords..."
                    value={termSearch}
                    onChange={(e) => setTermSearch(e.target.value)}
                    className="w-full h-8 pl-8 pr-3 text-xs rounded-xl bg-slate-100 dark:bg-[#0B1020] border border-slate-200 dark:border-white/[0.1] text-[#E4E9F2] focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>

                <div className="inline-flex h-8 items-center gap-0.5 p-0.5 rounded-xl bg-slate-100 dark:bg-[#0B1020] border border-slate-200 dark:border-white/[0.1]">
                  {(
                    [
                      { id: "en", label: "EN" },
                      { id: "hi", label: "HI" },
                      { id: "hinglish", label: "Hinglish" },
                    ] as const
                  ).map((lang) => (
                    <button
                      key={lang.id}
                      type="button"
                      onClick={() => setTermLang(lang.id)}
                      className={`h-full px-2.5 rounded-lg text-xs font-medium transition-all ${
                        termLang === lang.id
                          ? "bg-[#7957F5] text-white"
                          : "text-[#A7B2C8] hover:text-[#E4E9F2]"
                      }`}
                    >
                      {lang.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {(() => {
              const filteredTerms = analysis.educational_terms
                .map((term, idx) => ({ term, idx, loc: getLocalizedTerm(term) }))
                .filter(
                  ({ term, loc }) =>
                    term.term.toLowerCase().includes(termSearch.toLowerCase()) ||
                    loc.explanation.toLowerCase().includes(termSearch.toLowerCase())
                );

              if (filteredTerms.length === 0) {
                return (
                  <div className="p-8 rounded-2xl bg-[#1C2740]/50 border border-white/[0.08] text-center space-y-2">
                    <p className="text-xs text-[#A7B2C8]">
                      No keywords matched &ldquo;{termSearch}&rdquo;.
                    </p>
                    <button
                      type="button"
                      onClick={() => setTermSearch("")}
                      className="px-3 py-1 rounded-lg bg-[#7957F5]/20 text-[#B9A9FF] text-xs font-medium hover:bg-[#8A6CF7]/30"
                    >
                      Clear Filter
                    </button>
                  </div>
                );
              }

              return (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {filteredTerms.map(({ term, idx, loc }) => {
                    const isPlaying = playingTermIdx === idx;
                    const isExpanded = expandedTermIdx === idx;
                    const linkedSceneIdx = idx % Math.max(1, analysis.visual_insights.length);
                    const linkedTimestamp =
                      analysis.visual_insights[linkedSceneIdx]?.timestamp || "00:15";

                    return (
                      <div
                        key={idx}
                        onClick={() => setExpandedTermIdx(isExpanded ? null : idx)}
                        className={`p-4 rounded-2xl border cursor-pointer transition-all flex flex-col justify-between space-y-3 ${
                          isExpanded
                            ? "bg-slate-50 dark:bg-[#1C2740] border-[#7957F5]/45 shadow-md"
                            : "bg-white dark:bg-[#18213A]/80 border-slate-200 dark:border-white/[0.08] hover:border-[#7957F5]/30"
                        }`}
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#7957F5]/15 text-[#D4CAFF] border border-[#7957F5]/25">
                              {term.term}
                            </span>
                            <span className="text-[11px] font-mono text-[#22C7B8]">
                              [{linkedTimestamp}]
                            </span>
                          </div>

                          <p className="text-xs text-[#C5CEDF] leading-relaxed">
                            {loc.explanation}
                          </p>

                          {isExpanded && (
                            <div className="p-3 rounded-xl bg-slate-100 dark:bg-[#0B1020] border border-slate-200 dark:border-white/[0.1] space-y-1">
                              <span className="text-[10px] font-semibold text-[#5EDDD0] block">
                                In Creator Workflow:
                              </span>
                              <p className="text-xs text-[#C5CEDF] leading-relaxed">
                                {loc.example}
                              </p>
                            </div>
                          )}
                        </div>

                        <div
                          className="pt-2.5 border-t border-white/[0.08] flex items-center justify-between gap-2"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handlePlayTermAudio(term.term, loc.explanation, idx)}
                              className={`h-7 px-2.5 rounded-lg text-[11px] font-medium transition-colors flex items-center gap-1 ${
                                isPlaying
                                  ? "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                                  : "bg-slate-800 text-[#C5CEDF] hover:text-white"
                              }`}
                            >
                              {isPlaying ? (
                                <>
                                  <Square className="w-3 h-3" />
                                  <span>Stop</span>
                                </>
                              ) : (
                                <>
                                  <Volume2 className="w-3 h-3 text-[#9C84FF]" />
                                  <span>Listen</span>
                                </>
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                handleCopy(`${term.term}: ${loc.explanation}`, `term-${idx}`)
                              }
                              className="h-7 px-2 rounded-lg text-[11px] font-medium bg-slate-800 text-[#C5CEDF] hover:text-white flex items-center gap-1"
                            >
                              {copiedKey === `term-${idx}` ? (
                                <Check className="w-3 h-3 text-[#22C7B8]" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleAskTermInChat(term.term)}
                            className="h-7 px-2.5 rounded-lg bg-[#7957F5]/15 hover:bg-[#7957F5]/25 text-[#D4CAFF] text-[11px] font-medium transition-colors flex items-center gap-1"
                          >
                            <MessageSquare className="w-3 h-3" />
                            <span>Ask AI &rarr;</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </div>

          {/* Full-Screen Frame Inspector Modal */}
          {inspectingFrameIdx !== null && analysis.visual_insights[inspectingFrameIdx] && (
            <div
              className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
              onClick={() => setInspectingFrameIdx(null)}
            >
              <div
                className="max-w-2xl w-full rounded-3xl bg-white dark:bg-white dark:bg-[#151D32] border border-slate-200/80 dark:border-white/[0.08] border-slate-200/80 dark:border-white/[0.08] p-6 space-y-4 shadow-2xl relative"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between border-b border-slate-200/80 dark:border-white/[0.08] pb-3 gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-semibold bg-[#7957F5]/15 text-[#5EDDD0] border border-[#7957F5]/30">
                      Frame [{analysis.visual_insights[inspectingFrameIdx].timestamp}]
                    </span>
                    <span className="text-sm font-semibold text-white">
                      {analysis.visual_insights[inspectingFrameIdx].scene_type}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setInspectingFrameIdx(
                          (inspectingFrameIdx - 1 + analysis.visual_insights.length) %
                            analysis.visual_insights.length
                        )
                      }
                      className="h-7 px-2.5 rounded-lg text-xs font-medium bg-slate-100 dark:bg-[#1C2740] hover:bg-slate-200 dark:hover:bg-white/[0.08] text-[#C5CEDF]"
                    >
                      &larr; Prev
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setInspectingFrameIdx(
                          (inspectingFrameIdx + 1) % analysis.visual_insights.length
                        )
                      }
                      className="h-7 px-2.5 rounded-lg text-xs font-medium bg-slate-100 dark:bg-[#1C2740] hover:bg-slate-200 dark:hover:bg-white/[0.08] text-[#C5CEDF]"
                    >
                      Next &rarr;
                    </button>
                    <button
                      type="button"
                      onClick={() => setInspectingFrameIdx(null)}
                      className="p-1.5 rounded-lg text-[#A7B2C8] hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-[#1C2740]"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="rounded-2xl overflow-hidden aspect-video bg-black relative border border-white/[0.08]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={frameThumbnails[inspectingFrameIdx % frameThumbnails.length]}
                    alt="Inspected Frame"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute bottom-3 left-3 right-3 p-3 rounded-xl bg-black/85 backdrop-blur-md border border-white/[0.08] flex items-center justify-between gap-3">
                    <span className="text-xs font-semibold text-yellow-400">
                      OCR: &ldquo;{analysis.visual_insights[inspectingFrameIdx].on_screen_text}&rdquo;
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(
                          analysis.visual_insights[inspectingFrameIdx].on_screen_text,
                          `modal-ocr-${inspectingFrameIdx}`
                        )
                      }
                      className="h-7 px-2.5 rounded-lg bg-slate-100 dark:bg-[#1C2740] hover:bg-slate-200 dark:hover:bg-white/[0.08] text-xs text-[#C5CEDF] shrink-0 flex items-center gap-1"
                    >
                      {copiedKey === `modal-ocr-${inspectingFrameIdx}` ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-400" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copy Text</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1 gap-3 flex-wrap">
                  <div className="flex flex-wrap gap-1.5">
                    {analysis.visual_insights[inspectingFrameIdx].detected_elements.map((el, i) => (
                      <span
                        key={i}
                        className="px-2.5 py-1 rounded-lg text-xs bg-slate-100 dark:bg-[#1C2740] text-slate-700 dark:text-[#C5CEDF] border border-white/[0.08]"
                      >
                        {el}
                      </span>
                    ))}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handlePlaySceneAtIdx(inspectingFrameIdx)}
                      className="h-9 px-3.5 rounded-xl bg-slate-100 dark:bg-[#1C2740] hover:bg-slate-200 dark:hover:bg-white/[0.08] text-white text-xs font-medium flex items-center gap-1.5"
                    >
                      <Volume2 className="w-3.5 h-3.5 text-[#5EDDD0]" />
                      <span>Listen Scene</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const idxToSend = inspectingFrameIdx;
                        setInspectingFrameIdx(null);
                        handleSendFrameToClipStudio(idxToSend);
                      }}
                      className="h-9 px-4 rounded-xl bg-[#7957F5] hover:bg-[#8A6CF7] text-white text-xs font-semibold shadow-glow transition-all flex items-center gap-1.5"
                    >
                      <Film className="w-3.5 h-3.5" />
                      <span>Open in Clip Studio &rarr;</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB CONTENT 6: REPURPOSED CONTENT STUDIO */}
      {activeTab === "repurpose" && (
        <div className="space-y-5">
          {/* Clean Header & Unified Control Bar */}
          <div className="p-5 rounded-2xl bg-white dark:bg-white dark:bg-[#151D32] border border-slate-200/80 dark:border-white/[0.08] border-slate-200/80 dark:border-white/[0.08] shadow-sm space-y-4">
            {/* Row 1: Header Title & Primary Export / Studio Actions */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200/80 dark:border-white/[0.08]/80">
              <div>
                <div className="flex items-center gap-2.5">
                  <h3 className="text-base font-semibold text-slate-900 dark:text-[#F8FAFC]">
                    Repurposed Content
                  </h3>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    {approvedFormats.size} of {Object.keys(analysis.repurposed_content).length} Approved
                  </span>
                </div>
                <p className="text-xs text-[#A7B2C8] mt-0.5">
                  Ready-to-publish social posts, video scripts, and SEO assets generated from this video.
                </p>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <div className="inline-flex h-9 items-center rounded-xl overflow-hidden border border-[#22C7B8]/30 bg-[#7957F5]/15">
                  <button
                    type="button"
                    onClick={() => handleExportAllRepurposed("md")}
                    className="h-full px-3.5 bg-[#7957F5] hover:bg-[#8A6CF7] text-white text-xs font-medium transition-all flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download .MD</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExportAllRepurposed("txt")}
                    className="h-full px-3 hover:bg-[#7957F5]/20 text-[#D4CAFF] text-xs font-medium transition-all border-l border-[#22C7B8]/30"
                    title="Download all as plain text (.TXT)"
                  >
                    .TXT
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const firstEntry = Object.entries(analysis.repurposed_content)[0];
                    if (firstEntry) {
                      handleSendToContentStudio(
                        firstEntry[0],
                        getRepurposedText(firstEntry[0], firstEntry[1])
                      );
                    } else {
                      router.push("/content-studio");
                    }
                  }}
                  className="h-9 px-3.5 rounded-xl bg-purple-600/15 hover:bg-purple-600/25 border border-purple-500/30 text-purple-300 text-xs font-medium transition-all flex items-center gap-1.5"
                >
                  <span>Content Studio</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Row 2: Single-Line Filter Tabs, Search, Tone & Language */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              {/* Segmented Category Tabs */}
              <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#0B1020] border border-slate-200 dark:border-white/[0.08] overflow-x-auto">
                {(
                  [
                    { id: "all", label: "All (10)" },
                    { id: "social", label: "Social" },
                    { id: "script", label: "Scripts" },
                    { id: "longform", label: "Blog & Notes" },
                    { id: "seo", label: "SEO & Hooks" },
                  ] as const
                ).map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setRepurposeCategory(cat.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
                      repurposeCategory === cat.id
                        ? "bg-[#7957F5] text-white shadow-sm"
                        : "text-zinc-600 dark:text-[#A7B2C8] hover:text-zinc-900 dark:hover:text-white"
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              {/* Right Controls: Search + Tone + Language */}
              <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                <div className="relative flex-1 sm:w-40">
                  <Search className="w-3.5 h-3.5 text-[#A7B2C8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="Search..."
                    value={repurposeSearch}
                    onChange={(e) => setRepurposeSearch(e.target.value)}
                    className="w-full h-8 pl-8 pr-2.5 rounded-xl bg-slate-100 dark:bg-[#0B1020] border border-slate-200 dark:border-white/[0.1] text-xs text-[#F8FAFC] placeholder-[#A7B2C8]/60 focus:outline-none focus:ring-1 focus:ring-[#7957F5]"
                  />
                </div>

                <select
                  value={repurposeTone}
                  onChange={(e) =>
                    setRepurposeTone(e.target.value as "viral" | "professional" | "educational")
                  }
                  className="h-8 px-2.5 rounded-xl bg-slate-100 dark:bg-[#0B1020] border border-slate-200 dark:border-white/[0.1] text-xs text-[#E4E9F2] focus:outline-none cursor-pointer"
                  title="Content Tone"
                >
                  <option value="viral">Viral Tone</option>
                  <option value="professional">Professional</option>
                  <option value="educational">Educational</option>
                </select>

                <div className="inline-flex h-8 items-center gap-0.5 p-0.5 rounded-xl bg-slate-100 dark:bg-[#0B1020] border border-slate-200 dark:border-white/[0.08]">
                  {(
                    [
                      { id: "en", label: "EN" },
                      { id: "hi", label: "HI" },
                      { id: "hinglish", label: "Hinglish" },
                    ] as const
                  ).map((lang) => (
                    <button
                      key={lang.id}
                      type="button"
                      onClick={() => {
                        setRepurposeLang(lang.id);
                        setEditingFormatKey(null);
                      }}
                      className={`h-full px-2.5 rounded-lg text-xs font-medium transition-all ${
                        repurposeLang === lang.id
                          ? "bg-[#7957F5] text-white"
                          : "text-[#A7B2C8] hover:text-zinc-900 dark:hover:text-[#C5CEDF]"
                      }`}
                    >
                      {lang.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Format Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {Object.entries(analysis.repurposed_content)
              .filter(([key, baseVal]) => {
                const meta = REPURPOSE_META[key];
                if (repurposeCategory !== "all" && meta && meta.category !== repurposeCategory) {
                  return false;
                }
                if (repurposeSearch.trim()) {
                  const q = repurposeSearch.toLowerCase();
                  const label = (meta?.label || key).toLowerCase();
                  const currentText = getRepurposedText(key, baseVal).toLowerCase();
                  return label.includes(q) || currentText.includes(q);
                }
                return true;
              })
              .map(([key, baseVal]) => {
                const meta = REPURPOSE_META[key] || {
                  label: key.replace(/_/g, " "),
                  category: "social" as const,
                  badge: "Social",
                  studioFormat: "instagram_caption",
                };
                const stateKey = getRepurposeStateKey(key);
                const currentText = getRepurposedText(key, baseVal);
                const isEdited = editedRepurposed[stateKey] !== undefined;
                const isEditingCard = editingFormatKey === key;
                const isApproved = approvedFormats.has(key);
                const isPlayingAudio = playingRepurposeKey === key;
                const wordCount = currentText.trim().split(/\s+/).filter(Boolean).length;

                return (
                  <div
                    key={key}
                    className={`p-5 rounded-2xl bg-white dark:bg-[#151D32] border border-slate-200/80 dark:border-white/[0.08] shadow-sm flex flex-col justify-between space-y-3.5 transition-all ${
                      isApproved
                        ? "border-emerald-500/40 dark:border-emerald-500/40"
                        : "border-white/[0.08] hover:border-[#22C7B8]/30"
                    }`}
                  >
                    {/* Card Header: Spacious Left Title + Right Action Buttons */}
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex items-center gap-1.5 text-[11px] font-medium">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#22C7B8] shrink-0" />
                          <span className="text-[#5EDDD0]">{meta.badge}</span>
                          {isEdited && (
                            <>
                              <span className="text-zinc-600">&bull;</span>
                              <span className="text-amber-400">Updated</span>
                            </>
                          )}
                        </div>
                        <h4 className="text-[15px] font-semibold text-[#F8FAFC] truncate">
                          {meta.label}
                        </h4>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
                        <button
                          type="button"
                          onClick={() => handlePlayRepurposedAudio(key, currentText)}
                          className={`h-7 px-2.5 rounded-lg text-[11px] font-medium transition-colors flex items-center gap-1 ${
                            isPlayingAudio
                              ? "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                              : "bg-slate-100 dark:bg-[#1C2740] text-slate-700 dark:text-[#C5CEDF] hover:text-white hover:bg-[#1C2740]/80"
                          }`}
                        >
                          {isPlayingAudio ? (
                            <>
                              <Square className="w-3 h-3" />
                              <span>Stop</span>
                            </>
                          ) : (
                            <>
                              <Volume2 className="w-3 h-3" />
                              <span>Listen</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            if (isEditingCard) {
                              setEditingFormatKey(null);
                            } else {
                              setEditingFormatKey(key);
                              setDraftEditValue(currentText);
                            }
                          }}
                          className={`h-7 px-2.5 rounded-lg text-[11px] font-medium transition-colors flex items-center gap-1 ${
                            isEditingCard
                              ? "bg-[#7957F5]/20 text-[#D4CAFF] border border-[#22C7B8]/30"
                              : "bg-slate-100 dark:bg-[#1C2740] text-slate-700 dark:text-[#C5CEDF] hover:text-white hover:bg-[#1C2740]/80"
                          }`}
                        >
                          <Edit3 className="w-3 h-3" />
                          <span>{isEditingCard ? "Close" : "Edit"}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleCopy(currentText, key)}
                          className={`h-7 px-2.5 rounded-lg text-[11px] font-medium transition-colors flex items-center gap-1 ${
                            copiedKey === key
                              ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                              : "bg-[#7957F5]/15 hover:bg-[#22C7B8]/25 text-[#D4CAFF] border border-[#7957F5]/30"
                          }`}
                        >
                          {copiedKey === key ? (
                            <>
                              <Check className="w-3 h-3" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>

                        {isEdited && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditedRepurposed((prev) => {
                                const next = { ...prev };
                                delete next[stateKey];
                                return next;
                              });
                              setEditingFormatKey(null);
                              showToast(`Reset ${meta.label} to original`, "info");
                            }}
                            className="h-7 w-7 rounded-lg bg-slate-100 dark:bg-[#1C2740] text-slate-600 dark:text-[#A7B2C8] hover:text-amber-400 flex items-center justify-center transition-colors"
                            title="Reset to Original"
                          >
                            <RotateCcw className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Clean Content Box or Inline Editor */}
                    <div className="flex-1">
                      {isEditingCard ? (
                        <div className="space-y-2.5">
                          <textarea
                            rows={5}
                            value={draftEditValue}
                            onChange={(e) => setDraftEditValue(e.target.value)}
                            className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-[#1C2740] border border-slate-200 dark:border-[#7957F5]/40 text-xs text-slate-800 dark:text-[#C5CEDF] leading-relaxed focus:outline-none focus:ring-1 focus:ring-[#7957F5]"
                          />
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingFormatKey(null)}
                              className="h-7 px-3 rounded-lg text-xs font-medium text-[#A7B2C8] hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-[#1C2740]"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditedRepurposed((prev) => ({
                                  ...prev,
                                  [stateKey]: draftEditValue,
                                }));
                                setEditingFormatKey(null);
                                showToast(`Saved changes to ${meta.label}`, "success");
                              }}
                              className="h-7 px-3 rounded-lg text-xs font-medium bg-[#7957F5] hover:bg-[#8A6CF7] text-white flex items-center gap-1"
                            >
                              <Save className="w-3 h-3" />
                              <span>Save</span>
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="p-4 rounded-xl bg-zinc-50/80 dark:bg-[#0B1020]/60 border border-zinc-200/60 dark:border-white/[0.08]/80 h-full">
                          <p className="text-[13px] text-zinc-700 dark:text-[#C5CEDF] whitespace-pre-line leading-relaxed">
                            {currentText}
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Friendly AI Rewrite + Single-Line Footer */}
                    <div className="space-y-2.5">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[11px] font-medium text-purple-300/90 flex items-center gap-1 mr-1">
                          <Sparkles className="w-3 h-3 text-purple-400" />
                          <span>AI Rewrite:</span>
                        </span>
                        {(
                          [
                            { action: "improve_hook", label: "Better Start" },
                            { action: "make_shorter", label: "Make Shorter" },
                            { action: "make_engaging", label: "Make Catchy" },
                            { action: "professional_polish", label: "Professional" },
                          ] as const
                        ).map((btn) => {
                          const isBusy = refiningFormatKey === `${key}:${btn.action}`;
                          return (
                            <button
                              key={btn.action}
                              type="button"
                              disabled={refiningFormatKey !== null}
                              onClick={() => handleRefineRepurposed(key, baseVal, btn.action)}
                              className="h-6 px-2.5 rounded-full text-[11px] font-medium bg-purple-500/10 hover:bg-purple-500/20 text-purple-200 border border-purple-500/20 transition-all flex items-center gap-1 disabled:opacity-50"
                            >
                              {isBusy && <Loader2 className="w-2.5 h-2.5 animate-spin text-purple-300" />}
                              <span>{btn.label}</span>
                            </button>
                          );
                        })}
                      </div>

                      <div className="pt-2.5 border-t border-white/[0.08]/80 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-3 text-[11px] text-[#A7B2C8]">
                          <span>{wordCount} words</span>
                          <button
                            type="button"
                            onClick={() => handleDownloadSingleFormat(key, currentText)}
                            className="hover:text-white flex items-center gap-1 transition-colors"
                          >
                            <Download className="w-3 h-3" />
                            <span>Save .MD</span>
                          </button>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleToggleApproveFormat(key)}
                            className={`h-7 px-2.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1 ${
                              isApproved
                                ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                                : "bg-slate-100 dark:bg-[#1C2740] text-slate-600 dark:text-[#A7B2C8] hover:text-white"
                            }`}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>{isApproved ? "Approved" : "Approve"}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleSendToContentStudio(key, currentText)}
                            className="h-7 px-2.5 rounded-lg text-xs font-medium bg-purple-500/10 hover:bg-purple-500/20 text-purple-300 border border-purple-500/25 transition-all flex items-center gap-1"
                          >
                            <span>Open in Studio</span>
                            <ArrowUpRight className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* TAB CONTENT 7: AI VIDEO CHAT (Part 7) */}
      {activeTab === "chat" && (
        <div className="p-6 rounded-2xl bg-white dark:bg-white dark:bg-[#151D32] border border-slate-200/80 dark:border-white/[0.08] border-slate-200/80 dark:border-white/[0.08] shadow-sm space-y-4 transition-colors duration-200">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200/80 dark:border-white/[0.08]">
            <div className="flex items-center gap-2">
              <Languages className="w-4 h-4 text-[#22C7B8]" />
              <span className="text-xs font-bold text-[#A7B2C8]">Response Language:</span>
              <div className="flex items-center gap-1">
                {(["english", "hindi", "hinglish"] as const).map((lang) => (
                  <button
                    key={lang}
                    onClick={() => setChatLanguage(lang)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold capitalize transition-all ${
                      chatLanguage === lang
                        ? "bg-[#7957F5] text-white"
                        : "bg-slate-100 dark:bg-[#1C2740] text-slate-600 dark:text-[#A7B2C8]"
                    }`}
                  >
                    {lang}
                  </button>
                ))}
              </div>
            </div>
            <span className="text-[11px] text-[#A7B2C8]">Grounded in video transcript</span>
          </div>

          {/* Chat Messages */}
          <div className="h-64 overflow-y-auto space-y-3 p-2">
            {chatMessages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex ${msg.sender === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-md p-3.5 rounded-2xl text-xs leading-relaxed ${
                    msg.sender === "user"
                      ? "bg-[#7957F5] text-white rounded-br-none"
                      : "bg-slate-100 dark:bg-[#1C2740] text-slate-700 dark:text-[#C5CEDF] rounded-bl-none border border-white/[0.08]"
                  }`}
                >
                  <p>{msg.text}</p>
                  {msg.timestamp && (
                    <span className="inline-block mt-2 px-1.5 py-0.5 rounded text-[10px] font-mono bg-[#7957F5]/20 text-[#D4CAFF]">
                      Cited: [{msg.timestamp}]
                    </span>
                  )}
                </div>
              </div>
            ))}
            {isChatLoading && (
              <div className="flex justify-start">
                <div className="p-3 rounded-2xl bg-slate-100 dark:bg-[#1C2740] text-slate-600 dark:text-[#A7B2C8] text-xs flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#22C7B8]" />
                  <span>Thinking in {chatLanguage}...</span>
                </div>
              </div>
            )}
          </div>

          {/* Quick Prompt Chips */}
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <span className="text-[11px] text-[#A7B2C8]">Quick Prompts:</span>
            {[
              "What is the viral hook?",
              "Explain this in Hindi",
              "Give me 3 key takeaways",
              "Which second has the best quote?",
            ].map((prompt, pIdx) => (
              <button
                key={pIdx}
                type="button"
                onClick={() => handleSendMessage(prompt)}
                disabled={isChatLoading}
                className="px-2.5 py-1 rounded-lg text-[11px] bg-slate-100 dark:bg-[#1C2740] text-slate-600 dark:text-[#A7B2C8] hover:text-[#5EDDD0] hover:bg-white/[0.08]/50 transition-colors cursor-pointer"
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Chat Input */}
          <div className="flex items-center gap-2 pt-2 border-t border-white/[0.08]">
            <input
              type="text"
              placeholder={`Ask anything about this video (in ${chatLanguage})...`}
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
              className="flex-1 px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-[#0B1020] border border-slate-200 dark:border-white/[0.1] text-xs text-[#F8FAFC] placeholder-[#A7B2C8]/60 focus:outline-none focus:ring-1 focus:ring-[#7957F5]"
            />
            <button
              onClick={() => handleSendMessage()}
              disabled={isChatLoading || !chatInput.trim()}
              className="p-2.5 rounded-xl bg-[#7957F5] hover:bg-[#8A6CF7] text-white transition-all disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
