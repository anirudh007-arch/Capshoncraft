import { Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import {
  Sparkles, Eye, Zap, Globe, Hash, Heart, BarChart3,
  Instagram, Linkedin, Twitter, Facebook, Check, ArrowRight,
} from "lucide-react";

export function LandingPage() {
  return (
    <div className="relative min-h-screen overflow-hidden bg-background text-foreground">
      <Navbar />
      <Hero />
      <LogosStrip />
      <Features />
      <Demo />
      <Platforms />
      <Testimonials />
      <Pricing />
      <CTA />
      <Footer />
    </div>
  );
}

function Navbar() {
  return (
    <header className="sticky top-0 z-50">
      <div className="glass-strong mx-auto mt-4 flex w-[min(1100px,calc(100%-2rem))] items-center justify-between rounded-full px-5 py-2.5">
        <Link to="/" className="flex items-center gap-2 font-semibold tracking-tight">
          <span className="grid size-8 place-items-center rounded-full bg-grad-brand shadow-glow">
            <Sparkles className="size-4 text-white" />
          </span>
          CaptionCraft <span className="text-muted-foreground">AI</span>
        </Link>
        <nav className="hidden gap-7 text-sm text-muted-foreground md:flex">
          <a href="#features" className="hover:text-foreground">Features</a>
          <a href="#demo" className="hover:text-foreground">Demo</a>
          <a href="#pricing" className="hover:text-foreground">Pricing</a>
        </nav>
        <div className="flex items-center gap-2">
          <Link to="/auth" className="hidden text-sm text-muted-foreground hover:text-foreground sm:inline">Sign in</Link>
          <Link to="/auth" className="rounded-full bg-grad-brand px-4 py-1.5 text-sm font-semibold text-white shadow-glow">
            Start free
          </Link>
        </div>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section className="relative px-6 pt-24 pb-16 md:pt-32 md:pb-24">
      <div className="pointer-events-none absolute inset-0 bg-grad-mesh opacity-90" />
      <div className="pointer-events-none absolute left-1/2 top-20 -z-10 h-[600px] w-[1200px] -translate-x-1/2 rounded-[100%] bg-[oklch(0.72_0.21_310/0.18)] blur-3xl" />

      <div className="relative mx-auto max-w-5xl text-center">
        <motion.div
          initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}
          className="glass mx-auto mb-6 inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs"
        >
          <span className="size-1.5 rounded-full bg-[oklch(0.78_0.16_210)]" />
          AI Creator OS — one image, every format
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.05 }}
          className="text-balance text-5xl font-bold leading-[1.05] tracking-tight md:text-7xl"
        >
          Captions, reels, carousels, stickers &{" "}
          <span className="text-gradient">music</span>
          <br className="hidden md:block" /> from a single image.
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.15 }}
          className="mx-auto mt-6 max-w-2xl text-pretty text-lg text-muted-foreground"
        >
          Drop an image. Get 25+ captions, platform-tuned posts, smart hashtags, 5-slide carousels,
          reel scripts, sticker packs, and music recommendations — your full content studio in one tab.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.25 }}
          className="mt-9 flex flex-wrap items-center justify-center gap-3"
        >
          <Link to="/auth" className="group inline-flex items-center gap-2 rounded-full bg-grad-brand px-6 py-3 text-sm font-semibold text-white shadow-glow">
            Try it free <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
          <a href="#demo" className="rounded-full border border-border px-6 py-3 text-sm font-semibold text-foreground hover:bg-white/5">
            See the demo
          </a>
        </motion.div>

        <p className="mt-4 text-xs text-muted-foreground">No credit card required · 5 languages · Works on JPG, PNG, WEBP</p>
      </div>

      <HeroVisual />
    </section>
  );
}

function HeroVisual() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.4 }}
      className="relative mx-auto mt-16 max-w-5xl"
    >
      <div className="glass-strong rounded-3xl p-3 shadow-soft md:p-4">
        <div className="grid gap-3 md:grid-cols-[1.2fr_1fr]">
          <div className="relative aspect-[16/11] overflow-hidden rounded-2xl">
            <div
              className="absolute inset-0"
              style={{
                backgroundImage:
                  "radial-gradient(120% 80% at 20% 0%, oklch(0.78 0.18 30 / 0.7), transparent 60%), radial-gradient(120% 80% at 100% 100%, oklch(0.72 0.21 310 / 0.8), transparent 60%), linear-gradient(180deg, oklch(0.35 0.12 290), oklch(0.18 0.08 280))",
              }}
            />
            <div className="absolute inset-0 grid place-items-center text-white/80">
              <div className="text-center">
                <Sparkles className="mx-auto size-10 animate-float-slow" />
                <p className="mt-3 text-sm uppercase tracking-[0.3em]">Your image</p>
              </div>
            </div>
            <div className="absolute left-3 top-3 glass rounded-full px-3 py-1 text-xs">Beach · Sunset</div>
            <div className="absolute right-3 top-3 glass rounded-full px-3 py-1 text-xs">Mood: Calm · Romantic</div>
          </div>

          <div className="flex flex-col gap-3 p-2">
            {[
              { tag: "Instagram", text: "Chasing sunsets and collecting memories 🌅✨" },
              { tag: "Professional", text: "Capturing the beauty of nature's evening masterpiece." },
              { tag: "Funny", text: "Me pretending this wasn't my 97th attempt 😂" },
              { tag: "Minimal", text: "Golden hour." },
            ].map((c, i) => (
              <motion.div
                key={c.tag}
                initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.6 + i * 0.12 }}
                className="glass rounded-xl px-4 py-3"
              >
                <div className="text-[10px] uppercase tracking-widest text-muted-foreground">{c.tag}</div>
                <div className="mt-1 text-sm">{c.text}</div>
              </motion.div>
            ))}
            <div className="glass mt-auto flex items-center justify-between rounded-xl px-4 py-3">
              <div>
                <div className="text-[10px] uppercase tracking-widest text-muted-foreground">Viral score</div>
                <div className="text-xl font-bold text-gradient">87 / 100</div>
              </div>
              <div className="h-2 w-32 overflow-hidden rounded-full bg-white/5">
                <div className="h-full w-[87%] bg-grad-brand" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function LogosStrip() {
  const items = ["#WanderlustDaily", "@studio.noir", "Lumen Coffee", "Atlas Travel", "Maven Press", "Nordic Lens"];
  return (
    <section className="border-y border-border/60 bg-white/[0.015] py-6">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-10 gap-y-3 px-6 text-sm text-muted-foreground">
        <span className="text-xs uppercase tracking-widest">Trusted by creators at</span>
        {items.map((i) => <span key={i} className="font-display font-medium">{i}</span>)}
      </div>
    </section>
  );
}

function Features() {
  const items = [
    { icon: Eye, title: "Deep vision analysis", desc: "Detect objects, scene, activities, mood, colors and environment in one pass." },
    { icon: Zap, title: "5 caption styles × 5", desc: "Instagram, Professional, Funny, Motivational, Minimal — 25 captions per image." },
    { icon: Hash, title: "Smart hashtag mix", desc: "Trending + niche + broad, tuned to the image's vibe — never spammy." },
    { icon: Globe, title: "Multi-language", desc: "Generate in English, Hindi, Tamil, Spanish or French — one click." },
    { icon: BarChart3, title: "Viral score", desc: "Engagement, creativity and virality scoring so you ship the best one." },
    { icon: Heart, title: "Save & history", desc: "Favorite captions, revisit past uploads, regenerate without re-uploading." },
  ];
  return (
    <section id="features" className="px-6 py-24">
      <div className="mx-auto max-w-6xl">
        <SectionHeading
          eyebrow="What you get"
          title="A caption studio, not a chatbot."
          subtitle="Every feature built around how creators actually post."
        />
        <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {items.map((it, i) => (
            <motion.div
              key={it.title}
              initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }} transition={{ duration: 0.5, delay: i * 0.05 }}
              className="glass group rounded-2xl p-6 transition-colors hover:bg-white/[0.06]"
            >
              <div className="grid size-11 place-items-center rounded-xl bg-grad-brand/20 text-foreground ring-1 ring-white/10">
                <it.icon className="size-5" />
              </div>
              <h3 className="mt-4 text-lg font-semibold">{it.title}</h3>
              <p className="mt-1.5 text-sm text-muted-foreground">{it.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Demo() {
  return (
    <section id="demo" className="px-6 py-24">
      <div className="mx-auto max-w-6xl">
        <SectionHeading
          eyebrow="How it works"
          title="Three steps from photo to post."
          subtitle="No prompt engineering. No options to fiddle with. Just drop and copy."
        />
        <div className="mt-14 grid gap-6 md:grid-cols-3">
          {[
            { n: "01", t: "Drop your image", d: "JPG, PNG or WEBP up to 10MB. Drag, paste, or browse." },
            { n: "02", t: "Vision + LLM run", d: "We analyze the image and generate captions, hashtags and scores in seconds." },
            { n: "03", t: "Copy & post", d: "One-click copy, per-platform variants, regenerate on demand, save favorites." },
          ].map((s) => (
            <div key={s.n} className="glass relative overflow-hidden rounded-2xl p-6">
              <div className="text-5xl font-bold text-gradient opacity-90">{s.n}</div>
              <h3 className="mt-3 text-lg font-semibold">{s.t}</h3>
              <p className="mt-1.5 text-sm text-muted-foreground">{s.d}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Platforms() {
  const items = [
    { icon: Instagram, name: "Instagram", style: "Punchy, emoji-friendly, hashtag-ready" },
    { icon: Linkedin, name: "LinkedIn", style: "Story-driven, professional, no spam tags" },
    { icon: Twitter, name: "X / Twitter", style: "<240 chars, sharp, made to retweet" },
    { icon: Facebook, name: "Facebook", style: "Warm, conversational, community-first" },
  ];
  return (
    <section className="px-6 py-24">
      <div className="mx-auto max-w-6xl">
        <SectionHeading eyebrow="Multi-platform" title="One image. Four voices." subtitle="Each platform gets copy tuned to how people actually read it." />
        <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {items.map((p) => (
            <div key={p.name} className="glass flex flex-col gap-3 rounded-2xl p-6">
              <p.icon className="size-6 text-[oklch(0.78_0.16_210)]" />
              <div className="text-lg font-semibold">{p.name}</div>
              <p className="text-sm text-muted-foreground">{p.style}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Testimonials() {
  const items = [
    { q: "Replaced my entire copywriting workflow. The viral score is uncanny.", a: "Priya R.", role: "Travel creator · 142K" },
    { q: "Finally a tool that writes captions that don't sound like ChatGPT.", a: "Marco V.", role: "Founder, Lumen Studio" },
    { q: "The platform-specific variants alone are worth it. LinkedIn captions actually feel professional.", a: "Aisha K.", role: "Brand Lead" },
  ];
  return (
    <section className="px-6 py-24">
      <div className="mx-auto max-w-6xl">
        <SectionHeading eyebrow="Loved by creators" title="Words from real users." />
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {items.map((t) => (
            <div key={t.a} className="glass rounded-2xl p-6">
              <p className="text-pretty text-base leading-relaxed">"{t.q}"</p>
              <div className="mt-5 flex items-center gap-3">
                <div className="grid size-10 place-items-center rounded-full bg-grad-brand text-sm font-bold text-white">
                  {t.a[0]}
                </div>
                <div>
                  <div className="text-sm font-semibold">{t.a}</div>
                  <div className="text-xs text-muted-foreground">{t.role}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Pricing() {
  const tiers = [
    { name: "Free", price: "$0", desc: "Get started, forever.", features: ["20 generations / mo", "5 caption styles", "All 5 languages", "Viral scoring"], cta: "Start free" },
    { name: "Creator", price: "$12", desc: "For active creators.", features: ["500 generations / mo", "Per-platform copy", "Save & history", "Priority models"], cta: "Go Creator", featured: true },
    { name: "Studio", price: "$39", desc: "For agencies & teams.", features: ["Unlimited generations", "Team workspace", "Brand voice memory", "Analytics dashboard"], cta: "Try Studio" },
  ];
  return (
    <section id="pricing" className="px-6 py-24">
      <div className="mx-auto max-w-6xl">
        <SectionHeading eyebrow="Pricing" title="Simple, generous, scales with you." />
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {tiers.map((t) => (
            <div key={t.name} className={`relative rounded-2xl p-7 ${t.featured ? "glass-strong shadow-glow ring-1 ring-[oklch(0.72_0.21_310/0.6)]" : "glass"}`}>
              {t.featured && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-grad-brand px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-white">
                  Most popular
                </div>
              )}
              <div className="text-sm uppercase tracking-widest text-muted-foreground">{t.name}</div>
              <div className="mt-2 flex items-baseline gap-1">
                <div className="text-4xl font-bold">{t.price}</div>
                <div className="text-sm text-muted-foreground">/month</div>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">{t.desc}</p>
              <ul className="mt-6 space-y-2.5 text-sm">
                {t.features.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <Check className="mt-0.5 size-4 text-[oklch(0.78_0.16_210)]" /> {f}
                  </li>
                ))}
              </ul>
              <Link
                to="/auth"
                className={`mt-7 block w-full rounded-full px-5 py-3 text-center text-sm font-semibold ${t.featured ? "bg-grad-brand text-white shadow-glow" : "border border-border hover:bg-white/5"}`}
              >
                {t.cta}
              </Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function CTA() {
  return (
    <section className="px-6 pb-24">
      <div className="relative mx-auto max-w-5xl overflow-hidden rounded-3xl p-12 text-center glass-strong shadow-glow">
        <div className="pointer-events-none absolute inset-0 bg-grad-mesh opacity-70" />
        <div className="relative">
          <h2 className="text-balance text-3xl font-bold md:text-5xl">Your next post is one upload away.</h2>
          <p className="mx-auto mt-3 max-w-xl text-muted-foreground">Try CaptionCraft AI free. No card, no setup, no learning curve.</p>
          <Link to="/auth" className="mt-7 inline-flex items-center gap-2 rounded-full bg-grad-brand px-7 py-3 text-sm font-semibold text-white shadow-glow">
            Start crafting <ArrowRight className="size-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="border-t border-border/60 px-6 py-10 text-sm text-muted-foreground">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 sm:flex-row">
        <div className="flex items-center gap-2">
          <span className="grid size-7 place-items-center rounded-full bg-grad-brand"><Sparkles className="size-3.5 text-white" /></span>
          <span className="font-semibold text-foreground">CaptionCraft AI</span>
          <span>· © {new Date().getFullYear()}</span>
        </div>
        <div className="flex items-center gap-6">
          <a href="#features" className="hover:text-foreground">Features</a>
          <a href="#pricing" className="hover:text-foreground">Pricing</a>
          <Link to="/auth" className="hover:text-foreground">Sign in</Link>
        </div>
      </div>
    </footer>
  );
}

function SectionHeading({ eyebrow, title, subtitle }: { eyebrow: string; title: string; subtitle?: string }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <div className="inline-flex items-center gap-2 rounded-full glass px-3 py-1 text-xs uppercase tracking-widest text-muted-foreground">
        {eyebrow}
      </div>
      <h2 className="mt-4 text-balance text-3xl font-bold tracking-tight md:text-5xl">{title}</h2>
      {subtitle && <p className="mt-3 text-pretty text-muted-foreground">{subtitle}</p>}
    </div>
  );
}
