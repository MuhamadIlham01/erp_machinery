import { createContext,  useCallback, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { api } from "../../api/client";
import { setDateFormat } from "../../lib/format";
import type { PublicSettings } from "../../types/models";
import { useAuth } from "../auth/AuthContext";

type State = { settings: PublicSettings | null; loading: boolean; refresh: () => Promise<void> };
const Ctx = createContext<State | null>(null);

export function AppSettingsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [settings, setSettings] = useState<PublicSettings | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const s = await api<PublicSettings>("/settings/public");
      setDateFormat(s.dateFormat);
      setSettings(s);
    } catch {
      setSettings(null); // pakai nilai bawaan jika gagal dimuat
    }
  }, []);

  useEffect(() => {
    if (!user) {
      setSettings(null);
      return;
    }
    setLoading(true);
    refresh().finally(() => setLoading(false));
  }, [user?.id, refresh]); // eslint-disable-line react-hooks/exhaustive-deps

  return <Ctx.Provider value={{ settings, loading, refresh }}>{children}</Ctx.Provider>;
}

export function useAppSettings() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAppSettings harus dipakai di dalam AppSettingsProvider");
  return ctx;
}