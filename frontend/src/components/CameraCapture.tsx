"use client";

import Image from "next/image";
import React, { useEffect, useState } from "react";

interface CameraCaptureProps {
  onImageSelected: (file: File | null) => void;
}

export default function CameraCapture({ onImageSelected }: CameraCaptureProps) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [previewFile, setPreviewFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);

  useEffect(() => {
    if (!previewFile) {
      setPreviewUrl(null);
      return;
    }

    const url = URL.createObjectURL(previewFile);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [previewFile]);

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = e.target.files?.[0];
    if (!selected) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(selected.type)) {
      setFileError("Choose a JPEG, PNG, or WebP image.");
      setPreviewFile(null);
      setFileName(null);
      onImageSelected(null);
      e.target.value = "";
      return;
    }
    if (selected.size > 5 * 1024 * 1024) {
      setFileError("This image is over 5 MB. Choose a smaller photo.");
      setPreviewFile(null);
      setFileName(null);
      onImageSelected(null);
      e.target.value = "";
      return;
    }
    setFileError(null);
    setPreviewFile(selected);
    setFileName(selected.name);
    onImageSelected(selected);
  }

  return (
    <div className="rounded-2xl border-2 border-dashed border-[#E5E7EB] bg-white p-6 text-center transition hover:border-[#FF5A1F]/50">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FF5A1F]/10 text-[#FF5A1F]">
        <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M3 7h4l2-2h6l2 2h4v12H3V7zm9 3a3.5 3.5 0 100 7 3.5 3.5 0 000-7z"
          />
        </svg>
      </div>

      <p className="mt-3 text-base font-semibold text-[#111827]">
        Snap a Meal, Produce, Kitchen Counter, or Label
      </p>
      <p className="mt-1 text-xs text-[#6B7280]">
        JPEG, PNG, or WebP up to 5 MB • GPS & camera EXIF data stripped automatically
      </p>

      <label className="mt-4 inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-5 py-2.5 text-sm font-semibold text-[#111827] transition hover:bg-gray-100 focus-within:ring-2 focus-within:ring-[#FF5A1F]">
        {fileName ? "Change Photo" : "Choose or Capture Photo"}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          capture="environment"
          onChange={handleChange}
          className="sr-only"
        />
      </label>

      {fileError && <p role="alert" className="mt-3 text-sm font-medium text-rose-700">{fileError}</p>}

      {previewUrl && (
        <div className="mt-5 flex flex-col items-center">
          <div className="relative h-64 w-full">
            <Image
              src={previewUrl}
              alt="Selected food scan preview"
              fill
              sizes="(max-width: 640px) 100vw, 512px"
              unoptimized
              className="rounded-2xl border border-[#E5E7EB] object-contain shadow-sm"
            />
          </div>
          {fileName && <p className="mt-2 text-xs text-[#6B7280]">{fileName}</p>}
        </div>
      )}
    </div>
  );
}
