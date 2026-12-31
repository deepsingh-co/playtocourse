"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  ChevronDown,
  ImagePlus,
  Loader2,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  X,
} from "lucide-react";
import { syncAllChannelProfiles, syncChannelProfile, upsertChannel } from "@/app/studio-admin/actions";
import { ChannelAvatar } from "@/components/ChannelAvatar";
import { PlatformIcon } from "@/components/PlatformBadges";
import { Sticker } from "@/components/Sticker";
import { useToast } from "@/components/Toast";
import { uploadWithProgress } from "@/components/admin/ResourceUploader";
import { ACCENT_CHOICES, PLATFORM_LABEL, cn } from "@/lib/format";
import type { Channel, ChannelPayload, ChannelSyncItem, Platform } from "@/lib/types";

interface Draft {
  platform: Platform;
  name: string;
  handle: string;
  bio: string;
  profile_url: string;
  avatar_url: string | null;
  badge: string;
  accent_color: string;
  step1_label: string;
  step2_label: string;
}

function draftFromChannel(channel: Channel): Draft {
  return {
    platform: channel.platform,
    name: channel.name,
    handle: channel.handle,
    bio: channel.bio,
    profile_url: channel.profile_url,
    avatar_url: channel.avatar_url,
    badge: channel.badge,
    accent_color: channel.accent_color,
    step1_label: channel.step1_label,
    step2_label: channel.step2_label,
  };
}

const EMPTY_DRAFT: Draft = {
  platform: "insta",
  name: "",
  handle: "",
  bio: "",
  profile_url: "",
  avatar_url: null,
  badge: "NEW!",
  accent_color: "#FFE14D",
  step1_label: "STEP 1: SCRIPT",
  step2_label: "STEP 2: SKILL",
};

function AvatarUploader({
  draft,
  onChange,
}: {
  draft: Draft;
  onChange: (patch: Partial<Draft>) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  async function pick(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    setProgress(0);
    const result = await uploadWithProgress(file, "avatar", setProgress);
    setUploading(false);
    if (result.ok) {
      onChange({ avatar_url: result.url });
      toast("Avatar uploaded — remember to save the channel.", "success");
    } else {
      toast(result.error, "error");
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <ChannelAvatar name={draft.name || "New"} avatarUrl={draft.avatar_url} accent={draft.accent_color} size="lg" />
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        className="sr-only"
        onChange={(event) => {
          void pick(event.target.files?.[0]);
          event.target.value = "";
        }}
      />
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
            className="brut-btn brut-btn-sm bg-lav px-3 py-2 text-[10px]"
          >
            {uploading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={3} aria-hidden="true" />
            ) : (
              <ImagePlus className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
            )}
            {uploading ? `Uploading ${progress}%` : draft.avatar_url ? "Replace avatar" : "Upload avatar"}
          </button>
          {draft.avatar_url ? (
            <button
              type="button"
              disabled={uploading}
              onClick={() => onChange({ avatar_url: null })}
              className="brut-btn brut-btn-sm bg-paper px-2.5 py-2 text-[10px]"
            >
              <Trash2 className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
              Remove
            </button>
          ) : null}
        </div>
        <p className="text-[11px] font-semibold text-ink/50">PNG, JPG, WEBP or GIF · square works best · up to 3 MB</p>
      </div>
    </div>
  );
}

function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-w-0">
      <label htmlFor={htmlFor} className="brut-label">
        {label}
      </label>
      {children}
    </div>
  );
}

function ChannelFields({
  idPrefix,
  draft,
  onChange,
  showPlatform,
}: {
  idPrefix: string;
  draft: Draft;
  onChange: (patch: Partial<Draft>) => void;
  showPlatform?: boolean;
}) {
  return (
    <div className="grid gap-3.5">
      <AvatarUploader draft={draft} onChange={onChange} />

      <div className="grid gap-3.5 sm:grid-cols-2">
        {showPlatform ? (
          <Field label="Platform" htmlFor={`${idPrefix}-platform`}>
            <div className="relative">
              <select
                id={`${idPrefix}-platform`}
                value={draft.platform}
                onChange={(event) => onChange({ platform: event.target.value as Platform })}
                className="brut-input appearance-none pr-9"
              >
                <option value="insta">Instagram</option>
                <option value="youtube">YouTube</option>
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2"
                strokeWidth={3}
                aria-hidden="true"
              />
            </div>
          </Field>
        ) : null}

        <Field label="Channel name" htmlFor={`${idPrefix}-name`}>
          <input
            id={`${idPrefix}-name`}
            type="text"
            value={draft.name}
            maxLength={60}
            onChange={(event) => onChange({ name: event.target.value })}
            placeholder="e.g. HeyyCoder4"
            className="brut-input"
          />
        </Field>

        <Field label="Handle" htmlFor={`${idPrefix}-handle`}>
          <input
            id={`${idPrefix}-handle`}
            type="text"
            value={draft.handle}
            maxLength={31}
            onChange={(event) => onChange({ handle: event.target.value })}
            placeholder="@yourhandle"
            className="brut-input font-mono-code text-sm"
          />
        </Field>

        <div className={showPlatform ? "" : "sm:col-span-2"}>
          <Field label="Profile URL" htmlFor={`${idPrefix}-profile`}>
            <input
              id={`${idPrefix}-profile`}
              type="url"
              value={draft.profile_url}
              maxLength={500}
              onChange={(event) => onChange({ profile_url: event.target.value })}
              placeholder="https://instagram.com/yourhandle"
              className="brut-input font-mono-code text-sm"
            />
          </Field>
        </div>
      </div>

      <Field label="Bio" htmlFor={`${idPrefix}-bio`}>
        <textarea
          id={`${idPrefix}-bio`}
          value={draft.bio}
          maxLength={320}
          rows={2}
          onChange={(event) => onChange({ bio: event.target.value })}
          placeholder="One or two lines about what this channel publishes."
          className="brut-input resize-y text-sm"
        />
      </Field>

      <div className="grid gap-3.5 sm:grid-cols-[minmax(0,140px)_minmax(0,1fr)]">
        <Field label="Badge text" htmlFor={`${idPrefix}-badge`}>
          <input
            id={`${idPrefix}-badge`}
            type="text"
            value={draft.badge}
            maxLength={24}
            onChange={(event) => onChange({ badge: event.target.value })}
            placeholder="NEW!"
            className="brut-input uppercase"
          />
        </Field>

        <div className="min-w-0">
          <span className="brut-label">Accent color</span>
          <div className="flex flex-wrap items-center gap-2">
            {ACCENT_CHOICES.map((choice) => {
              const active = draft.accent_color.toUpperCase() === choice.value.toUpperCase();
              return (
                <button
                  key={choice.value}
                  type="button"
                  onClick={() => onChange({ accent_color: choice.value })}
                  aria-label={`Use ${choice.name} accent`}
                  aria-pressed={active}
                  title={choice.name}
                  className={cn(
                    "flex h-9 w-9 items-center justify-center rounded-full border-brut border-ink transition-transform hover:-translate-y-0.5",
                    active ? "shadow-brut-sm" : "opacity-75 hover:opacity-100",
                  )}
                  style={{ backgroundColor: choice.value }}
                >
                  {active ? <Check className="h-4 w-4" strokeWidth={3.5} aria-hidden="true" /> : null}
                </button>
              );
            })}
            <label className="relative inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border-brut border-ink bg-white px-3 text-[10px] font-black uppercase shadow-brut-sm">
              <span
                className="h-4 w-4 rounded-full border-2 border-ink"
                style={{ backgroundColor: draft.accent_color }}
                aria-hidden="true"
              />
              Custom
              <input
                type="color"
                value={/^#[0-9a-fA-F]{6}$/.test(draft.accent_color) ? draft.accent_color : "#FFE14D"}
                onChange={(event) => onChange({ accent_color: event.target.value.toUpperCase() })}
                className="sr-only"
                aria-label="Custom accent color"
              />
            </label>
          </div>
        </div>
      </div>

      <div className="grid gap-3.5 sm:grid-cols-2">
        <Field label="Step 1 label" htmlFor={`${idPrefix}-step1`}>
          <input
            id={`${idPrefix}-step1`}
            type="text"
            value={draft.step1_label}
            maxLength={40}
            onChange={(event) => onChange({ step1_label: event.target.value })}
            placeholder="STEP 1: SCRIPT"
            className="brut-input text-sm font-extrabold uppercase"
          />
        </Field>
        <Field label="Step 2 label" htmlFor={`${idPrefix}-step2`}>
          <input
            id={`${idPrefix}-step2`}
            type="text"
            value={draft.step2_label}
            maxLength={40}
            onChange={(event) => onChange({ step2_label: event.target.value })}
            placeholder="STEP 2: SKILL"
            className="brut-input text-sm font-extrabold uppercase"
          />
        </Field>
      </div>
    </div>
  );
}

function toPayload(draft: Draft, id?: string): ChannelPayload {
  return {
    id,
    platform: draft.platform,
    name: draft.name,
    handle: draft.handle,
    bio: draft.bio,
    profile_url: draft.profile_url,
    avatar_url: draft.avatar_url,
    badge: draft.badge,
    accent_color: draft.accent_color,
    step1_label: draft.step1_label,
    step2_label: draft.step2_label,
  };
}

function ChannelEditorCard({
  channel,
  syncStatus,
  onSynced,
}: {
  channel: Channel;
  syncStatus?: ChannelSyncItem;
  onSynced: (item: ChannelSyncItem) => void;
}) {
  const { toast } = useToast();
  const router = useRouter();
  const [baseline, setBaseline] = useState<Draft>(() => draftFromChannel(channel));
  const [draft, setDraft] = useState<Draft>(() => draftFromChannel(channel));
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const dirty = JSON.stringify(draft) !== JSON.stringify(baseline);

  function patch(next: Partial<Draft>) {
    setDraft((prev) => ({ ...prev, ...next }));
  }

  async function syncOne() {
    if (syncing) return;
    setSyncing(true);
    const result = await syncChannelProfile(channel.id);
    setSyncing(false);
    const item = result.results[0];
    if (item) onSynced(item);
    if (result.ok) {
      toast(`${channel.handle}: ${item?.message ?? "Synced!"}`, "success");
      router.refresh();
    } else {
      toast(result.error || "Could not sync this channel.", "error");
    }
  }

  async function save() {
    if (saving) return;
    setSaving(true);
    const result = await upsertChannel(toPayload(draft, channel.id));
    setSaving(false);
    if (result.ok) {
      setBaseline(draft);
      toast(`${draft.name || "Channel"} saved!`, "success");
      router.refresh();
    } else {
      toast(result.error || "Could not save the channel.", "error");
    }
  }

  return (
    <article className="brut-card overflow-hidden">
      <div
        className="flex items-center justify-between gap-3 border-b-brut border-ink px-4 py-2.5"
        style={{ backgroundColor: draft.accent_color }}
      >
        <p className="flex min-w-0 items-center gap-2 text-[11px] font-black uppercase tracking-wide">
          <PlatformIcon platform={draft.platform} className="h-4 w-4 shrink-0" />
          <span className="truncate">
            {PLATFORM_LABEL[draft.platform]} · {draft.handle || "new channel"}
          </span>
        </p>
        <span className="hidden shrink-0 items-center gap-2 font-mono-code text-[10px] font-bold text-ink/60 sm:flex">
          #{channel.display_order}
          <span className="window-dot bg-paper" />
          <span className="window-dot bg-paper" />
        </span>
      </div>

      <div className="p-4 sm:p-5">
        {syncStatus ? (
          <p
            className={cn(
              "mb-3 rounded-xl border-2 border-ink px-3 py-2 text-xs font-bold",
              syncStatus.ok ? "bg-lime/55" : "bg-sun/70",
            )}
          >
            {syncStatus.message}
          </p>
        ) : null}
        <ChannelFields idPrefix={`ch-${channel.id}`} draft={draft} onChange={patch} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t-brut border-ink bg-white/70 px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[10px] font-black uppercase tracking-wide text-ink/45">/channel/{channel.slug}</span>
          <Sticker color={draft.accent_color} rotate={-3} className="min-h-[40px] px-5 text-[9px]">
            {draft.badge || "NEW!"}
          </Sticker>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void syncOne()}
            disabled={syncing || saving}
            className="brut-btn brut-btn-sm bg-sky px-3 py-2 text-[11px]"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", syncing && "animate-spin")} strokeWidth={3} aria-hidden="true" />
            {syncing ? "Syncing…" : "Sync"}
          </button>
          {dirty ? (
            <span className="brut-pill bg-sun">Unsaved changes</span>
          ) : (
            <span className="brut-pill bg-paper text-ink/55">
              <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
              Saved
            </span>
          )}
          <button
            type="button"
            onClick={() => void save()}
            disabled={saving || !dirty}
            className={cn("brut-btn brut-btn-sm px-3.5 py-2 text-[11px]", dirty ? "bg-lime" : "bg-paper")}
          >
            {saving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={3} aria-hidden="true" />
            ) : (
              <Save className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
            )}
            {saving ? "Saving…" : "Save Channel"}
          </button>
        </div>
      </div>
    </article>
  );
}

export function ChannelsManager({ channels }: { channels: Channel[] }) {
  const router = useRouter();
  const { toast } = useToast();
  const [tab, setTab] = useState<"all" | Platform>("all");
  const [adding, setAdding] = useState(false);
  const [newDraft, setNewDraft] = useState<Draft>(EMPTY_DRAFT);
  const [creating, setCreating] = useState(false);
  const [syncingAll, setSyncingAll] = useState(false);
  const [syncMap, setSyncMap] = useState<Record<string, ChannelSyncItem>>({});

  async function syncAll() {
    if (syncingAll) return;
    setSyncingAll(true);
    const result = await syncAllChannelProfiles();
    setSyncingAll(false);
    const next: Record<string, ChannelSyncItem> = {};
    for (const item of result.results) next[item.channelId] = item;
    setSyncMap(next);
    const syncedCount = result.results.filter((item) => item.ok).length;
    if (result.results.length > 0) {
      toast(
        `Synced ${syncedCount}/${result.results.length} profiles. Rate-limited handles keep their monogram until updated.`,
        syncedCount > 0 ? "success" : "info",
      );
      router.refresh();
    } else if (result.error) {
      toast(result.error, "error");
    }
  }

  const counts = {
    all: channels.length,
    insta: channels.filter((channel) => channel.platform === "insta").length,
    youtube: channels.filter((channel) => channel.platform === "youtube").length,
  };

  const visible = tab === "all" ? channels : channels.filter((channel) => channel.platform === tab);

  async function createChannel() {
    if (creating) return;
    setCreating(true);
    const result = await upsertChannel(toPayload(newDraft));
    setCreating(false);
    if (result.ok) {
      toast(`${newDraft.name || "Channel"} added!`, "success");
      setAdding(false);
      setNewDraft(EMPTY_DRAFT);
      if (tab !== "all" && tab !== newDraft.platform) setTab("all");
      router.refresh();
    } else {
      toast(result.error || "Could not add the channel.", "error");
    }
  }

  const tabButton = (key: "all" | Platform, label: string) => (
    <button
      key={key}
      type="button"
      onClick={() => setTab(key)}
      aria-pressed={tab === key}
      className={cn(
        "rounded-full border-2 px-3.5 py-1.5 text-xs font-black uppercase leading-none tracking-tight transition-colors",
        tab === key ? "border-ink bg-ink text-paper" : "border-transparent text-ink/65 hover:bg-white",
      )}
    >
      {label}
    </button>
  );

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono-code text-[11px] font-bold uppercase tracking-[0.16em] text-ink/55">
            Creator roster · {counts.all} connected
          </p>
          <h1 className="mt-1.5 text-3xl font-black uppercase leading-none tracking-[-0.04em] sm:text-4xl">
            Manage Channels
          </h1>
          <p className="mt-2 max-w-xl text-sm font-medium text-ink/70">
            Edit bios, handles, social links, avatars, accent colors, badges and step labels.
          </p>
        </div>
        <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row">
          <button
            type="button"
            onClick={() => void syncAll()}
            disabled={syncingAll}
            className="brut-btn w-full bg-sky px-4 py-3 text-sm sm:w-auto"
          >
            <RefreshCw className={cn("h-4 w-4", syncingAll && "animate-spin")} strokeWidth={3} aria-hidden="true" />
            {syncingAll ? "Syncing…" : "Sync Real Profile Data"}
          </button>
          <button
            type="button"
            onClick={() => setAdding((value) => !value)}
            className={cn("brut-btn w-full px-5 py-3 text-sm sm:w-auto", adding ? "bg-coral" : "bg-lime")}
          >
            {adding ? (
              <>
                <X className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
                Close Form
              </>
            ) : (
              <>
                <Plus className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
                Add New Channel
              </>
            )}
          </button>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 rounded-full border-brut border-ink bg-paper p-1 shadow-brut-sm" role="tablist" aria-label="Filter channels">
          {tabButton("all", `All (${counts.all})`)}
          {tabButton("insta", `Insta (${counts.insta})`)}
          {tabButton("youtube", `YouTube (${counts.youtube})`)}
        </div>
        <p className="text-[11px] font-bold uppercase tracking-wide text-ink/50">
          {visible.length} showing · order fixed by display order
        </p>
      </div>

      {adding ? (
        <section className="brut-card mt-5 overflow-hidden" aria-label="Add new channel">
          <div className="flex items-center justify-between gap-3 border-b-brut border-ink bg-lime px-4 py-3 sm:px-5">
            <h2 className="flex items-center gap-2 text-base font-black uppercase tracking-tight">
              <Plus className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
              Add New Channel
            </h2>
            <button
              type="button"
              onClick={() => setAdding(false)}
              aria-label="Close add channel form"
              className="flex h-8 w-8 items-center justify-center rounded-lg border-2 border-ink bg-paper shadow-brut-sm"
            >
              <X className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
            </button>
          </div>
          <div className="p-4 sm:p-5">
            <ChannelFields idPrefix="ch-new" draft={newDraft} onChange={(patch) => setNewDraft((prev) => ({ ...prev, ...patch }))} showPlatform />
            <div className="mt-5 flex flex-col-reverse gap-2.5 border-t-2 border-dashed border-ink/20 pt-4 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => {
                  setAdding(false);
                  setNewDraft(EMPTY_DRAFT);
                }}
                disabled={creating}
                className="brut-btn bg-paper px-4 py-2.5 text-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void createChannel()}
                disabled={creating}
                className="brut-btn bg-lime px-5 py-2.5 text-sm"
              >
                {creating ? (
                  <Loader2 className="h-4 w-4 animate-spin" strokeWidth={3} aria-hidden="true" />
                ) : (
                  <Plus className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
                )}
                {creating ? "Adding…" : "Add Channel"}
              </button>
            </div>
          </div>
        </section>
      ) : null}

      {visible.length > 0 ? (
        <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-2">
          {visible.map((channel) => (
            <ChannelEditorCard
              key={`${channel.id}-${channel.name}-${channel.bio}-${channel.avatar_url ?? "none"}`}
              channel={channel}
              syncStatus={syncMap[channel.id]}
              onSynced={(item) => setSyncMap((prev) => ({ ...prev, [item.channelId]: item }))}
            />
          ))}
        </div>
      ) : (
        <div className="brut-card mt-5 px-5 py-12 text-center">
          <p className="text-xl font-black uppercase">No channels on this tab yet</p>
          <p className="mx-auto mt-2 max-w-sm text-sm font-medium text-ink/60">
            Use “+ ADD NEW CHANNEL” to connect your first {tab === "insta" ? "Instagram" : "YouTube"} creator.
          </p>
        </div>
      )}
    </div>
  );
}
