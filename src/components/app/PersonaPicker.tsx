import { useEffect, useState } from "react";
import { PERSONAS, type PersonaId } from "@/lib/persona";
import { User } from "lucide-react";

const KEY = "capshon.persona";

export function usePersona(): [PersonaId, (id: PersonaId) => void] {
  const [id, setId] = useState<PersonaId>("default");
  useEffect(() => {
    if (typeof window === "undefined") return;
    const v = window.localStorage.getItem(KEY) as PersonaId | null;
    if (v) setId(v);
  }, []);
  const update = (v: PersonaId) => {
    setId(v);
    if (typeof window !== "undefined") window.localStorage.setItem(KEY, v);
  };
  return [id, update];
}

export function PersonaPicker({ compact = false }: { compact?: boolean }) {
  const [id, setId] = usePersona();
  return (
    <label
      className={`inline-flex items-center gap-2 rounded-full border border-border bg-white/5 ${
        compact ? "px-2.5 py-1 text-[11px]" : "px-3 py-1.5 text-xs"
      }`}
      title="Persona — adapts captions, songs, and hashtags"
    >
      <User className="size-3.5" />
      <select
        value={id}
        onChange={(e) => setId(e.target.value as PersonaId)}
        className="bg-transparent outline-none"
      >
        {PERSONAS.map((p) => (
          <option key={p.id} value={p.id} className="bg-card">
            {p.emoji} {p.label}
          </option>
        ))}
      </select>
    </label>
  );
}
