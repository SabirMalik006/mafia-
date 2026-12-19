"use client";

import { useRef, useState } from "react";
import { Camera, Image as ImageIcon, RefreshCw, UserRound } from "lucide-react";
import { compressImage, type CompressedPhoto } from "@/lib/client";

type Props = {
  photo: CompressedPhoto | null;
  onChange: (photo: CompressedPhoto | null) => void;
  disabled?: boolean;
};

export default function PhotoCapture({ photo, onChange, disabled }: Props) {
  const cameraInput = useRef<HTMLInputElement>(null);
  const galleryInput = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setError(null);
    setProcessing(true);
    try {
      const compressed = await compressImage(file);
      onChange(compressed);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not read the photo.");
      onChange(null);
    } finally {
      setProcessing(false);
    }
  }

  return (
    <div className="flex flex-col items-center gap-4">
      <div
        className={`relative h-36 w-36 overflow-hidden rounded-full border-2 ${
          photo ? "border-plum/60" : "border-dashed border-edge"
        } bg-abyss`}
      >
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={photo.dataUrl}
            alt="Your photo preview"
            className="h-full w-full object-cover"
          />
        ) : (
          <span className="flex h-full w-full flex-col items-center justify-center gap-2 text-mist">
            <UserRound className="h-10 w-10" />
            <span className="text-[10px] tracking-widest uppercase">No photo</span>
          </span>
        )}
        {processing ? (
          <span className="absolute inset-0 flex items-center justify-center bg-black/60">
            <RefreshCw className="h-6 w-6 animate-spin text-bone" />
          </span>
        ) : null}
      </div>

      <div className="grid w-full grid-cols-2 gap-2.5">
        <button
          type="button"
          disabled={disabled || processing}
          onClick={() => cameraInput.current?.click()}
          className="flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl border border-plum/50 bg-plum/10 px-3 text-xs font-semibold text-plum transition-all hover:bg-plum/20 active:scale-[0.98] disabled:opacity-50"
        >
          <Camera className="h-5 w-5" />
          {photo ? "Retake Photo" : "Take Photo"}
        </button>
        <button
          type="button"
          disabled={disabled || processing}
          onClick={() => galleryInput.current?.click()}
          className="flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl border border-edge bg-abyss px-3 text-xs font-semibold text-mist transition-all hover:border-plum/50 hover:text-bone active:scale-[0.98] disabled:opacity-50"
        >
          <ImageIcon className="h-5 w-5" />
          From Gallery
        </button>
      </div>

      <input
        ref={cameraInput}
        type="file"
        accept="image/*"
        capture="user"
        className="hidden"
        onChange={(e) => {
          handleFile(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <input
        ref={galleryInput}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          handleFile(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      {error ? <p className="text-xs text-blood">{error}</p> : null}
    </div>
  );
}
