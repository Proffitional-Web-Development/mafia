import { createContext, useContext, type ReactNode } from "react";
import type { GameAdapter } from "../adapters/types";

const AdapterContext = createContext<GameAdapter | null>(null);

export function AdapterProvider({
  adapter,
  children,
}: {
  adapter: GameAdapter;
  children: ReactNode;
}) {
  return (
    <AdapterContext.Provider value={adapter}>
      {children}
    </AdapterContext.Provider>
  );
}

export function useAdapter(): GameAdapter {
  const ctx = useContext(AdapterContext);
  if (!ctx) throw new Error("useAdapter must be used within AdapterProvider");
  return ctx;
}
