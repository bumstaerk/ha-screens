import { useCallback, useEffect, useState } from "react";
import { useHass } from "./HassProvider";
import type { Screen } from "../../shared/screen";

/** The saved screens, with create and delete that refresh the list. */
export function useScreens() {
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

  return {
    screens,
    error,
    create: async (name: string) => {
      const screen = await api.createScreen({ name });
      await reload();
      return screen;
    },
    remove: async (id: string) => {
      await api.deleteScreen(id);
      await reload();
    },
  };
}
