import { createFileRoute } from "@tanstack/react-router";
import { LandingPage } from "@/components/site/LandingPage";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "CaptionCraft AI — Instant captions, hashtags, viral scoring" },
      { name: "description", content: "Upload any image and get 25+ scroll-stopping captions, smart hashtags, and a viral score in seconds. Powered by Computer Vision + LLMs." },
      { property: "og:title", content: "CaptionCraft AI" },
      { property: "og:description", content: "AI-powered captions, hashtags and viral scoring for every platform." },
    ],
  }),
  component: LandingPage,
});
