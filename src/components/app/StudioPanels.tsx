import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { Copy, Loader2, Sparkles, Wand2, RefreshCw, Music2, Instagram, Linkedin, Facebook, Twitter, MessageCircle, Hash, Clock, Megaphone, Share2 } from "lucide-react";
import {
  scoreContent, remixCaption, optimizeForPlatform,
  type ContentScore, type RemixStyle, type StudioPlatform,
} from "@/lib/studio.functions";
import { analyzeMusic, type MusicResult, type Song } from "@/lib/music.functions";
import { generateHashtagIntel, generatePostingPlan, type HashtagIntel, type PostingPlan } from "@/lib/hashtags.functions";
import { repurposeContent, type RepurposeResult } from "@/lib/repurpose.functions";
import { usePersona } from "@/components/app/PersonaPicker";
import { CopyButton } from "@/components/app/ResultsPanel";

// ─── Content Score Card ───────────────────────────────────────────────────
export function ContentScoreCard({
  storagePath, caption,
}: { storagePath?: string; caption?: string }) {
  const fn = useServerFn(scoreContent);
  const m = useMutation({
    mutationFn: () => {
      if (!storagePath) throw new Error("Upload an image first");
      return fn({ data: { storage_path: storagePath, caption } });
    },
    onError: (e) => toast.error((e as Error).message),
  });
  const r: ContentScore | undefined = m.data?.result;
  const dims: { key: keyof ContentScore; label: string; color: string }[] = [
    { key: "virality",     label: "Virality",     color: "from-fuchsia-500 to-purple-500" },
    { key: "engagement",   label: "Engagement",   color: "from-sky-500 to-cyan-400" },
    { key: "emotion",      label: "Emotion",      color: "from-rose-500 to-orange-400" },
    { key: "storytelling", label: "Storytelling", color: "from-emerald-500 to-teal-400" },
    { key: "brand",        label: "Brand",        color: "from-amber-500 to-yellow-300" },
  ];
  return (
    <div className="glass-strong rounded-2xl p-5">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">
          <Sparkles className="mr-1.5 inline size-3.5" /> Content Score
        </h3>
        <button
          onClick={() => m.mutate()}
          disabled={m.isPending || !storagePath}
          className="inline-flex items-center gap-1.5 rounded-full bg-grad-brand px-3 py-1.5 text-xs font-semibold text-white shadow-glow disabled:opacity-50"
        >
          {m.isPending ? <Loader2 className="size-3.5 animate-spin" /> : <Wand2 className="size-3.5" />}
          {r ? "Re-score" : "Score this post"}
        </button>
      </div>
      {!r ? (
        <p className="text-sm text-muted-foreground">Get a deep AI breakdown of how this content will perform.</p>
      ) : (
        <div className="space-y-3">
          {dims.map((d) => {
            const v = (r[d.key] as number) ?? 0;
            return (
              <div key={d.key as string}>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="font-medium">{d.label}</span>
                  <span className="text-muted-foreground">{v}/100</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-white/5">
                  <motion.div
                    initial={{ width: 0 }} animate={{ width: `${v}%` }} transition={{ duration: 0.7, ease: "easeOut" }}
                    className={`h-full bg-gradient-to-r ${d.color}`}
                  />
                </div>
              </div>
            );
          })}
          <p className="mt-2 text-xs text-muted-foreground">{r.summary}</p>
        </div>
      )}
    </div>
  );
}

// ─── Caption Remix ────────────────────────────────────────────────────────
const REMIX_OPTS: { key: RemixStyle; label: string; emoji: string }[] = [
  { key: "viral",        label: "Viral",        emoji: "🔥" },
  { key: "storytelling", label: "Storytelling", emoji: "📖" },
  { key: "professional", label: "Professional", emoji: "🪶" },
  { key: "linkedin",     label: "LinkedIn",     emoji: "💼" },
  { key: "instagram",    label: "Instagram",    emoji: "✨" },
  { key: "motivational", label: "Motivational", emoji: "🚀" },
  { key: "funny",        label: "Funny",        emoji: "😂" },
  { key: "luxury",       label: "Luxury",       emoji: "💎" },
  { key: "emotional",    label: "Emotional",    emoji: "💖" },
  { key: "genz",         label: "Gen Z",        emoji: "💅" },
];

export function CaptionRemix({
  baseCaption, language = "en",
}: { baseCaption: string; language?: string }) {
  const fn = useServerFn(remixCaption);
  const [active, setActive] = useState<RemixStyle | null>(null);
  const m = useMutation({
    mutationFn: (style: RemixStyle) => fn({ data: { caption: baseCaption, style, language } }),
    onError: (e) => toast.error((e as Error).message),
  });
  return (
    <div className="glass-strong rounded-2xl p-5">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">
          <Wand2 className="mr-1.5 inline size-3.5" /> Caption Remix
        </h3>
        {m.data && (
          <button onClick={() => m.reset()} className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
            <RefreshCw className="size-3" /> Reset
          </button>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        {REMIX_OPTS.map((o) => (
          <button
            key={o.key}
            onClick={() => { setActive(o.key); m.mutate(o.key); }}
            disabled={m.isPending}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs transition-colors ${
              active === o.key && m.isPending
                ? "border-transparent bg-grad-brand text-white"
                : "border-border bg-white/5 hover:bg-white/10"
            }`}
          >
            {m.isPending && active === o.key ? <Loader2 className="size-3 animate-spin" /> : <span>{o.emoji}</span>}
            {o.label}
          </button>
        ))}
      </div>
      <div className="mt-4 grid gap-2">
        <div className="rounded-xl border border-border bg-white/[0.025] p-3 text-sm">
          <div className="mb-1 text-[10px] uppercase tracking-widest text-muted-foreground">Original</div>
          {baseCaption}
        </div>
        {m.data?.variants?.map((v, i) => (
          <div key={i} className="group flex items-start gap-3 rounded-xl border border-border bg-white/[0.04] p-3">
            <p className="flex-1 whitespace-pre-line text-sm">{v}</p>
            <CopyButton tiny text={v} />
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Platform Optimizer ───────────────────────────────────────────────────
const PLAT_META: { key: StudioPlatform; label: string; Icon: any }[] = [
  { key: "instagram", label: "Instagram", Icon: Instagram },
  { key: "linkedin",  label: "LinkedIn",  Icon: Linkedin },
  { key: "facebook",  label: "Facebook",  Icon: Facebook },
  { key: "x",         label: "X",         Icon: Twitter },
  { key: "threads",   label: "Threads",   Icon: MessageCircle },
];

export function PlatformOptimizer({
  baseCaption, language = "en",
}: { baseCaption: string; language?: string }) {
  const fn = useServerFn(optimizeForPlatform);
  const [tab, setTab] = useState<StudioPlatform>("instagram");
  const [cache, setCache] = useState<Partial<Record<StudioPlatform, string>>>({});
  const m = useMutation({
    mutationFn: (platform: StudioPlatform) => fn({ data: { caption: baseCaption, platform, language } }),
    onSuccess: (res, platform) => setCache((c) => ({ ...c, [platform]: res.caption })),
    onError: (e) => toast.error((e as Error).message),
  });
  const active = cache[tab];
  return (
    <div className="glass-strong rounded-2xl p-5">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">Platform Optimizer</h3>
      </div>
      <div className="mb-3 flex flex-wrap gap-1.5">
        {PLAT_META.map(({ key, label, Icon }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs ${
              tab === key ? "bg-grad-brand text-white shadow-glow" : "border border-border bg-white/5 hover:bg-white/10"
            }`}
          >
            <Icon className="size-3.5" /> {label}
          </button>
        ))}
      </div>
      {!active ? (
        <button
          onClick={() => m.mutate(tab)}
          disabled={m.isPending}
          className="inline-flex items-center gap-1.5 rounded-full border border-border bg-white/5 px-3 py-1.5 text-xs hover:bg-white/10 disabled:opacity-50"
        >
          {m.isPending ? <Loader2 className="size-3.5 animate-spin" /> : <Wand2 className="size-3.5" />}
          Optimize for {PLAT_META.find((p) => p.key === tab)?.label}
        </button>
      ) : (
        <div className="rounded-xl border border-border bg-white/[0.04] p-3">
          <p className="whitespace-pre-line text-sm">{active}</p>
          <div className="mt-2 flex items-center justify-end gap-1.5">
            <CopyButton tiny text={active} />
            <button
              onClick={() => m.mutate(tab)}
              disabled={m.isPending}
              className="inline-flex items-center gap-1 rounded-full border border-border bg-white/5 px-2 py-1 text-xs hover:bg-white/10"
            >
              {m.isPending ? <Loader2 className="size-3 animate-spin" /> : <RefreshCw className="size-3" />} Redo
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Music Recommendations ────────────────────────────────────────────────
const LANG_TABS: { key: keyof MusicResult["songs"]; label: string }[] = [
  { key: "english",   label: "English" },
  { key: "tamil",     label: "Tamil" },
  { key: "hindi",     label: "Hindi" },
  { key: "punjabi",   label: "Punjabi" },
  { key: "telugu",    label: "Telugu" },
  { key: "malayalam", label: "Malayalam" },
];
const BUCKET_TABS: { key: keyof MusicResult["buckets"]; label: string; emoji: string }[] = [
  { key: "travel",       label: "Travel",       emoji: "✈️" },
  { key: "romantic",     label: "Romantic",     emoji: "💕" },
  { key: "motivational", label: "Motivational", emoji: "🚀" },
  { key: "cinematic",    label: "Cinematic",    emoji: "🎬" },
];

export function MusicRecommendations({ storagePath }: { storagePath?: string }) {
  const fn = useServerFn(analyzeMusic);
  const m = useMutation({
    mutationFn: () => {
      if (!storagePath) throw new Error("Upload an image first");
      return fn({ data: { storage_path: storagePath } });
    },
    onError: (e) => toast.error((e as Error).message),
  });
  const [tab, setTab] = useState<keyof MusicResult["songs"]>("english");
  const result = m.data?.result;
  const songs: Song[] = (result?.songs as any)?.[tab] ?? [];

  const copyList = () => {
    const text = songs.map((s) => `${s.song_name} — ${s.artist}`).join("\n");
    navigator.clipboard.writeText(text).then(() => toast.success("Song list copied"));
  };

  return (
    <div className="glass-strong rounded-2xl p-5">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">
          <Music2 className="mr-1.5 inline size-3.5" /> Music Recommendations
        </h3>
        <div className="flex items-center gap-2">
          {result && (
            <button onClick={copyList} className="inline-flex items-center gap-1.5 rounded-full border border-border bg-white/5 px-3 py-1.5 text-xs hover:bg-white/10">
              <Copy className="size-3.5" /> Copy Song List
            </button>
          )}
          <button
            onClick={() => m.mutate()}
            disabled={m.isPending || !storagePath}
            className="inline-flex items-center gap-1.5 rounded-full bg-grad-brand px-3 py-1.5 text-xs font-semibold text-white shadow-glow disabled:opacity-50"
          >
            {m.isPending ? <Loader2 className="size-3.5 animate-spin" /> : <Music2 className="size-3.5" />}
            {result ? "Refresh" : "Match songs"}
          </button>
        </div>
      </div>
      {!result ? (
        <p className="text-sm text-muted-foreground">Find songs that perfectly match the mood of your image — across 4 languages.</p>
      ) : (
        <>
          <div className="mb-3 flex flex-wrap gap-1.5">
            {LANG_TABS.map((t) => (
              <button
                key={t.key as string}
                onClick={() => setTab(t.key)}
                className={`rounded-full px-3 py-1.5 text-xs ${
                  tab === t.key ? "bg-grad-brand text-white shadow-glow" : "border border-border bg-white/5 hover:bg-white/10"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div className="grid gap-2">
            {songs.map((s, i) => (
              <div key={`${s.song_name}-${i}`} className="flex items-start gap-3 rounded-xl border border-border bg-white/[0.025] p-3">
                <div className="flex-1">
                  <div className="text-sm font-semibold">{s.song_name}</div>
                  <div className="text-xs text-muted-foreground">{s.artist}</div>
                  <div className="mt-1 text-xs text-foreground/80">{s.why_it_matches}</div>
                </div>
                <div className="flex flex-col items-end gap-1 text-[11px]">
                  <span className="rounded-full bg-fuchsia-500/15 px-2 py-0.5 text-fuchsia-200">Mood {s.mood_match_score}%</span>
                  <span className="rounded-full bg-sky-500/15 px-2 py-0.5 text-sky-200">Viral {s.viral_potential_score}%</span>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// ─── Hashtag Intelligence + Posting Strategy ──────────────────────────────
export function StrategyPanel({ storagePath }: { storagePath?: string }) {
  const [persona] = usePersona();
  const hFn = useServerFn(generateHashtagIntel);
  const pFn = useServerFn(generatePostingPlan);
  const h = useMutation({
    mutationFn: () => {
      if (!storagePath) throw new Error("Upload an image first");
      return hFn({ data: { storage_path: storagePath, persona } });
    },
    onError: (e) => toast.error((e as Error).message),
  });
  const p = useMutation({
    mutationFn: () => {
      if (!storagePath) throw new Error("Upload an image first");
      return pFn({ data: { storage_path: storagePath, persona } });
    },
    onError: (e) => toast.error((e as Error).message),
  });
  const hi: HashtagIntel | undefined = h.data?.result;
  const pp: PostingPlan | undefined = p.data?.result;
  return (
    <div className="grid gap-4">
      <div className="glass-strong rounded-2xl p-5">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">
            <Hash className="mr-1.5 inline size-3.5" /> Hashtag Intelligence
          </h3>
          <button
            onClick={() => h.mutate()}
            disabled={h.isPending || !storagePath}
            className="inline-flex items-center gap-1.5 rounded-full bg-grad-brand px-3 py-1.5 text-xs font-semibold text-white shadow-glow disabled:opacity-50"
          >
            {h.isPending ? <Loader2 className="size-3.5 animate-spin" /> : <Wand2 className="size-3.5" />}
            {hi ? "Refresh" : "Generate hashtags"}
          </button>
        </div>
        {!hi ? (
          <p className="text-sm text-muted-foreground">Trending · niche · high-reach hashtag mix tuned to your image.</p>
        ) : (
          <div className="space-y-4">
            {([
              { k: "trending",   label: "Trending" },
              { k: "niche",      label: "Niche" },
              { k: "high_reach", label: "High reach" },
              { k: "best_combo", label: "Best combo (paste-ready)" },
            ] as const).map((g) => {
              const list = (hi as any)[g.k] as string[];
              return (
                <section key={g.k}>
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="text-[10px] uppercase tracking-widest text-muted-foreground">{g.label}</span>
                    <CopyButton tiny text={list.join(" ")} />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {list.map((t, i) => (
                      <span key={i} className="rounded-full border border-border bg-white/5 px-2.5 py-1 text-xs">{t}</span>
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </div>

      <div className="glass-strong rounded-2xl p-5">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">
            <Clock className="mr-1.5 inline size-3.5" /> Posting Strategy
          </h3>
          <button
            onClick={() => p.mutate()}
            disabled={p.isPending || !storagePath}
            className="inline-flex items-center gap-1.5 rounded-full bg-grad-brand px-3 py-1.5 text-xs font-semibold text-white shadow-glow disabled:opacity-50"
          >
            {p.isPending ? <Loader2 className="size-3.5 animate-spin" /> : <Megaphone className="size-3.5" />}
            {pp ? "Refresh" : "Generate strategy"}
          </button>
        </div>
        {!pp ? (
          <p className="text-sm text-muted-foreground">Best posting times, audience profile, and 6 ready-to-use CTAs.</p>
        ) : (
          <div className="space-y-4 text-sm">
            <div>
              <div className="mb-1.5 text-[10px] uppercase tracking-widest text-muted-foreground">Best posting times</div>
              <div className="grid gap-2 sm:grid-cols-2">
                {pp.best_posting_times.map((b, i) => (
                  <div key={i} className="rounded-xl border border-border bg-white/[0.025] p-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold">{b.platform}</span>
                      <span className="rounded-full bg-grad-brand/20 px-2 py-0.5 text-[10px]">{b.time}</span>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">{b.why}</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-xl border border-border bg-white/[0.025] p-3">
              <div className="text-[10px] uppercase tracking-widest text-muted-foreground">Audience</div>
              <div className="mt-1 text-sm font-medium">{pp.audience.who} · {pp.audience.age_range}</div>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {pp.audience.interests.map((t, i) => (
                  <span key={i} className="rounded-full border border-border bg-white/5 px-2 py-0.5 text-[11px]">{t}</span>
                ))}
              </div>
            </div>
            <div>
              <div className="mb-1.5 text-[10px] uppercase tracking-widest text-muted-foreground">CTA recommendations</div>
              <ul className="grid gap-1.5">
                {pp.cta_recommendations.map((c, i) => (
                  <li key={i} className="flex items-start gap-2 rounded-xl border border-border bg-white/[0.025] p-2.5 text-xs">
                    <span className="flex-1">{c}</span>
                    <CopyButton tiny text={c} />
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Content Repurposing ──────────────────────────────────────────────────
export function RepurposePanel({ storagePath, baseCaption }: { storagePath?: string; baseCaption?: string }) {
  const fn = useServerFn(repurposeContent);
  const m = useMutation({
    mutationFn: () => {
      if (!storagePath) throw new Error("Upload an image first");
      return fn({ data: { storage_path: storagePath, base_caption: baseCaption } });
    },
    onError: (e) => toast.error((e as Error).message),
  });
  const r: RepurposeResult | undefined = m.data?.result;
  const cards: { k: keyof RepurposeResult; label: string; emoji: string }[] = [
    { k: "instagram", label: "Instagram", emoji: "📸" },
    { k: "linkedin", label: "LinkedIn", emoji: "💼" },
    { k: "twitter", label: "X / Twitter", emoji: "𝕏" },
    { k: "threads", label: "Threads", emoji: "🧵" },
    { k: "facebook", label: "Facebook", emoji: "👍" },
    { k: "youtube_description", label: "YouTube description", emoji: "▶️" },
    { k: "blog_intro", label: "Blog intro", emoji: "📝" },
  ];
  return (
    <div className="glass-strong rounded-2xl p-5">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">
          <Share2 className="mr-1.5 inline size-3.5" /> Repurpose for 7 platforms
        </h3>
        <button
          onClick={() => m.mutate()}
          disabled={m.isPending || !storagePath}
          className="inline-flex items-center gap-1.5 rounded-full bg-grad-brand px-3 py-1.5 text-xs font-semibold text-white shadow-glow disabled:opacity-50"
        >
          {m.isPending ? <Loader2 className="size-3.5 animate-spin" /> : <Wand2 className="size-3.5" />}
          {r ? "Refresh" : "Repurpose"}
        </button>
      </div>
      {!r ? (
        <p className="text-sm text-muted-foreground">One image → Instagram, LinkedIn, X, Threads, Facebook, YouTube, and blog intro.</p>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {cards.map((c) => (
            <div key={c.k} className="rounded-xl border border-border bg-white/[0.04] p-3">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-xs font-semibold">{c.emoji} {c.label}</span>
                <CopyButton tiny text={r[c.k]} />
              </div>
              <p className="whitespace-pre-line text-sm">{r[c.k]}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
