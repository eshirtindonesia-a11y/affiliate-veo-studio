"use client";

import { useEffect, useState } from "react";
import {
  Sparkles,
  Settings,
  Copy,
  Check,
  Image as ImageIcon,
  Film,
  Eye,
  Loader2,
  AlertCircle,
  Wand2,
  VolumeX,
  Clock,
} from "lucide-react";
import {
  CLOTHING_TYPE_OPTIONS,
  MODEL_GENDER_OPTIONS,
  SCENE_PRESETS,
} from "@/lib/presets";
import {
  AgentResult,
  AspectRatioOption,
  BriefInput,
  PromptOption,
  PromptTypeSelection,
} from "@/lib/types";
import { ApiKeyModal } from "@/components/ApiKeyModal";
import { ProductUploader } from "@/components/ProductUploader";
import { AgentPipelineBar, StepState } from "@/components/AgentPipelineBar";

type OutputTab = "image" | "video10s" | "analysis";

export default function HomePage() {
  const defaultPreset = SCENE_PRESETS[0];

  const [apiKey, setApiKey] = useState("");
  const [hasServerKey, setHasServerKey] = useState(false);
  const [isKeyModalOpen, setIsKeyModalOpen] = useState(false);

  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [imageMimeType, setImageMimeType] = useState<string | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  const [selectedPresetId, setSelectedPresetId] = useState<string>(
    defaultPreset.id
  );
  const [brief, setBrief] = useState<BriefInput>({
    productName: "",
    productNotes: "",
    customHookOverlay: "",
    modelGender: MODEL_GENDER_OPTIONS[0],
    clothingType: CLOTHING_TYPE_OPTIONS[0],
    visualStyle: defaultPreset.visualStyle,
    backgroundSetting: defaultPreset.backgroundSetting,
    handAndModel: defaultPreset.handAndModel,
    motionAction: defaultPreset.motionAction,
    aspectRatio: "9:16",
    promptType: "BOTH",
    geminiModel: "gemini-3-flash-preview",
  });

  const [isRunning, setIsRunning] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [agentResult, setAgentResult] = useState<AgentResult | null>(null);
  const [activeTab, setActiveTab] = useState<OutputTab>("image");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [visionState, setVisionState] = useState<StepState>("idle");
  const [imagePromptState, setImagePromptState] = useState<StepState>("idle");
  const [videoPromptState, setVideoPromptState] = useState<StepState>("idle");

  useEffect(() => {
    const saved = window.localStorage.getItem("affiliate_veo_api_key") || "";
    if (saved) setApiKey(saved);

    fetch("/api/health")
      .then((r) => r.json())
      .then((d) => setHasServerKey(Boolean(d?.hasServerKey)))
      .catch(() => {});
  }, []);

  const handleSaveKey = (newKey: string) => {
    setApiKey(newKey);
    if (newKey) {
      window.localStorage.setItem("affiliate_veo_api_key", newKey);
    } else {
      window.localStorage.removeItem("affiliate_veo_api_key");
    }
  };

  const applyPreset = (presetId: string) => {
    const preset = SCENE_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setSelectedPresetId(preset.id);
    setBrief((prev) => ({
      ...prev,
      visualStyle: preset.visualStyle,
      backgroundSetting: preset.backgroundSetting,
      handAndModel: preset.handAndModel,
      motionAction: preset.motionAction,
    }));
  };

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleRunAgent = async () => {
    setErrorMsg(null);

    if (!imageBase64 || !imageMimeType) {
      setErrorMsg("Upload foto produk terlebih dahulu (Wajib).");
      return;
    }

    if (!hasServerKey && !apiKey.trim()) {
      setIsKeyModalOpen(true);
      setErrorMsg("Masukkan Google AI Studio API Key terlebih dahulu.");
      return;
    }

    const wantImage =
      brief.promptType === "IMAGE" || brief.promptType === "BOTH";
    const wantVideo =
      brief.promptType === "VIDEO_10S" || brief.promptType === "BOTH";

    setIsRunning(true);
    setVisionState("running");
    setImagePromptState(wantImage ? "running" : "skipped");
    setVideoPromptState(wantVideo ? "running" : "skipped");

    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (apiKey.trim()) {
        headers["x-gemini-api-key"] = apiKey.trim();
      }

      const res = await fetch("/api/agent", {
        method: "POST",
        headers,
        body: JSON.stringify({
          imageBase64,
          imageMimeType,
          brief,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Gagal menjalankan AI Agent.");
      }

      const result = data.result as AgentResult;
      setAgentResult(result);
      setVisionState("done");
      setImagePromptState(wantImage ? "done" : "skipped");
      setVideoPromptState(wantVideo ? "done" : "skipped");

      if (wantImage) {
        setActiveTab("image");
      } else {
        setActiveTab("video10s");
      }
    } catch (err) {
      setVisionState("error");
      if (wantImage) setImagePromptState("error");
      if (wantVideo) setVideoPromptState("error");
      setErrorMsg(
        err instanceof Error ? err.message : "Terjadi kesalahan saat memproses."
      );
    } finally {
      setIsRunning(false);
    }
  };

  const keyReady = hasServerKey || Boolean(apiKey.trim());

  const renderPromptCards = (
    prompts: PromptOption[],
    prefix: "img" | "vid",
    isVideo: boolean
  ) => {
    if (!prompts || prompts.length === 0) {
      return (
        <div className="py-12 text-center text-xs text-zinc-500">
          Jenis prompt ini tidak dipilih pada run terakhir. Ubah{" "}
          <span className="text-zinc-300">Jenis Prompt</span> lalu jalankan
          ulang agent.
        </div>
      );
    }

    return (
      <div className="space-y-4">
        {prompts.map((item, idx) => {
          const promptCopyId = `${prefix}-prompt-${idx}`;
          const negCopyId = `${prefix}-neg-${idx}`;

          return (
            <div
              key={idx}
              className="rounded-2xl border border-zinc-800 bg-zinc-900/55 p-4 transition-colors hover:border-zinc-700"
            >
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-lg bg-emerald-500/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-300">
                    Pilihan {idx + 1}: {item.title}
                  </span>
                  <span className="rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-0.5 text-[11px] text-zinc-300">
                    {item.styleTag}
                  </span>
                  {isVideo && (
                    <span className="inline-flex items-center gap-1 rounded-lg border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 text-[11px] font-medium text-sky-300">
                      <Clock className="h-3 w-3" />
                      10 Detik
                      <VolumeX className="ml-1 h-3 w-3" />
                      Tanpa Dialog
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => copyText(promptCopyId, item.promptText)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-emerald-400"
                >
                  {copiedId === promptCopyId ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      Tersalin
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Salin Prompt
                    </>
                  )}
                </button>
              </div>

              {isVideo && item.hookTextOverlay && (
                <div className="mb-3 flex items-center justify-between gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2">
                  <div className="min-w-0">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-300">
                      Hook Text Overlay (0–3 Detik)
                    </span>
                    <p className="mt-0.5 text-xs font-medium text-amber-100">
                      &ldquo;{item.hookTextOverlay}&rdquo;
                    </p>
                  </div>
                </div>
              )}

              <div className="rounded-xl border border-zinc-800 bg-zinc-950/90 p-3.5">
                <p className="whitespace-pre-wrap font-mono text-xs leading-relaxed text-zinc-100">
                  {item.promptText}
                </p>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/50 p-3">
                  <div className="mb-1 text-[11px] font-semibold text-zinc-300">
                    Ringkasan Adegan (ID)
                  </div>
                  <p className="text-xs leading-relaxed text-zinc-400">
                    {item.indonesianSummary}
                  </p>
                </div>

                <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/50 p-3">
                  <div className="mb-1 text-[11px] font-semibold text-zinc-300">
                    {isVideo
                      ? "Catatan Gerakan & Kamera"
                      : "Catatan Lensa & Pencahayaan"}
                  </div>
                  <p className="text-xs leading-relaxed text-zinc-400">
                    {item.technicalNotes}
                  </p>
                </div>
              </div>

              <div className="mt-2.5 rounded-xl border border-zinc-800/70 bg-zinc-950/40 px-3 py-2">
                <div className="mb-0.5 flex items-center justify-between">
                  <span className="text-[11px] font-medium text-zinc-400">
                    Negative Prompt
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText(negCopyId, item.negativePrompt)}
                    className="text-[11px] text-zinc-400 hover:text-zinc-200"
                  >
                    {copiedId === negCopyId ? "Tersalin" : "Salin"}
                  </button>
                </div>
                <p className="font-mono text-[11px] text-zinc-500">
                  {item.negativePrompt}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-zinc-800/80 bg-[#09090b]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 text-zinc-950 shadow-lg shadow-emerald-500/20">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-sm font-bold tracking-tight text-zinc-100 sm:text-base">
                AffiliatePrompt Studio
              </h1>
              <p className="text-[11px] text-zinc-400">
                AI Agent Master Prompt Gambar & Video 10 Detik (Tanpa Dialog)
              </p>
            </div>
          </div>

          <button
            onClick={() => setIsKeyModalOpen(true)}
            className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors ${
              keyReady
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20"
                : "border-amber-500/40 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20"
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                keyReady ? "bg-emerald-400" : "bg-amber-400"
              }`}
            />
            {keyReady ? "API Key Siap" : "Set API Key"}
            <Settings className="h-3.5 w-3.5 opacity-80" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-12">
        {/* Left Panel: Product & Scene Brief */}
        <section className="space-y-5 lg:col-span-5">
          <div className="rounded-2xl border border-zinc-800/90 bg-zinc-950/70 p-5 shadow-xl">
            <ProductUploader
              imagePreview={imagePreview}
              onImageSelect={(b64, mime, preview) => {
                setImageBase64(b64);
                setImageMimeType(mime);
                setImagePreview(preview);
                setErrorMsg(null);
              }}
              onClear={() => {
                setImageBase64(null);
                setImageMimeType(null);
                setImagePreview(null);
              }}
            />

            {/* Optional Product Name & Notes */}
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-400">
                  Nama Produk (Opsional)
                </label>
                <input
                  type="text"
                  value={brief.productName}
                  onChange={(e) =>
                    setBrief({ ...brief, productName: e.target.value })
                  }
                  placeholder="Misal: Serum Vitamin C..."
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900/70 px-3 py-2 text-xs text-zinc-100 placeholder-zinc-500 focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-400">
                  Detail Tambahan (Opsional)
                </label>
                <input
                  type="text"
                  value={brief.productNotes}
                  onChange={(e) =>
                    setBrief({ ...brief, productNotes: e.target.value })
                  }
                  placeholder="Misal: Botol kaca bening..."
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900/70 px-3 py-2 text-xs text-zinc-100 placeholder-zinc-500 focus:border-emerald-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-3">
              <label className="mb-1 block text-xs font-medium text-zinc-400">
                Hook Text Overlay Awal Video 0–3 Detik (Opsional)
              </label>
              <input
                type="text"
                value={brief.customHookOverlay}
                onChange={(e) =>
                  setBrief({ ...brief, customHookOverlay: e.target.value })
                }
                placeholder="Kosongkan agar AI buatkan otomatis hook kuat sesuai produk..."
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900/70 px-3 py-2 text-xs text-zinc-100 placeholder-zinc-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            {/* Presets */}
            <div className="mt-5">
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-zinc-300">
                Preset Skenario Realistis Indonesia
              </label>
              <div className="grid grid-cols-2 gap-2">
                {SCENE_PRESETS.map((preset) => {
                  const active = selectedPresetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => applyPreset(preset.id)}
                      className={`rounded-xl border p-2.5 text-left transition-all ${
                        active
                          ? "border-emerald-500/60 bg-emerald-500/10 text-zinc-100"
                          : "border-zinc-800 bg-zinc-900/40 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
                      }`}
                    >
                      <div className="text-[10px] font-semibold text-emerald-400">
                        {preset.badge}
                      </div>
                      <div className="mt-0.5 truncate text-xs font-medium">
                        {preset.name}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Gender Model & Jenis Pakaian Dropdowns */}
            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">
                  Gender Model
                </label>
                <select
                  value={brief.modelGender}
                  onChange={(e) =>
                    setBrief({ ...brief, modelGender: e.target.value })
                  }
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-100 focus:border-emerald-500 focus:outline-none"
                >
                  {MODEL_GENDER_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">
                  Jenis Pakaian
                </label>
                <select
                  value={brief.clothingType}
                  onChange={(e) =>
                    setBrief({ ...brief, clothingType: e.target.value })
                  }
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-100 focus:border-emerald-500 focus:outline-none"
                >
                  {CLOTHING_TYPE_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Detailed Prompt Parameters */}
            <div className="mt-4 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">
                  Style Visual
                </label>
                <textarea
                  rows={2}
                  value={brief.visualStyle}
                  onChange={(e) =>
                    setBrief({ ...brief, visualStyle: e.target.value })
                  }
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900/70 px-3 py-2 text-xs leading-relaxed text-zinc-100 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">
                  Tempat / Background
                </label>
                <textarea
                  rows={2}
                  value={brief.backgroundSetting}
                  onChange={(e) =>
                    setBrief({ ...brief, backgroundSetting: e.target.value })
                  }
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900/70 px-3 py-2 text-xs leading-relaxed text-zinc-100 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">
                  Tampilan Tangan / Model
                </label>
                <textarea
                  rows={2}
                  value={brief.handAndModel}
                  onChange={(e) =>
                    setBrief({ ...brief, handAndModel: e.target.value })
                  }
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900/70 px-3 py-2 text-xs leading-relaxed text-zinc-100 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">
                  Aksi / Gerakan Produk (Untuk Video 10 Detik)
                </label>
                <textarea
                  rows={2}
                  value={brief.motionAction}
                  onChange={(e) =>
                    setBrief({ ...brief, motionAction: e.target.value })
                  }
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900/70 px-3 py-2 text-xs leading-relaxed text-zinc-100 focus:border-emerald-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Prompt Type Selector */}
            <div className="mt-5">
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-zinc-300">
                Jenis Prompt yang Dihasilkan
              </label>
              <div className="grid grid-cols-1 gap-2">
                {(
                  [
                    {
                      id: "BOTH",
                      title: "Keduanya (Prompt Gambar + Prompt Video 10 Detik)",
                      desc: "3 pilihan prompt foto + 3 pilihan prompt video 10 detik tanpa dialog",
                    },
                    {
                      id: "IMAGE",
                      title: "Jenis 1: Hanya Prompt Gambar",
                      desc: "3 pilihan prompt foto realistis untuk hasilkan gambar produk",
                    },
                    {
                      id: "VIDEO_10S",
                      title: "Jenis 2: Hanya Prompt Video 10 Detik (Tanpa Dialog)",
                      desc: "3 pilihan prompt video durasi 10 detik tanpa suara berbicara",
                    },
                  ] as const
                ).map((opt) => {
                  const selected = brief.promptType === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        setBrief({
                          ...brief,
                          promptType: opt.id as PromptTypeSelection,
                        })
                      }
                      className={`rounded-xl border px-3.5 py-2.5 text-left transition-all ${
                        selected
                          ? "border-emerald-500/60 bg-emerald-500/10"
                          : "border-zinc-800 bg-zinc-900/40 hover:border-zinc-700"
                      }`}
                    >
                      <div className="text-xs font-semibold text-zinc-100">
                        {opt.title}
                      </div>
                      <div className="mt-0.5 text-[11px] text-zinc-400">
                        {opt.desc}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Ratio & Gemini Model */}
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">
                  Rasio
                </label>
                <select
                  value={brief.aspectRatio}
                  onChange={(e) =>
                    setBrief({
                      ...brief,
                      aspectRatio: e.target.value as AspectRatioOption,
                    })
                  }
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-100 focus:border-emerald-500 focus:outline-none"
                >
                  <option value="9:16">9:16 (TikTok / Reels Vertical)</option>
                  <option value="16:9">16:9 (Landscape)</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">
                  Model Agent Gemini
                </label>
                <select
                  value={brief.geminiModel}
                  onChange={(e) =>
                    setBrief({ ...brief, geminiModel: e.target.value })
                  }
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-200 focus:border-emerald-500 focus:outline-none"
                >
                  <option value="gemini-3-flash-preview">
                    gemini-3-flash-preview (Default)
                  </option>
                  <option value="gemini-3-pro-preview">
                    gemini-3-pro-preview
                  </option>
                  <option value="gemini-3.1-pro-preview">
                    gemini-3.1-pro-preview
                  </option>
                  <option value="gemini-2.5-flash">gemini-2.5-flash</option>
                  <option value="gemini-2.5-pro">gemini-2.5-pro</option>
                </select>
              </div>
            </div>

            {errorMsg && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="button"
              disabled={isRunning}
              onClick={handleRunAgent}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 px-5 py-3 text-sm font-semibold text-zinc-950 shadow-lg shadow-emerald-500/20 transition-all hover:from-emerald-400 hover:to-teal-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isRunning ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Menyusun Pilihan Prompt...
                </>
              ) : (
                <>
                  <Wand2 className="h-4 w-4" />
                  Generate Pilihan Master Prompt
                </>
              )}
            </button>
          </div>
        </section>

        {/* Right Panel: Pipeline & Prompt Choices */}
        <section className="space-y-4 lg:col-span-7">
          <AgentPipelineBar
            visionState={visionState}
            imagePromptState={imagePromptState}
            videoPromptState={videoPromptState}
          />

          <div className="rounded-2xl border border-zinc-800/90 bg-zinc-950/70 shadow-xl">
            <div className="flex flex-wrap border-b border-zinc-800 px-3 pt-2">
              <button
                type="button"
                onClick={() => setActiveTab("image")}
                className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-xs font-medium transition-colors ${
                  activeTab === "image"
                    ? "border-emerald-400 text-emerald-300"
                    : "border-transparent text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <ImageIcon className="h-3.5 w-3.5" />
                Prompt Gambar ({agentResult?.imagePrompts.length ?? 0})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("video10s")}
                className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-xs font-medium transition-colors ${
                  activeTab === "video10s"
                    ? "border-emerald-400 text-emerald-300"
                    : "border-transparent text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <Film className="h-3.5 w-3.5" />
                Prompt Video 10s Tanpa Dialog (
                {agentResult?.video10sPrompts.length ?? 0})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("analysis")}
                className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-xs font-medium transition-colors ${
                  activeTab === "analysis"
                    ? "border-emerald-400 text-emerald-300"
                    : "border-transparent text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <Eye className="h-3.5 w-3.5" />
                Analisis Produk
              </button>
            </div>

            <div className="p-5">
              {!agentResult ? (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-900 text-zinc-500">
                    <Sparkles className="h-6 w-6" />
                  </div>
                  <p className="text-sm font-medium text-zinc-300">
                    Belum ada prompt yang dibuat
                  </p>
                  <p className="mt-1 max-w-md text-xs text-zinc-500">
                    Unggah foto produk di panel kiri, pilih skenario dan jenis
                    prompt (Gambar / Video 10 Detik Tanpa Dialog), lalu klik
                    Generate Pilihan Master Prompt.
                  </p>
                </div>
              ) : (
                <>
                  {activeTab === "image" &&
                    renderPromptCards(agentResult.imagePrompts, "img", false)}

                  {activeTab === "video10s" &&
                    renderPromptCards(
                      agentResult.video10sPrompts,
                      "vid",
                      true
                    )}

                  {activeTab === "analysis" && (
                    <div className="space-y-4">
                      <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4">
                        <div className="mb-3 text-xs font-semibold text-zinc-200">
                          Hasil Analisis Vision Produk
                        </div>
                        <div className="grid grid-cols-1 gap-3 text-xs text-zinc-300 sm:grid-cols-2">
                          <div>
                            <div className="text-[11px] text-zinc-500">
                              Kategori Produk
                            </div>
                            <div className="mt-0.5">
                              {agentResult.productAnalysis.productType}
                            </div>
                          </div>
                          <div>
                            <div className="text-[11px] text-zinc-500">
                              Brand & Teks Label
                            </div>
                            <div className="mt-0.5">
                              {agentResult.productAnalysis.brandAndLabel}
                            </div>
                          </div>
                          <div>
                            <div className="text-[11px] text-zinc-500">
                              Warna & Material
                            </div>
                            <div className="mt-0.5">
                              {agentResult.productAnalysis.colorsAndMaterial}
                            </div>
                          </div>
                          <div>
                            <div className="text-[11px] text-zinc-500">
                              Proporsi & Cara Pegang
                            </div>
                            <div className="mt-0.5">
                              {agentResult.productAnalysis.sizeAndGrip}
                            </div>
                          </div>
                        </div>

                        {agentResult.productAnalysis.keySellingPoints?.length >
                          0 && (
                          <div className="mt-4 border-t border-zinc-800 pt-3">
                            <div className="mb-1.5 text-[11px] text-zinc-500">
                              Detail Visual Utama
                            </div>
                            <ul className="list-disc space-y-1 pl-4 text-xs text-zinc-300">
                              {agentResult.productAnalysis.keySellingPoints.map(
                                (pt, i) => (
                                  <li key={i}>{pt}</li>
                                )
                              )}
                            </ul>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>

          {agentResult && (
            <div className="rounded-2xl border border-zinc-800/90 bg-zinc-950/70 p-4 shadow-xl">
              <div className="mb-3 flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                  3 Pilihan Caption SEO & 5 Hashtag TikTok
                </span>
                <button
                  type="button"
                  onClick={() =>
                    copyText(
                      "hashtags-only",
                      agentResult.hashtags
                        .slice(0, 5)
                        .map((t) => (t.startsWith("#") ? t : `#${t}`))
                        .join(" ")
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-lg bg-zinc-800 px-2.5 py-1 text-[11px] font-medium text-zinc-200 hover:bg-zinc-700"
                >
                  {copiedId === "hashtags-only" ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-400" />
                      Hashtag Tersalin
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      Salin 5 Hashtag
                    </>
                  )}
                </button>
              </div>

              <div className="space-y-2">
                {agentResult.seoCaptions.map((cap, idx) => {
                  const capId = `seo-cap-${idx}`;
                  const tagString = agentResult.hashtags
                    .slice(0, 5)
                    .map((t) => (t.startsWith("#") ? t : `#${t}`))
                    .join(" ");
                  return (
                    <div
                      key={idx}
                      className="flex items-start justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-900/60 p-3"
                    >
                      <div className="min-w-0">
                        <span className="inline-block rounded-md bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                          Pilihan {idx + 1}: {cap.angle}
                        </span>
                        <p className="mt-1.5 text-xs leading-relaxed text-zinc-200">
                          {cap.text}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          copyText(capId, `${cap.text}\n\n${tagString}`)
                        }
                        className="shrink-0 inline-flex items-center gap-1 rounded-lg bg-zinc-800 px-2.5 py-1.5 text-[11px] font-medium text-zinc-200 hover:bg-zinc-700"
                      >
                        {copiedId === capId ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-400" />
                            Tersalin
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            Salin + Tag
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {agentResult.hashtags.slice(0, 5).map((tag, idx) => (
                  <span
                    key={idx}
                    className="rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300"
                  >
                    {tag.startsWith("#") ? tag : `#${tag}`}
                  </span>
                ))}
              </div>
            </div>
          )}
        </section>
      </main>

      <ApiKeyModal
        isOpen={isKeyModalOpen}
        onClose={() => setIsKeyModalOpen(false)}
        apiKey={apiKey}
        hasServerKey={hasServerKey}
        onSaveKey={handleSaveKey}
      />
    </div>
  );
}
