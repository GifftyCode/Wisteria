"use client";

import { useState } from "react";
import { Button, buttonClasses } from "@/components/ui/button";

export function ShareLinks({ url, title }: { url: string; title: string }) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
  }

  const targets = [
    ["LinkedIn", `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`],
    ["WhatsApp", `https://wa.me/?text=${encodeURIComponent(`${title} ${url}`)}`],
  ];

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-sm font-semibold">Share this role</span>
      <Button variant="ghost" className="px-4 py-2" onClick={copy}>
        {status === "copied" ? "Link copied" : "Copy link"}
      </Button>
      {targets.map(([label, href]) => (
        <a key={label} href={href} target="_blank" rel="noopener noreferrer" className={buttonClasses("ghost", "px-4 py-2")}>
          {label}
        </a>
      ))}
      {status === "failed" && <span className="w-full text-sm text-muted">Copy this address: {url}</span>}
    </div>
  );
}
