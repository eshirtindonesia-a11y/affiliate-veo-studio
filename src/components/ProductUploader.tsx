"use client";

import { useRef, useState } from "react";
import { UploadCloud, Image as ImageIcon, Trash2 } from "lucide-react";

interface ProductUploaderProps {
  imagePreview: string | null;
  onImageSelect: (base64: string, mimeType: string, previewUrl: string) => void;
  onClear: () => void;
}

export function ProductUploader({
  imagePreview,
  onImageSelect,
  onClear,
}: ProductUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = (file: File) => {
    setError(null);
    if (!file.type.startsWith("image/")) {
      setError("Mohon unggah file gambar (JPG, PNG, atau WebP).");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError("Ukuran gambar maksimal 10 MB.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const base64 = dataUrl.split(",")[1];
      if (base64) {
        onImageSelect(base64, file.type, dataUrl);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between">
        <label className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
          Foto Produk <span className="text-rose-400">[WAJIB]</span>
        </label>
        {imagePreview && (
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center gap-1 text-[11px] text-zinc-400 hover:text-rose-400"
          >
            <Trash2 className="h-3 w-3" />
            Hapus
          </button>
        )}
      </div>

      {imagePreview ? (
        <div className="group relative overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/60">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imagePreview}
            alt="Preview produk"
            className="h-52 w-full object-contain bg-zinc-950/60 p-2"
          />
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-900/90 px-3 py-1.5 text-xs font-medium text-zinc-200 backdrop-blur hover:bg-zinc-800"
          >
            <ImageIcon className="h-3.5 w-3.5" />
            Ganti Foto
          </button>
        </div>
      ) : (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            const file = e.dataTransfer.files?.[0];
            if (file) handleFile(file);
          }}
          onClick={() => inputRef.current?.click()}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-8 text-center transition-colors ${
            isDragging
              ? "border-emerald-400 bg-emerald-500/10"
              : "border-zinc-800 bg-zinc-900/40 hover:border-zinc-700 hover:bg-zinc-900/70"
          }`}
        >
          <div className="mb-2.5 flex h-11 w-11 items-center justify-center rounded-2xl bg-zinc-800/80 text-emerald-400">
            <UploadCloud className="h-5 w-5" />
          </div>
          <p className="text-sm font-medium text-zinc-200">
            Klik atau seret foto produk ke sini
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            JPG, PNG, WebP (maks. 10 MB) — label produk terlihat jelas
          </p>
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFile(file);
          e.target.value = "";
        }}
      />

      {error && <p className="mt-1.5 text-xs text-rose-400">{error}</p>}
    </div>
  );
}
