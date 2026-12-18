"use client";

import { useState, type FormEvent } from "react";
import type { PhotoUploadResponse } from "@rouge/shared-types";

export default function UploadPage() {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [photoId, setPhotoId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  function onFileChange(next: File | null) {
    setFile(next);
    setPhotoId(null);
    setError(null);
    setPreviewUrl((current) => {
      if (current) URL.revokeObjectURL(current);
      return next ? URL.createObjectURL(next) : null;
    });
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file) {
      setError("Choose an image first.");
      return;
    }

    setIsUploading(true);
    setError(null);

    try {
      const body = new FormData();
      body.append("file", file);

      const response = await fetch("/api/photos", {
        method: "POST",
        body,
      });

      const payload = (await response.json()) as PhotoUploadResponse & {
        error?: string;
      };

      if (!response.ok) {
        throw new Error(payload.error ?? "Upload failed");
      }

      setPhotoId(payload.id);
      setPreviewUrl(payload.photo.url);
      window.location.href = `/photos/${payload.id}`;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setIsUploading(false);
    }
  }

  return (
    <main style={{ maxWidth: 480, margin: "2rem auto", padding: "0 1rem" }}>
      <h1>Upload photo</h1>
      <p>JPEG, PNG, or WebP. Max 10 MB.</p>

      <form onSubmit={onSubmit}>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(event) => onFileChange(event.target.files?.[0] ?? null)}
        />
        <div style={{ marginTop: "1rem" }}>
          <button type="submit" disabled={!file || isUploading}>
            {isUploading ? "Uploading…" : "Upload"}
          </button>
        </div>
      </form>

      {error ? (
        <p role="alert" style={{ color: "#b00020", marginTop: "1rem" }}>
          {error}
        </p>
      ) : null}

      {photoId ? (
        <p style={{ marginTop: "1rem" }}>
          Photo ID: <code>{photoId}</code>{" "}
          <a href={`/photos/${photoId}`}>Open analysis</a>
        </p>
      ) : null}

      {previewUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={previewUrl}
          alt="Upload preview"
          style={{
            display: "block",
            marginTop: "1.5rem",
            maxWidth: "100%",
            height: "auto",
          }}
        />
      ) : null}
    </main>
  );
}
