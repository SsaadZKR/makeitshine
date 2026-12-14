"use client";

import * as React from "react";
import { ImagePlus, Lock, LockOpen, ShieldCheck, Trash2 } from "lucide-react";
import { toast } from "sonner";

import {
  createVaultAction,
  deleteVisionPhotoAction,
  saveGoalsAction,
  saveVisionPhotoAction,
} from "@/app/actions/goals";
import { useLanguage } from "@/components/language-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  decryptBytes,
  decryptText,
  deriveKey,
  encryptBytes,
  encryptText,
  newSalt,
} from "@/lib/crypto";
import type { GoalVault, PrivateGoalRow, VisionPhotoRow } from "@/lib/types";

const VERIFIER = "verified";
const now = new Date();
const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
const currentYear = String(now.getFullYear());

type Photo = { id: string; url: string };

async function compressImage(file: File) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas is not available.");
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.72));
  if (!blob) throw new Error("Could not process that image.");
  return new Uint8Array(await blob.arrayBuffer());
}

export function PrivateGoals({
  vault,
  goalRows,
  photoRows,
  demo,
}: {
  vault: GoalVault | null;
  goalRows: PrivateGoalRow[];
  photoRows: VisionPhotoRow[];
  demo: boolean;
}) {
  const { t } = useLanguage();
  const [activeVault, setActiveVault] = React.useState(vault);
  const [key, setKey] = React.useState<CryptoKey | null>(null);
  const [passphrase, setPassphrase] = React.useState("");
  const [confirm, setConfirm] = React.useState("");
  const [error, setError] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [monthText, setMonthText] = React.useState("");
  const [yearText, setYearText] = React.useState("");
  const [selectedMonth, setSelectedMonth] = React.useState(currentMonth);
  const [photos, setPhotos] = React.useState<Photo[]>([]);
  const urls = React.useRef<string[]>([]);

  React.useEffect(() => () => urls.current.forEach((url) => URL.revokeObjectURL(url)), []);

  function releasePhotos() {
    urls.current.forEach((url) => URL.revokeObjectURL(url));
    urls.current = [];
    setPhotos([]);
  }

  async function loadContent(unlockKey: CryptoKey) {
    for (const [scope, period, setter] of [
      ["month", currentMonth, setMonthText],
      ["year", currentYear, setYearText],
    ] as const) {
      const row = goalRows.find((item) => item.scope === scope && item.period === period);
      if (row) {
        try {
          const value = await decryptText(unlockKey, row.iv, row.ciphertext);
          const list = JSON.parse(value) as string[];
          setter(list.join("\n"));
        } catch {
          setter("");
        }
      }
    }
    await loadPhotos(unlockKey, selectedMonth);
  }

  async function loadPhotos(unlockKey: CryptoKey, month: string) {
    urls.current.forEach((url) => URL.revokeObjectURL(url));
    urls.current = [];
    const result: Photo[] = [];
    for (const row of photoRows.filter((item) => item.month_key === month)) {
      try {
        const bytes = await decryptBytes(unlockKey, row.iv, row.ciphertext);
        const url = URL.createObjectURL(new Blob([bytes], { type: "image/jpeg" }));
        urls.current.push(url);
        result.push({ id: row.id, url });
      } catch {
        // A photo that cannot be decrypted is simply not shown.
      }
    }
    setPhotos(result);
  }

  async function setup() {
    setError("");
    if (passphrase.length < 8) {
      setError("Use at least 8 characters.");
      return;
    }
    if (passphrase !== confirm) {
      setError("The passphrases don't match.");
      return;
    }
    setBusy(true);
    try {
      const salt = newSalt();
      const derived = await deriveKey(passphrase, salt);
      const verifier = await encryptText(derived, VERIFIER);
      const result = await createVaultAction(salt, verifier.ciphertext, verifier.iv);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setActiveVault({
        user_id: "",
        salt,
        verifier: verifier.ciphertext,
        iv: verifier.iv,
        created_at: "",
      });
      setKey(derived);
      setPassphrase("");
      setConfirm("");
      toast.success(result.message ?? t("goals.createVault"));
    } catch {
      setError("Could not create your vault in this browser.");
    } finally {
      setBusy(false);
    }
  }

  async function unlock() {
    if (!activeVault) return;
    setError("");
    setBusy(true);
    try {
      const derived = await deriveKey(passphrase, activeVault.salt);
      const value = await decryptText(derived, activeVault.iv, activeVault.verifier);
      if (value !== VERIFIER) throw new Error("wrong");
      setKey(derived);
      setPassphrase("");
      await loadContent(derived);
    } catch {
      setError(t("goals.wrongPassphrase"));
    } finally {
      setBusy(false);
    }
  }

  async function save(scope: "month" | "year") {
    if (!key) return;
    setBusy(true);
    try {
      const text = scope === "month" ? monthText : yearText;
      const goals = text
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean);
      const encrypted = await encryptText(key, JSON.stringify(goals));
      const result = await saveGoalsAction(scope, scope === "month" ? currentMonth : currentYear, encrypted.iv, encrypted.ciphertext);
      if (result.ok) toast.success(result.message ?? t("goals.save"));
      else toast.error(result.error);
    } finally {
      setBusy(false);
    }
  }

  async function upload(file: File | null) {
    if (!key || !file) return;
    setBusy(true);
    try {
      const bytes = await compressImage(file);
      const encrypted = await encryptBytes(key, bytes);
      const result = await saveVisionPhotoAction(selectedMonth, encrypted.iv, encrypted.ciphertext);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      const url = URL.createObjectURL(new Blob([bytes], { type: "image/jpeg" }));
      urls.current.push(url);
      if (result.data?.id) setPhotos((current) => [...current, { id: result.data!.id, url }]);
      toast.success(result.message ?? t("goals.addPhoto"));
    } catch {
      toast.error("Could not encrypt that photo.");
    } finally {
      setBusy(false);
    }
  }

  async function removePhoto(id: string) {
    const result = await deleteVisionPhotoAction(id);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    const url = photos.find((photo) => photo.id === id)?.url;
    if (url) {
      URL.revokeObjectURL(url);
      urls.current = urls.current.filter((item) => item !== url);
    }
    setPhotos((current) => current.filter((photo) => photo.id !== id));
    toast.success(result.message ?? t("goals.lock"));
  }

  function lock() {
    setKey(null);
    setMonthText("");
    setYearText("");
    releasePhotos();
    setPassphrase("");
  }

  if (!activeVault) {
    return (
      <section className="surface mx-auto max-w-xl p-6">
        <div className="flex items-center gap-2">
          <ShieldCheck className="size-4 text-muted-foreground" />
          <p className="eyebrow">{t("goals.setupTitle")}</p>
        </div>
        <h2 className="mt-2 font-heading text-[22px] font-medium tracking-[-0.03em]">{t("goals.title")}</h2>
        <p className="mt-2 text-[13px] leading-6 text-muted-foreground">{t("goals.setupBody")}</p>
        <div className="mt-6 space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="goal-passphrase">{t("goals.passphrase")}</Label>
            <Input id="goal-passphrase" type="password" value={passphrase} onChange={(event) => setPassphrase(event.target.value)} minLength={8} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="goal-confirm">{t("goals.confirm")}</Label>
            <Input id="goal-confirm" type="password" value={confirm} onChange={(event) => setConfirm(event.target.value)} minLength={8} />
          </div>
          {error ? <p className="text-[12.5px] text-destructive">{error}</p> : null}
          <Button onClick={setup} disabled={busy} variant="brand">
            <Lock className="size-4" /> {t("goals.createVault")}
          </Button>
          {demo ? <p className="font-mono text-[10px] text-muted-foreground">{t("goals.demo")}</p> : null}
        </div>
        <p className="mt-6 border-t border-border pt-4 text-[11px] leading-5 text-muted-foreground">
          {t("goals.lostWarning")}
        </p>
      </section>
    );
  }

  if (!key) {
    return (
      <section className="surface mx-auto max-w-xl p-6">
        <div className="flex items-center gap-2">
          <Lock className="size-4 text-muted-foreground" />
          <p className="eyebrow">{t("goals.locked")}</p>
        </div>
        <h2 className="mt-2 font-heading text-[22px] font-medium tracking-[-0.03em]">{t("goals.title")}</h2>
        <p className="mt-2 text-[13px] leading-6 text-muted-foreground">{t("goals.subtitle")}</p>
        <div className="mt-6 space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="unlock-passphrase">{t("goals.passphrase")}</Label>
            <Input id="unlock-passphrase" type="password" value={passphrase} onChange={(event) => setPassphrase(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") void unlock(); }} />
          </div>
          {error ? <p className="text-[12.5px] text-destructive">{error}</p> : null}
          <Button onClick={unlock} disabled={busy} variant="brand">
            <LockOpen className="size-4" /> {t("goals.unlock")}
          </Button>
        </div>
        <p className="mt-6 border-t border-border pt-4 text-[11px] leading-5 text-muted-foreground">
          {t("goals.lostWarning")}
        </p>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Button variant="ghost" size="sm" onClick={lock} className="gap-1.5">
          <Lock className="size-3.5" /> {t("goals.lock")}
        </Button>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {(["month", "year"] as const).map((scope) => (
          <section key={scope} className="surface p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="eyebrow">{scope === "month" ? t("goals.monthGoals") : t("goals.yearGoals")}</p>
                <p className="mt-1 font-mono text-[11px] text-muted-foreground">
                  {scope === "month" ? currentMonth : currentYear}
                </p>
              </div>
              <ShieldCheck className="size-4 text-muted-foreground" />
            </div>
            <Textarea
              className="mt-4 min-h-40 text-[13px]"
              value={scope === "month" ? monthText : yearText}
              onChange={(event) => (scope === "month" ? setMonthText(event.target.value) : setYearText(event.target.value))}
              placeholder={t("goals.onePerLine")}
            />
            <Button className="mt-3" size="sm" variant="brand" disabled={busy} onClick={() => void save(scope)}>
              {t("goals.save")}
            </Button>
          </section>
        ))}
      </div>

      <section className="surface p-5 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">{t("goals.visionBoard")}</p>
            <h2 className="mt-1.5 font-heading text-[19px] font-medium tracking-[-0.025em]">
              {t("goals.visionBoard")}
            </h2>
          </div>
          <Input
            type="month"
            value={selectedMonth}
            onChange={(event) => {
              const month = event.target.value;
              setSelectedMonth(month);
              void loadPhotos(key, month);
            }}
            className="h-9 w-auto text-[12px]"
          />
        </div>

        <label className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-[12.5px] font-medium hover:border-foreground/30">
          <ImagePlus className="size-4" />
          {busy ? t("goals.uploading") : t("goals.addPhoto")}
          <input
            type="file"
            accept="image/*"
            className="hidden"
            disabled={busy}
            onChange={(event) => {
              void upload(event.target.files?.[0] ?? null);
              event.target.value = "";
            }}
          />
        </label>

        {photos.length ? (
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {photos.map((photo) => (
              <div key={photo.id} className="group relative overflow-hidden rounded-xl border border-border bg-muted">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photo.url} alt="" className="aspect-square w-full object-cover" />
                <div className="absolute top-2 right-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="icon-xs"
                    aria-label={t("goals.lock")}
                    onClick={() => void removePhoto(photo.id)}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-6 rounded-xl border border-dashed border-border p-8 text-center text-[12.5px] text-muted-foreground">
            {t("goals.noPhotos")}
          </p>
        )}
      </section>

      <p className="px-1 text-[11px] leading-5 text-muted-foreground">{t("goals.lostWarning")}</p>
    </div>
  );
}
