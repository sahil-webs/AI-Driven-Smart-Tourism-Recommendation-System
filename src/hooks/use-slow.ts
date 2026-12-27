import { useEffect, useState } from "react";

/** True once `loading` has lasted a while, for example because the free server was asleep. */
export function useSlow(loading: boolean, afterMs = 8000) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!loading) return;
    const timer = setTimeout(() => setSlow(true), afterMs);
    return () => {
      clearTimeout(timer);
      setSlow(false);
    };
  }, [loading, afterMs]);
  return slow;
}
