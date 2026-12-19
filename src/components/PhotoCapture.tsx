"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, Image as ImageIcon, RefreshCw, UserRound, X } from "lucide-react";
import { compressImage, type CompressedPhoto } from "@/lib/client";

type Props = {
  photo: CompressedPhoto | null;
  onChange: (photo: CompressedPhoto | null) => void;
  disabled?: boolean;
  allowGallery?: boolean;
};

export default function PhotoCapture({
  photo,
  onChange,
  disabled,
  allowGallery = true,
}: Props) {
  const cameraInput = useRef<HTMLInputElement>(null);
  const galleryInput = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);

  function stopCamera() {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setCameraOpen(false);
  }

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  useEffect(() => {
    if (cameraOpen && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      void videoRef.current.play().catch(() => undefined);
    }
  }, [cameraOpen]);

  async function startCamera() {
    setError(null);
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error("Camera not available.");
      }
      const media = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 1280 } },
        audio: false,
      });
      streamRef.current = media;
      setCameraOpen(true);
    } catch {
      cameraInput.current?.click();
    }
  }

  async function captureFromCamera() {
    const video = videoRef.current;
    if (!video || processing) return;
    setProcessing(true);
    setError(null);
    try {
      const width = video.videoWidth || 720;
      const height = video.videoHeight || 720;
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas is not supported.");
      ctx.drawImage(video, 0, 0, width, height);
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error("Could not capture the photo."))),
          "image/jpeg",
          0.92
        );
      });
      const compressed = await compressImage(blob);
      onChange(compressed);
      stopCamera();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not capture the photo.");
    } finally {
      setProcessing(false);
    }
  }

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
        {processing && !cameraOpen ? (
          <span className="absolute inset-0 flex items-center justify-center bg-black/60">
            <RefreshCw className="h-6 w-6 animate-spin text-bone" />
          </span>
        ) : null}
      </div>

      <div className={`grid w-full gap-2.5 ${allowGallery ? "grid-cols-2" : "grid-cols-1"}`}>
        <button
          type="button"
          disabled={disabled || processing}
          onClick={startCamera}
          className="flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl border border-plum/50 bg-plum/10 px-3 text-xs font-semibold text-plum transition-all hover:bg-plum/20 active:scale-[0.98] disabled:opacity-50 sm:flex-row sm:gap-2"
        >
          <Camera className="h-5 w-5" />
          {photo ? "Retake Photo" : "Take Photo"}
        </button>
        {allowGallery ? (
          <button
            type="button"
            disabled={disabled || processing}
            onClick={() => galleryInput.current?.click()}
            className="flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl border border-edge bg-abyss px-3 text-xs font-semibold text-mist transition-all hover:border-plum/50 hover:text-bone active:scale-[0.98] disabled:opacity-50 sm:flex-row sm:gap-2"
          >
            <ImageIcon className="h-5 w-5" />
            From Gallery
          </button>
        ) : null}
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
      {allowGallery ? (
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
      ) : null}

      {error ? <p className="text-xs text-blood">{error}</p> : null}

      {cameraOpen ? (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-between bg-black/95 p-5">
          <div className="flex w-full max-w-md items-center justify-between">
            <span className="text-xs font-semibold tracking-widest text-mist uppercase">
              Take your photo
            </span>
            <button
              type="button"
              aria-label="Close camera"
              onClick={stopCamera}
              className="rounded-full border border-white/20 p-2 text-bone transition-colors hover:border-white/50"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-white/15">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="aspect-[3/4] w-full object-cover"
            />
            {processing ? (
              <span className="absolute inset-0 flex items-center justify-center bg-black/50">
                <RefreshCw className="h-7 w-7 animate-spin text-bone" />
              </span>
            ) : null}
          </div>

          <div className="flex flex-col items-center gap-3">
            <button
              type="button"
              aria-label="Capture photo"
              disabled={processing}
              onClick={captureFromCamera}
              className="flex h-16 w-16 items-center justify-center rounded-full border-4 border-white bg-plum transition-transform active:scale-95 disabled:opacity-50"
            >
              <Camera className="h-7 w-7 text-white" />
            </button>
            <p className="text-[11px] text-mist">Center your face and tap the shutter</p>
          </div>
        </div>
      ) : null}
    </div>
  );
}
