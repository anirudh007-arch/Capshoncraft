import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import {  } from "@tanstack/react-router";
import { toast } from "sonner";
import { Copy, Check, Bookmark, Instagram, Linkedin, Twitter, Facebook, Hash } from "lucide-react";
import { saveCaption, type AIResult, type CaptionStyle, type Platform } from "@/lib/captions.functions";
import { ContentScoreCard, CaptionRemix, PlatformOptimizer, MusicRecommendations, StrategyPanel, RepurposePanel } from "@/components/app/StudioPanels";
import { VaultSaveButton } from "@/components/app/VaultSaveButton";

const STYLE_META: Record<CaptionStyle, { label: string; emoji: string }> = {
  instagram: { label: "Instagram", emoji: "✨" },
  professional: { label: "Professional", emoji: "🪶" },
  funny: { label: "Funny", emoji: "😂" },
  motivational: { label: "Motivational", emoji: "🚀" },
  minimal: { label: "Minimal", emoji: "◻︎" },
};

const PLATFORM_META: Record<Platform, { label: string; Icon: any }> = {
  instagram: { label: "Instagram", Icon: Instagram },
  linkedin:  { label: "LinkedIn",  Icon: Linkedin  },
  twitter:   { label: "X / Twitter", Icon: Twitter },
  facebook:  { label: "Facebook",  Icon: Facebook  },
};

export function ResultsPanel({
  result, imageId, generationId, storagePath,
}: { result: AIResult; imageId?: string; generationId?: string; storagePath?: string }) {
  const [tab, setTab] = useState<"styles" | "platforms" | "hashtags" | "studio" | "strategy" | "repurpose">("styles");
  const firstCaption =
    result.captions?.instagram?.[0] ??
    Object.values(result.captions ?? {}).flat()[0] ??
    "";
  return (
    <div className="space-y-4">
      <div className="glass-strong rounded-2xl p-1">
        <div className="flex gap-1 overflow-x-auto rounded-2xl bg-white/[0.03] p-1">
          {[
            { k: "styles", label: "Captions" },
            { k: "platforms", label: "Platforms" },
            { k: "hashtags", label: "Hashtags" },
            { k: "studio", label: "Studio ✨" },
            { k: "strategy", label: "Strategy" },
            { k: "repurpose", label: "Repurpose" },
          ].map((t) => (
            <button
              key={t.k}
              onClick={() => setTab(t.k as any)}
              className={`flex-1 whitespace-nowrap rounded-xl px-4 py-2 text-sm font-medium transition-colors ${
                tab === t.k ? "bg-grad-brand text-white shadow-glow" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="p-5">
          {tab === "styles" && <StylesView result={result} imageId={imageId} generationId={generationId} />}
          {tab === "platforms" && <PlatformsView result={result} imageId={imageId} generationId={generationId} />}
          {tab === "hashtags" && <HashtagsView result={result} />}
          {tab === "studio" && (
            <div className="space-y-4">
              <ContentScoreCard storagePath={storagePath} caption={firstCaption} />
              <CaptionRemix baseCaption={firstCaption} />
              <PlatformOptimizer baseCaption={firstCaption} />
              <MusicRecommendations storagePath={storagePath} />
            </div>
          )}
          {tab === "strategy" && <StrategyPanel storagePath={storagePath} />}
          {tab === "repurpose" && <RepurposePanel storagePath={storagePath} baseCaption={firstCaption} />}
        </div>
      </div>
    </div>
  );
}

function StylesView({ result, imageId, generationId }: { result: AIResult; imageId?: string; generationId?: string }) {
  return (
    <div className="space-y-6">
      {(Object.keys(STYLE_META) as CaptionStyle[]).map((style) => {
        const list = result.captions[style] ?? [];
        return (
          <section key={style}>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">
                <span className="mr-1.5">{STYLE_META[style].emoji}</span>{STYLE_META[style].label}
              </h3>
              <CopyButton tiny text={list.join("\n\n")} label="Copy all" />
            </div>
            <div className="grid gap-2">
              {list.map((c, i) => (
                <CaptionRow key={`${style}-${i}`} text={c} style={style} imageId={imageId} generationId={generationId} />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

function PlatformsView({ result, imageId, generationId }: { result: AIResult; imageId?: string; generationId?: string }) {
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {(Object.keys(PLATFORM_META) as Platform[]).map((p) => {
        const { label, Icon } = PLATFORM_META[p];
        const text = result.platforms?.[p] ?? "";
        return (
          <div key={p} className="glass rounded-xl p-4">
            <div className="mb-2 flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <Icon className="size-4" /> {label}
              </div>
              <div className="flex items-center gap-1">
                <CopyButton tiny text={text} />
                <SaveButton text={text} style={`platform_${p}`} platform={p} imageId={imageId} generationId={generationId} />
              </div>
            </div>
            <p className="whitespace-pre-line text-sm leading-relaxed">{text}</p>
          </div>
        );
      })}
    </div>
  );
}

function HashtagsView({ result }: { result: AIResult }) {
  const all = [
    ...(result.hashtags?.trending ?? []),
    ...(result.hashtags?.niche ?? []),
    ...(result.hashtags?.broad ?? []),
  ];
  const groups: Array<{ key: keyof AIResult["hashtags"]; label: string }> = [
    { key: "trending", label: "Trending" },
    { key: "niche", label: "Niche" },
    { key: "broad", label: "Broad" },
  ];
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div className="text-sm text-muted-foreground inline-flex items-center gap-1.5"><Hash className="size-4" /> {all.length} hashtags</div>
        <CopyButton text={all.join(" ")} label="Copy all" />
      </div>
      {groups.map((g) => {
        const list = (result.hashtags?.[g.key] ?? []) as string[];
        return (
          <section key={g.key}>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">{g.label}</h3>
              <CopyButton tiny text={list.join(" ")} />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {list.map((t) => (
                <span key={t} className="rounded-full border border-border bg-white/5 px-2.5 py-1 text-xs text-foreground/90">{t}</span>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

function CaptionRow({
  text, style, imageId, generationId,
}: { text: string; style: CaptionStyle; imageId?: string; generationId?: string }) {
  return (
    <div className="group flex items-start gap-3 rounded-xl border border-border bg-white/[0.025] p-3 transition-colors hover:bg-white/[0.05]">
      <p className="flex-1 text-sm leading-relaxed">{text}</p>
      <div className="flex items-center gap-1 opacity-70 transition-opacity group-hover:opacity-100">
        <CopyButton tiny text={text} />
        <SaveButton text={text} style={style} imageId={imageId} generationId={generationId} />
        <VaultSaveButton kind="caption" title={`${style} caption`} payload={{ text, style }} tiny label="" />
      </div>
    </div>
  );
}

export function CopyButton({ text, label, tiny }: { text: string; label?: string; tiny?: boolean }) {
  const [done, setDone] = useState(false);
  return (
    <button
      onClick={async (e) => {
        e.stopPropagation();
        try {
          await navigator.clipboard.writeText(text);
          setDone(true);
          toast.success("Copied");
          setTimeout(() => setDone(false), 1400);
        } catch {
          toast.error("Couldn't copy");
        }
      }}
      className={`inline-flex items-center gap-1.5 rounded-full border border-border bg-white/5 ${
        tiny ? "px-2 py-1 text-xs" : "px-3 py-1.5 text-xs"
      } hover:bg-white/10`}
    >
      {done ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
      {label ?? (done ? "Copied" : "Copy")}
    </button>
  );
}

function SaveButton({
  text, style, platform, imageId, generationId,
}: { text: string; style: string; platform?: Platform; imageId?: string; generationId?: string }) {
  const [saved, setSaved] = useState(false);
  const saveFn = useServerFn(saveCaption);
  const m = useMutation({
    mutationFn: () => saveFn({ data: {
      caption_text: text, style, platform,
      image_id: imageId, generation_id: generationId,
    }}),
    onSuccess: () => { setSaved(true); toast.success("Saved to favorites"); },
    onError: (e) => toast.error((e as Error).message),
  });
  return (
    <button
      onClick={(e) => { e.stopPropagation(); m.mutate(); }}
      disabled={m.isPending || saved}
      className={`inline-flex items-center rounded-full border border-border bg-white/5 px-2 py-1 text-xs hover:bg-white/10 ${
        saved ? "text-[oklch(0.78_0.16_210)]" : ""
      }`}
      aria-label="Save caption"
    >
      <Bookmark className={`size-3.5 ${saved ? "fill-current" : ""}`} />
    </button>
  );
}
