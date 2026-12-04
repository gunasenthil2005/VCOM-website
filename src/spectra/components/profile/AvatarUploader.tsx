"use client";

import { Camera, Loader2 } from "lucide-react";
import { useRef, useState } from "react";
import { Avatar } from "@/spectra/components/ui/Avatar";
import { useCurrentUser, type CurrentUser } from "@/spectra/context/CurrentUser";

const MAX_SIDE = 512;

/** Resize/crop to a square JPEG in the browser so uploads stay small. */
async function toSquareJpeg(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const out = Math.min(side, MAX_SIDE);
  const canvas = document.createElement("canvas");
  canvas.width = out;
  canvas.height = out;
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, out, out);
  bitmap.close();
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("encode"))), "image/jpeg", 0.88));
}

/**
 * The profile circle. Click it (or press Enter) to choose an image from your
 * computer; it's uploaded to MongoDB and shown everywhere straight away.
 */
export function AvatarUploader({ size = 96, onChanged }: { size?: number; onChanged?: () => void }) {
  const { me, setMe } = useCurrentUser();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError(null);
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return setError("Choose a JPEG, PNG or WebP image.");
    if (file.size > 15 * 1024 * 1024) return setError("That image is too large (max 15 MB before resizing).");
    setBusy(true);
    try {
      const blob = await toSquareJpeg(file);
      const res = await fetch("/api/me/avatar", {
        method: "PUT",
        credentials: "same-origin",
        headers: { "Content-Type": "image/jpeg", "X-VCOM-Request": "1" },
        body: blob,
      });
      const json = (await res.json()) as { ok: boolean; data?: { me: CurrentUser }; error?: { message: string } };
      if (!json.ok || !json.data) throw new Error(json.error?.message ?? "Upload failed.");
      setMe(json.data.me);
      onChanged?.();
    } catch (err) {
      setError((err as Error).message || "Upload failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <button
        type="button"
        onClick={() => input.current?.click()}
        disabled={busy}
        aria-label="Change profile picture"
        className="group relative rounded-full transition hover:scale-[1.03] disabled:cursor-wait"
      >
        <Avatar src={me.avatarUrl} alt={me.fullName} size={size} ring />
        <span className="absolute inset-0 grid place-items-center rounded-full bg-black/45 opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100">
          {busy ? <Loader2 className="h-6 w-6 animate-spin text-white" /> : <Camera className="h-6 w-6 text-white" />}
        </span>
        <span className="absolute -bottom-0.5 -right-0.5 grid h-8 w-8 place-items-center rounded-full bg-brand ring-2 ring-ink-900">
          <Camera className="h-4 w-4 text-white" />
        </span>
      </button>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={onPick} tabIndex={-1} />
      {error && <p role="alert" className="max-w-[12rem] text-center text-xs font-semibold text-hot-pink">{error}</p>}
    </div>
  );
}
