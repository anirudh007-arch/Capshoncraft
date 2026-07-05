import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export const Route = createFileRoute("/auth/callback")({
  component: AuthCallback,
});

function AuthCallback() {
  const navigate = useNavigate();

  useEffect(() => {
    // supabase-js parses the ?code=/#access_token= it finds in the URL and
    // exchanges it for a session automatically (detectSessionInUrl is on by
    // default). We just wait for that to resolve, then move on.
    supabase.auth.getSession().then(({ data, error }) => {
      if (error || !data.session) {
        toast.error(error?.message ?? "Could not complete sign-in.");
        navigate({ to: "/auth", replace: true });
        return;
      }
      navigate({ to: "/app", replace: true });
    });
  }, [navigate]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <p className="text-sm text-muted-foreground">Signing you in…</p>
    </div>
  );
}
