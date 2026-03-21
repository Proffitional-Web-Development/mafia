import { useState, useEffect } from "react";
import { useAdapter } from "../providers/AdapterProvider";
import type { GameAdapter } from "../adapters/types";

/**
 * Generic hook for adapter subscriptions. Calls the subscribe method,
 * stores the latest value in state, and cleans up on unmount.
 */
export function useAdapterSubscription<T>(
  subscribe: (adapter: GameAdapter) => (callback: (data: T) => void) => () => void,
  initialValue: T
): T {
  const adapter = useAdapter();
  const [value, setValue] = useState<T>(initialValue);

  useEffect(() => {
    const subscribeFn = subscribe(adapter);
    const unsubscribe = subscribeFn((data) => {
      setValue(data);
    });
    return unsubscribe;
  }, [adapter, subscribe]);

  return value;
}
