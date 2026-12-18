"use client";

import { ImageUpIcon, LoaderCircleIcon, Trash2Icon } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { IMAGE_TYPES } from "@/config/field-types";
import { cn } from "@/lib/utils";
import { imageFileError } from "@/validators/answers";

// Uploads the image as soon as it is picked, so submitting the form only sends its name.
// value is the uploaded file's name (e.g. "1b9d…e2.png"), or undefined when there is none.
export function ImageUpload({
  id,
  value,
  onChange,
  onBusyChange,
  describedBy,
  invalid,
}: {
  id: string;
  value: string | undefined;
  onChange: (key: string | undefined) => void;
  onBusyChange: (busy: boolean) => void;
  describedBy?: string;
  invalid: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<"uploading" | "removing" | null>(null);
  const [error, setError] = useState<string>();

  const run = async (state: "uploading" | "removing", work: () => Promise<void>) => {
    setBusy(state);
    onBusyChange(true);
    setError(undefined);
    try {
      await work();
    } catch {
      setError("Something went wrong. Check your connection and try again.");
    } finally {
      setBusy(null);
      onBusyChange(false);
    }
  };

  const upload = (file: File) =>
    run("uploading", async () => {
      const problem = imageFileError(file);
      if (problem) return setError(problem);

      const body = new FormData();
      body.set("file", file);
      const response = await fetch("/api/uploads", { method: "POST", body });
      const result = (await response.json()) as { key?: string; error?: string };
      if (!response.ok || !result.key) return setError(result.error ?? "Upload failed.");
      onChange(result.key);
    });

  const remove = () =>
    run("removing", async () => {
      if (!value) return;
      // An image a saved response already uses answers 409 and stays; it is replaced on save.
      await fetch(`/api/uploads/${value}`, { method: "DELETE" });
      onChange(undefined);
      if (inputRef.current) inputRef.current.value = "";
    });

  const errorId = error ? `${id}-upload-error` : undefined;
  const describe = [describedBy, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div className="space-y-2">
      {value ? (
        <div className="flex items-center gap-4 rounded-lg border p-3">
          {/* eslint-disable-next-line @next/next/no-img-element -- served by our own route */}
          <img
            src={`/api/files/${value}`}
            alt="Uploaded image preview"
            className="size-20 shrink-0 rounded-md bg-muted object-cover"
          />
          <div className="min-w-0 flex-1 text-sm">
            <p className="font-medium">Image uploaded</p>
            <p className="text-muted-foreground">Remove it to choose a different one.</p>
          </div>
          <Button
            type="button"
            variant="outline"
            className="min-h-11 md:min-h-9"
            onClick={remove}
            disabled={busy !== null}
          >
            {busy === "removing" ? (
              <LoaderCircleIcon className="animate-spin" aria-hidden />
            ) : (
              <Trash2Icon aria-hidden />
            )}
            {busy === "removing" ? "Removing…" : "Remove"}
          </Button>
        </div>
      ) : (
        <label
          htmlFor={id}
          className={cn(
            "flex cursor-pointer flex-col items-center gap-2 rounded-lg border border-dashed p-6 text-center text-sm transition-colors hover:bg-muted/50 has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50",
            (invalid || error) && "border-destructive",
            busy && "pointer-events-none opacity-70",
          )}
        >
          {busy === "uploading" ? (
            <LoaderCircleIcon className="size-6 animate-spin text-muted-foreground" aria-hidden />
          ) : (
            <ImageUpIcon className="size-6 text-muted-foreground" aria-hidden />
          )}
          <span className="font-medium">
            {busy === "uploading" ? "Uploading…" : "Choose an image"}
          </span>
          <span className="text-muted-foreground">PNG, JPG or WEBP, up to 2 MB</span>
          <input
            ref={inputRef}
            id={id}
            type="file"
            accept={IMAGE_TYPES.join(",")}
            className="sr-only"
            disabled={busy !== null}
            aria-describedby={describe}
            aria-invalid={invalid || Boolean(error) || undefined}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) upload(file);
              e.target.value = ""; // picking the same file again still triggers onChange
            }}
          />
        </label>
      )}
      {error && (
        <p id={errorId} role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
