"use client";

import { CheckCircle2, Loader2, Circle, Eye, Image as ImageIcon, Film } from "lucide-react";

export type StepState = "idle" | "running" | "done" | "skipped" | "error";

interface AgentPipelineBarProps {
  visionState: StepState;
  imagePromptState: StepState;
  videoPromptState: StepState;
}

const STEPS = [
  { key: "vision", label: "Vision Analyzer", icon: Eye },
  { key: "imagePrompt", label: "Prompt Gambar", icon: ImageIcon },
  { key: "videoPrompt", label: "Prompt Video 10s (Tanpa Dialog)", icon: Film },
] as const;

export function AgentPipelineBar({
  visionState,
  imagePromptState,
  videoPromptState,
}: AgentPipelineBarProps) {
  const states: Record<string, StepState> = {
    vision: visionState,
    imagePrompt: imagePromptState,
    videoPrompt: videoPromptState,
  };

  return (
    <div className="grid grid-cols-1 gap-2 rounded-2xl border border-zinc-800/90 bg-zinc-950/80 p-3 sm:grid-cols-3">
      {STEPS.map((step) => {
        const state = states[step.key];
        const Icon = step.icon;

        return (
          <div
            key={step.key}
            className={`flex items-center gap-2.5 rounded-xl border px-3 py-2 text-xs transition-colors ${
              state === "running"
                ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-300"
                : state === "done"
                  ? "border-emerald-500/25 bg-zinc-900/80 text-zinc-100"
                  : state === "error"
                    ? "border-rose-500/40 bg-rose-500/10 text-rose-300"
                    : "border-zinc-800/70 bg-zinc-900/30 text-zinc-500"
            }`}
          >
            {state === "running" ? (
              <Loader2 className="h-4 w-4 shrink-0 animate-spin text-emerald-400" />
            ) : state === "done" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            ) : state === "skipped" ? (
              <Circle className="h-4 w-4 shrink-0 text-zinc-600" />
            ) : (
              <Icon className="h-4 w-4 shrink-0" />
            )}
            <div className="min-w-0">
              <div className="truncate font-medium">{step.label}</div>
              <div className="text-[10px] opacity-75">
                {state === "idle" && "Menunggu"}
                {state === "running" && "Memproses..."}
                {state === "done" && "3 Pilihan Siap"}
                {state === "skipped" && "Tidak Dipilih"}
                {state === "error" && "Gagal"}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
