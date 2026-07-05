import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Sparkles, LayoutDashboard, Image as ImageIcon, Heart, LogOut, History, Music2, Film, LayoutGrid, Sticker, Laugh, Calendar, TrendingUp, Wrench, Archive } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { PersonaPicker } from "@/components/app/PersonaPicker";

const GROUPS: { label: string; links: { to: string; label: string; icon: any }[] }[] = [
  {
    label: "Create",
    links: [
      { to: "/app",      label: "Captions",  icon: Sparkles },
      { to: "/carousel", label: "Carousel",  icon: LayoutGrid },
      { to: "/reels",    label: "Reels",     icon: Film },
      { to: "/stickers", label: "Stickers",  icon: Sticker },
      { to: "/memes",    label: "Memes",     icon: Laugh },
      { to: "/music",    label: "Music",     icon: Music2 },
    ],
  },
  {
    label: "Plan",
    links: [
      { to: "/calendar", label: "Calendar",  icon: Calendar },
      { to: "/trends",   label: "Trends",    icon: TrendingUp },
      { to: "/toolkit",  label: "Toolkit",   icon: Wrench },
    ],
  },
  {
    label: "Insights",
    links: [
      { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { to: "/history",   label: "History",   icon: History },
      { to: "/saved",     label: "Saved",     icon: Heart },
      { to: "/vault",     label: "Vault",     icon: Archive },
    ],
  },
];

const ALL_LINKS = GROUPS.flatMap((g) => g.links);

export function AppShell({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [email, setEmail] = useState<string>("");

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? ""));
  }, []);

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="relative min-h-screen bg-background">
      <div className="pointer-events-none fixed inset-0 -z-10 bg-grad-mesh opacity-60" />
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/70 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link to="/app" className="flex items-center gap-2 font-semibold">
            <span className="grid size-8 place-items-center rounded-full bg-grad-brand shadow-glow">
              <Sparkles className="size-4 text-white" />
            </span>
            CapshonCraft <span className="hidden text-muted-foreground sm:inline">Studio</span>
          </Link>

          <nav className="hidden gap-3 lg:flex">
            {GROUPS.map((g) => (
              <div key={g.label} className="flex items-center gap-1">
                {g.links.map((l) => {
                  const active = pathname === l.to;
                  return (
                    <Link
                      key={l.to}
                      to={l.to}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs transition-colors ${
                        active ? "bg-white/10 text-foreground" : "text-muted-foreground hover:bg-white/5 hover:text-foreground"
                      }`}
                    >
                      <l.icon className="size-3.5" /> {l.label}
                    </Link>
                  );
                })}
              </div>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <PersonaPicker compact />
            <span className="hidden text-xs text-muted-foreground xl:inline">{email}</span>
            <button
              onClick={signOut}
              className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs hover:bg-white/5"
            >
              <LogOut className="size-3.5" /> Sign out
            </button>
          </div>
        </div>

        <nav className="flex gap-1 overflow-x-auto px-4 pb-2 lg:hidden">
          {ALL_LINKS.map((l) => {
            const active = pathname === l.to;
            return (
              <Link
                key={l.to}
                to={l.to}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs ${
                  active ? "bg-white/10 text-foreground" : "text-muted-foreground"
                }`}
              >
                <l.icon className="size-3.5" /> {l.label}
              </Link>
            );
          })}
        </nav>
      </header>

      <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}

export { ImageIcon };
