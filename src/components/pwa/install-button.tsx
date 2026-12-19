"use client";

import { DownloadIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

type InstallPromptEvent = Event & { prompt: () => Promise<void> };

// Shows "Install app" only where the browser offers an install prompt (Chrome, Edge,
// Android). Safari has no prompt; there people use Share > Add to Home Screen.
export function InstallButton() {
  const [prompt, setPrompt] = useState<InstallPromptEvent | null>(null);

  useEffect(() => {
    const ready = (event: Event) => {
      event.preventDefault(); // keep the browser's mini-infobar from showing; we offer a button
      setPrompt(event as InstallPromptEvent);
    };
    const installed = () => setPrompt(null);
    window.addEventListener("beforeinstallprompt", ready);
    window.addEventListener("appinstalled", installed);
    return () => {
      window.removeEventListener("beforeinstallprompt", ready);
      window.removeEventListener("appinstalled", installed);
    };
  }, []);

  if (!prompt) return null;
  return (
    <Button
      variant="outline"
      className="min-h-11"
      onClick={async () => {
        await prompt.prompt();
        setPrompt(null); // the prompt can only be used once
      }}
    >
      <DownloadIcon aria-hidden />
      Install app
    </Button>
  );
}
