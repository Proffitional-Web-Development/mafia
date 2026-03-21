import { createContext, useContext, useState, useCallback, type ReactNode } from "react";
import type { GameAdapter } from "../adapters/types";
import { AdapterProvider } from "./AdapterProvider";

interface AdapterManagerContextValue {
  setAdapter: (adapter: GameAdapter) => void;
  clearAdapter: () => Promise<void>;
  hasAdapter: boolean;
}

const AdapterManagerContext = createContext<AdapterManagerContextValue | null>(null);

export function AdapterManager({ children }: { children: ReactNode }) {
  const [adapter, setAdapterState] = useState<GameAdapter | null>(null);

  const setAdapter = useCallback((a: GameAdapter) => {
    setAdapterState(a);
  }, []);

  const clearAdapter = useCallback(async () => {
    if (adapter) {
      try {
        await adapter.disconnect();
      } catch {
        // ignore disconnect errors during cleanup
      }
    }
    setAdapterState(null);
  }, [adapter]);

  const value: AdapterManagerContextValue = {
    setAdapter,
    clearAdapter,
    hasAdapter: adapter !== null,
  };

  return (
    <AdapterManagerContext.Provider value={value}>
      {adapter ? (
        <AdapterProvider adapter={adapter}>{children}</AdapterProvider>
      ) : (
        children
      )}
    </AdapterManagerContext.Provider>
  );
}

export function useAdapterManager(): AdapterManagerContextValue {
  const ctx = useContext(AdapterManagerContext);
  if (!ctx) throw new Error("useAdapterManager must be used within AdapterManager");
  return ctx;
}
