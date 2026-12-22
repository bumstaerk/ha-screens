import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { useHass } from "./HassProvider";
import type { Screen, ScreenPatch } from "../../shared/screen";

interface Screens {
  screens: Screen[] | null;
  error: string | null;
  reload: () => Promise<void>;
  create: (name: string) => Promise<Screen>;
  update: (id: string, patch: ScreenPatch) => Promise<Screen>;
  remove: (id: string) => Promise<void>;
}

const ScreensContext = createContext<Screens | null>(null);

/** The saved screens, loaded once and shared by the top bar's tabs and the pages. */
export function ScreensProvider({ children }: { children: ReactNode }) {
  const { api } = useHass();
  const [screens, setScreens] = useState<Screen[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(
    () =>
      api.listScreens().then(
        (list) => {
          setScreens(list);
          setError(null);
        },
        (e: Error) => setError(e.message),
      ),
    [api],
  );

  useEffect(() => {
    reload();
  }, [reload]);

  const value: Screens = {
    screens,
    error,
    reload,
    create: async (name) => {
      const s = await api.createScreen({ name });
      await reload();
      return s;
    },
    update: async (id, patch) => {
      const s = await api.updateScreen(id, patch);
      await reload();
      return s;
    },
    remove: async (id) => {
      await api.deleteScreen(id);
      await reload();
    },
  };
  return <ScreensContext.Provider value={value}>{children}</ScreensContext.Provider>;
}

export function useScreens(): Screens {
  const ctx = useContext(ScreensContext);
  if (!ctx) throw new Error("useScreens() outside <ScreensProvider>");
  return ctx;
}
