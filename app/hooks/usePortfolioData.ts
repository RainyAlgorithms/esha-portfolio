"use client";

import { useEffect, useState } from "react";

export function usePortfolioData<T>(endpoint: "projects" | "experience" | "skills" | "hackathons") {
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    fetch(`/api/${endpoint}`, { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error(`API returned ${res.status}`);
        const body: unknown = await res.json();
        if (!Array.isArray(body)) throw new Error("Unexpected API response");
        return body as T[];
      })
      .then(setData)
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : "Could not load data");
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [endpoint]);

  return { data, loading, error };
}
