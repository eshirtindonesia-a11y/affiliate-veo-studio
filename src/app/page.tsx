"use client";

import { useEffect, useRef, useState } from "react";
import {
  Sparkles,
  Settings,
  Copy,
  Check,
  Film,
  FileText,
  MessageSquareText,
  Loader2,
  Play,
  Download,
  AlertCircle,
  Wand2,
  Smartphone,
} from "lucide-react";
import { SCENE_PRESETS } from "@/lib/presets";
import {
  AgentResult,
  AspectRatioOption,
  BriefInput,
  OutputMode,
} from "@/lib/types";
import { ApiKeyModal } from "@/components/ApiKeyModal";
import { ProductUploader } from "@/components/ProductUploader";
import { AgentPipelineBar, StepState } from "@/components/AgentPipelineBar";

type OutputTab = "prompt" | "scripts" | "video";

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
    visualStyle: defaultPreset.visualStyle,
    backgroundSetting: defaultPreset.backgroundSetting,
    handAndModel: defaultPreset.handAndModel,
    motionAction: defaultPreset.motionAction,
    aspectRatio: "9:16",
    outputMode: "MASTER_PROMPT_ONLY",
    geminiModel: "gemini-2.5-flash",
    veoModel: "veo-2.0-generate-001",
    useProductImageForVeo: true,
  });

  const [isRunning, setIsRunning] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [agentResult, setAgentResult] = useState<AgentResult | null>(null);
  const [activeTab, setActiveTab] = useState<OutputTab>("prompt");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [visionState, setVisionState] = useState<StepState>("idle");
  const [promptState, setPromptState] = useState<StepState>("idle");
  const [scriptState, setScriptState] = useState<StepState>("idle");
  const [veoState, setVeoState] = useState<StepState>("idle");

  const [veoStatusText, setVeoStatusText] = useState<string>("");
  const [videoBlobUrl, setVideoBlobUrl] = useState<string | null>(null);
  const pollAbortRef = useRef<boolean>(false);

  useEffect(() => {
    const saved = window.localStorage.getItem("affiliate_veo_api_key") || "";
    if (saved) setApiKey(saved);

    fetch("/api/health")
      .then((r) => r.json())
      .then((d) => setHasServerKey(Boolean(d?.hasServerKey)))
      .catch(() => {});

    return () => {
      pollAbortRef.current = true;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (videoBlobUrl) URL.revokeObjectURL(videoBlobUrl);
    };
  }, [videoBlobUrl]);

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

  const authHeaders = (): Record<string, string> => {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (apiKey.trim()) {
      headers["x-gemini-api-key"] = apiKey.trim();
    }
    return headers;
  };

  const renderVeoVideo = async (masterPromptText: string) => {
    setVeoState("running");
    setActiveTab("video");
    setVeoStatusText("Mengirim tugas ke Google Veo...");
    pollAbortRef.current = false;

    if (videoBlobUrl) {
      URL.revokeObjectURL(videoBlobUrl);
      setVideoBlobUrl(null);
    }

    try {
      const genRes = await fetch("/api/veo/generate", {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({
          prompt: masterPromptText,
          aspectRatio: brief.aspectRatio,
          veoModel: brief.veoModel,
          ...(brief.useProductImageForVeo && imageBase64 && imageMimeType
            ? { imageBase64, imageMimeType }
            : {}),
        }),
      });

      const genData = await genRes.json();
      if (!genRes.ok) {
        throw new Error(genData?.error || "Gagal memulai Veo.");
      }

      let operation = genData.operation;
      let attempts = 0;

      while (!operation.done && !pollAbortRef.current) {
        attempts += 1;
        setVeoStatusText(
          `Merender video realistis ${brief.aspectRatio} di Google Veo... (cek #${attempts})`
        );
        await new Promise((r) => setTimeout(r, 8000));
        if (pollAbortRef.current) return;

        const statusRes = await fetch("/api/veo/status", {
          method: "POST",
          headers: authHeaders(),
          body: JSON.stringify({ operation }),
        });
        const statusData = await statusRes.json();
        if (!statusRes.ok) {
          throw new Error(statusData?.error || "Gagal mengecek status Veo.");
        }
        if (statusData.error) {
          throw new Error(`Veo Error: ${statusData.error}`);
        }
        operation = statusData.operation;

        if (statusData.done) {
          const uri: string | null = statusData.videoUri;
          if (!uri) {
            throw new Error(
              "Veo selesai namun tidak mengembalikan URI video (kemungkinan terfilter safety)."
            );
          }

          setVeoStatusText("Mengunduh hasil video MP4...");
          const dlHeaders: Record<string, string> = {};
          if (apiKey.trim()) {
            dlHeaders["x-gemini-api-key"] = apiKey.trim();
          }
          const dlRes = await fetch(
            `/api/veo/download?uri=${encodeURIComponent(uri)}`,
            { headers: dlHeaders }
          );
          if (!dlRes.ok) {
            throw new Error("Gagal mengunduh file video dari Google Veo.");
          }
          const blob = await dlRes.blob();
          const url = URL.createObjectURL(blob);
          setVideoBlobUrl(url);
          setVeoState("done");
          setVeoStatusText("Video Veo siap diputar & diunduh!");
          return;
        }
      }
    } catch (err) {
      setVeoState("error");
      const msg =
        err instanceof Error ? err.message : "Gagal merender video Veo.";
      setErrorMsg(msg);
      setVeoStatusText("");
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

    setIsRunning(true);
    setVisionState("running");
    setPromptState("running");
    setScriptState("running");
    setVeoState(
      brief.outputMode === "GENERATE_VEO_VIDEO" ? "idle" : "skipped"
    );

    try {
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: authHeaders(),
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
      setPromptState("done");
      setScriptState("done");
      setActiveTab("prompt");

      if (brief.outputMode === "GENERATE_VEO_VIDEO") {
        await renderVeoVideo(result.masterPrompt);
      }
    } catch (err) {
      setVisionState("error");
      setPromptState("error");
      setScriptState("error");
      setErrorMsg(
        err instanceof Error ? err.message : "Terjadi kesalahan saat memproses."
      );
    } finally {
      setIsRunning(false);
    }
  };

  const keyReady = hasServerKey || Boolean(apiKey.trim());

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
                AffiliateVeo Studio
              </h1>
              <p className="text-[11px] text-zinc-400">
                AI Agent Video Affiliate TikTok Realistis • Google Gemini & Veo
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
                  Keunggulan Utama (Opsional)
                </label>
                <input
                  type="text"
                  value={brief.productNotes}
                  onChange={(e) =>
                    setBrief({ ...brief, productNotes: e.target.value })
                  }
                  placeholder="Misal: Cepat meresap, BPOM..."
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900/70 px-3 py-2 text-xs text-zinc-100 placeholder-zinc-500 focus:border-emerald-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Presets */}
            <div className="mt-5">
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-zinc-300">
                Preset Skenario TikTok Indonesia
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

            {/* Detailed Prompt Parameters */}
            <div className="mt-5 space-y-3.5">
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
                  Aksi / Gerakan Produk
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

            {/* Output Mode & Ratio */}
            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">
                  Rasio Video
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
                  Perintah Output
                </label>
                <select
                  value={brief.outputMode}
                  onChange={(e) =>
                    setBrief({
                      ...brief,
                      outputMode: e.target.value as OutputMode,
                    })
                  }
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-100 focus:border-emerald-500 focus:outline-none"
                >
                  <option value="MASTER_PROMPT_ONLY">
                    Hanya Teks Master Prompt (Tanpa Render)
                  </option>
                  <option value="GENERATE_VEO_VIDEO">
                    Master Prompt + Generate Video Veo
                  </option>
                </select>
              </div>
            </div>

            {/* Model Config */}
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] text-zinc-400">
                  Model Agent Gemini
                </label>
                <select
                  value={brief.geminiModel}
                  onChange={(e) =>
                    setBrief({ ...brief, geminiModel: e.target.value })
                  }
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-200 focus:border-emerald-500 focus:outline-none"
                >
                  <option value="gemini-2.5-flash">gemini-2.5-flash</option>
                  <option value="gemini-2.5-pro">gemini-2.5-pro</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-[11px] text-zinc-400">
                  Model Video Google Veo
                </label>
                <select
                  value={brief.veoModel}
                  onChange={(e) =>
                    setBrief({ ...brief, veoModel: e.target.value })
                  }
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-200 focus:border-emerald-500 focus:outline-none"
                >
                  <option value="veo-2.0-generate-001">
                    veo-2.0-generate-001
                  </option>
                  <option value="veo-3.0-generate-preview">
                    veo-3.0-generate-preview
                  </option>
                  <option value="veo-3.0-fast-generate-preview">
                    veo-3.0-fast-generate-preview
                  </option>
                </select>
              </div>
            </div>

            {brief.outputMode === "GENERATE_VEO_VIDEO" && (
              <label className="mt-3 flex items-center gap-2 text-xs text-zinc-300">
                <input
                  type="checkbox"
                  checked={brief.useProductImageForVeo}
                  onChange={(e) =>
                    setBrief({
                      ...brief,
                      useProductImageForVeo: e.target.checked,
                    })
                  }
                  className="h-4 w-4 rounded border-zinc-700 bg-zinc-900 accent-emerald-500"
                />
                Sertakan foto produk sebagai referensi Image-to-Video Veo
              </label>
            )}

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
                  Agent Sedang Bekerja...
                </>
              ) : (
                <>
                  <Wand2 className="h-4 w-4" />
                  {brief.outputMode === "MASTER_PROMPT_ONLY"
                    ? "Jalankan Agent (Buat Master Prompt)"
                    : "Jalankan Agent & Render Video Veo"}
                </>
              )}
            </button>
          </div>
        </section>

        {/* Right Panel: Pipeline & Results */}
        <section className="space-y-4 lg:col-span-7">
          <AgentPipelineBar
            visionState={visionState}
            promptState={promptState}
            scriptState={scriptState}
            veoState={veoState}
          />

          {/* Output Tabs */}
          <div className="rounded-2xl border border-zinc-800/90 bg-zinc-950/70 shadow-xl">
            <div className="flex border-b border-zinc-800 px-3 pt-2">
              <button
                type="button"
                onClick={() => setActiveTab("prompt")}
                className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-xs font-medium transition-colors ${
                  activeTab === "prompt"
                    ? "border-emerald-400 text-emerald-300"
                    : "border-transparent text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <FileText className="h-3.5 w-3.5" />
                Master Prompt
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("scripts")}
                className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-xs font-medium transition-colors ${
                  activeTab === "scripts"
                    ? "border-emerald-400 text-emerald-300"
                    : "border-transparent text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <MessageSquareText className="h-3.5 w-3.5" />
                Skrip TikTok Affiliate
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("video")}
                className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-xs font-medium transition-colors ${
                  activeTab === "video"
                    ? "border-emerald-400 text-emerald-300"
                    : "border-transparent text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <Film className="h-3.5 w-3.5" />
                Video Veo ({brief.aspectRatio})
              </button>
            </div>

            <div className="p-5">
              {!agentResult ? (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-900 text-zinc-500">
                    <Smartphone className="h-6 w-6" />
                  </div>
                  <p className="text-sm font-medium text-zinc-300">
                    Belum ada hasil dari AI Agent
                  </p>
                  <p className="mt-1 max-w-md text-xs text-zinc-500">
                    Unggah foto produk di panel kiri, pilih atau sesuaikan
                    skenario realistis, lalu klik tombol Jalankan Agent.
                  </p>
                </div>
              ) : (
                <>
                  {/* TAB 1: MASTER PROMPT */}
                  {activeTab === "prompt" && (
                    <div className="space-y-4">
                      {/* Master Prompt Box */}
                      <div className="rounded-xl border border-emerald-500/30 bg-zinc-900/70 p-4">
                        <div className="mb-2 flex items-center justify-between">
                          <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                            Master Prompt (Siap Pakai untuk Veo / Flow / Kling)
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              copyText("master", agentResult.masterPrompt)
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-800 px-2.5 py-1 text-xs font-medium text-zinc-200 hover:bg-zinc-700"
                          >
                            {copiedId === "master" ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-emerald-400" />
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
                        <p className="whitespace-pre-wrap font-mono text-xs leading-relaxed text-zinc-100">
                          {agentResult.masterPrompt}
                        </p>
                      </div>

                      {/* Quick Action to Render with Veo */}
                      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-900/40 px-4 py-3">
                        <div className="text-xs text-zinc-300">
                          Ingin langsung merender Master Prompt ini menjadi
                          video {brief.aspectRatio} via Google Veo?
                        </div>
                        <button
                          type="button"
                          disabled={veoState === "running"}
                          onClick={() =>
                            renderVeoVideo(agentResult.masterPrompt)
                          }
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-zinc-950 hover:bg-emerald-400 disabled:opacity-50"
                        >
                          <Play className="h-3.5 w-3.5" />
                          Render Video Veo
                        </button>
                      </div>

                      {/* Summary & Camera Notes */}
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-3.5">
                          <div className="mb-1 text-xs font-semibold text-zinc-200">
                            Ringkasan Adegan (ID)
                          </div>
                          <p className="text-xs leading-relaxed text-zinc-400">
                            {agentResult.masterPromptIndonesianSummary}
                          </p>
                        </div>

                        <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-3.5">
                          <div className="mb-1 text-xs font-semibold text-zinc-200">
                            Kamera & Pencahayaan
                          </div>
                          <p className="text-xs leading-relaxed text-zinc-400">
                            {agentResult.cameraAndLightingNotes}
                          </p>
                        </div>
                      </div>

                      {/* Negative Prompt */}
                      <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-3.5">
                        <div className="mb-1 flex items-center justify-between">
                          <span className="text-xs font-semibold text-zinc-300">
                            Negative Prompt (Hindari Efek AI/CGI)
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              copyText("neg", agentResult.negativePrompt)
                            }
                            className="text-[11px] text-zinc-400 hover:text-zinc-200"
                          >
                            {copiedId === "neg" ? "Tersalin" : "Salin"}
                          </button>
                        </div>
                        <p className="font-mono text-[11px] text-zinc-400">
                          {agentResult.negativePrompt}
                        </p>
                      </div>

                      {/* Vision Analysis */}
                      <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-3.5">
                        <div className="mb-2 text-xs font-semibold text-zinc-200">
                          Hasil Analisis Vision Produk
                        </div>
                        <div className="grid grid-cols-1 gap-2 text-xs text-zinc-400 sm:grid-cols-2">
                          <div>
                            <span className="text-zinc-500">Kategori:</span>{" "}
                            {agentResult.productAnalysis.productType}
                          </div>
                          <div>
                            <span className="text-zinc-500">Brand/Label:</span>{" "}
                            {agentResult.productAnalysis.brandAndLabel}
                          </div>
                          <div>
                            <span className="text-zinc-500">Warna/Bahan:</span>{" "}
                            {agentResult.productAnalysis.colorsAndMaterial}
                          </div>
                          <div>
                            <span className="text-zinc-500">Proporsi:</span>{" "}
                            {agentResult.productAnalysis.sizeAndGrip}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* TAB 2: TIKTOK SCRIPTS */}
                  {activeTab === "scripts" && (
                    <div className="space-y-4">
                      {agentResult.tiktokScripts.map((script, idx) => (
                        <div
                          key={idx}
                          className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4"
                        >
                          <div className="mb-2 flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="rounded-lg bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
                                Variasi {idx + 1}: {script.angle}
                              </span>
                              <span className="text-[11px] text-zinc-500">
                                ~{script.estimatedDuration}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                copyText(
                                  `script-${idx}`,
                                  `${script.hook}\n\n${script.body}\n\n${script.cta}`
                                )
                              }
                              className="inline-flex items-center gap-1 text-xs text-zinc-400 hover:text-zinc-200"
                            >
                              {copiedId === `script-${idx}` ? (
                                <>
                                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                                  Tersalin
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3.5 w-3.5" />
                                  Salin
                                </>
                              )}
                            </button>
                          </div>

                          <div className="space-y-2 text-xs leading-relaxed">
                            <div>
                              <span className="font-semibold text-amber-300">
                                Hook (0-3 dtk):{" "}
                              </span>
                              <span className="text-zinc-100">
                                {script.hook}
                              </span>
                            </div>
                            <div>
                              <span className="font-semibold text-sky-300">
                                Body:{" "}
                              </span>
                              <span className="text-zinc-200">
                                {script.body}
                              </span>
                            </div>
                            <div>
                              <span className="font-semibold text-emerald-300">
                                CTA:{" "}
                              </span>
                              <span className="text-zinc-100">
                                {script.cta}
                              </span>
                            </div>
                          </div>

                          {script.onScreenText.length > 0 && (
                            <div className="mt-3 flex flex-wrap gap-1.5">
                              {script.onScreenText.map((txt, tIdx) => (
                                <span
                                  key={tIdx}
                                  className="rounded-md border border-zinc-700 bg-zinc-950 px-2 py-0.5 text-[11px] text-zinc-300"
                                >
                                  Teks Layar: {txt}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}

                      <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 text-xs">
                        <div className="mb-1 flex items-center justify-between">
                          <span className="font-semibold text-zinc-200">
                            Caption & Hashtag TikTok
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              copyText(
                                "caption",
                                `${agentResult.caption}\n\n${agentResult.hashtags.join(" ")}`
                              )
                            }
                            className="text-zinc-400 hover:text-zinc-200"
                          >
                            {copiedId === "caption" ? "Tersalin" : "Salin"}
                          </button>
                        </div>
                        <p className="text-zinc-300">{agentResult.caption}</p>
                        <p className="mt-2 text-emerald-400">
                          {agentResult.hashtags.join(" ")}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* TAB 3: VIDEO VEO */}
                  {activeTab === "video" && (
                    <div className="flex flex-col items-center justify-center py-4">
                      {veoState === "running" && (
                        <div className="flex flex-col items-center py-12 text-center">
                          <Loader2 className="h-8 w-8 animate-spin text-emerald-400" />
                          <p className="mt-3 text-sm font-medium text-zinc-200">
                            {veoStatusText || "Merender video di Google Veo..."}
                          </p>
                          <p className="mt-1 text-xs text-zinc-500">
                            Proses ini biasanya memakan waktu 30-90 detik.
                          </p>
                        </div>
                      )}

                      {veoState !== "running" && videoBlobUrl && (
                        <div className="flex flex-col items-center gap-4">
                          <div
                            className={`overflow-hidden rounded-3xl border-4 border-zinc-800 bg-black shadow-2xl ${
                              brief.aspectRatio === "9:16"
                                ? "w-[270px] aspect-[9/16]"
                                : "w-full max-w-lg aspect-video"
                            }`}
                          >
                            <video
                              src={videoBlobUrl}
                              controls
                              autoPlay
                              loop
                              playsInline
                              className="h-full w-full object-cover"
                            />
                          </div>

                          <a
                            href={videoBlobUrl}
                            download="tiktok-affiliate-veo.mp4"
                            className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-semibold text-zinc-950 hover:bg-emerald-400"
                          >
                            <Download className="h-4 w-4" />
                            Unduh Video MP4
                          </a>
                        </div>
                      )}

                      {veoState !== "running" && !videoBlobUrl && (
                        <div className="flex flex-col items-center py-12 text-center">
                          <Film className="h-8 w-8 text-zinc-600" />
                          <p className="mt-2 text-sm text-zinc-300">
                            Video Veo belum dirender
                          </p>
                          <p className="mt-1 max-w-sm text-xs text-zinc-500">
                            Saat ini Anda menggunakan mode{" "}
                            <span className="text-zinc-300">
                              Hanya Teks Master Prompt
                            </span>
                            . Klik tombol di bawah jika ingin langsung merender
                            Master Prompt ke Google Veo.
                          </p>
                          <button
                            type="button"
                            onClick={() =>
                              renderVeoVideo(agentResult.masterPrompt)
                            }
                            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-emerald-400"
                          >
                            <Play className="h-3.5 w-3.5" />
                            Render Video Veo Sekarang
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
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
