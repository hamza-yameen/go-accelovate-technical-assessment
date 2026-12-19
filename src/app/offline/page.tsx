import { WifiOffIcon } from "lucide-react";
import { RetryButton } from "@/components/pwa/retry-button";

export const metadata = { title: "Offline · Resource Directory" };

// The service worker shows this page when a page can't load because there's no connection.
// It is cached when the service worker installs, so it must not need any data.
export default function OfflinePage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-4 px-[clamp(1rem,4vw,2rem)] py-12 text-center">
      <WifiOffIcon className="size-12 text-muted-foreground" aria-hidden />
      <h1 className="text-[clamp(1.375rem,1.1rem+1vw,1.875rem)] font-semibold tracking-tight text-balance">
        You&apos;re offline
      </h1>
      <p className="text-muted-foreground">
        We can&apos;t reach Resource Directory right now. Check your Wi-Fi or mobile data, then try
        again. Pages you opened recently may still work.
      </p>
      <RetryButton />
    </main>
  );
}
