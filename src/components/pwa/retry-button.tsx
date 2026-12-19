"use client";

import { RotateCwIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

function retry() {
  const from = new URLSearchParams(window.location.search).get("from") ?? "/";
  window.location.href = from.startsWith("/") && !from.startsWith("//") ? from : "/";
}

export function RetryButton() {
  return (
    <Button className="min-h-11" onClick={retry}>
      <RotateCwIcon aria-hidden />
      Try again
    </Button>
  );
}
