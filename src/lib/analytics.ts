// Sends an event to PostHog once it is set up (the analytics step adds the script).
// Until then window.posthog doesn't exist and this does nothing.
export function captureEvent(name: string, properties: Record<string, unknown>) {
  const posthog = (window as { posthog?: { capture: (n: string, p: object) => void } }).posthog;
  posthog?.capture(name, properties);
}
