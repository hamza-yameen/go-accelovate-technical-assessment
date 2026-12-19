"use client";

import posthog from "posthog-js";
import { useEffect } from "react";

export function PostHogInit() {
  useEffect(() => {
    const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
    if (!key || posthog.__loaded) return;
    posthog.init(key, {
      api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST,
      capture_pageview: "history_change",
      person_profiles: "identified_only",
    });
  }, []);
  return null;
}
