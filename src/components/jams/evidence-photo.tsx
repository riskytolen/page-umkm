import { ImageOff } from "lucide-react";
import { cn } from "@/lib/utils";

export function EvidencePhoto({
  url,
  label,
  className,
}: {
  url?: string;
  label: string;
  className?: string;
}) {
  if (!url) {
    return (
      <span
        className={cn(
          "inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#f3f5f5] px-2 text-[9px] text-ink-muted",
          className,
        )}
      >
        <ImageOff className="size-3" /> Tidak tersedia
      </span>
    );
  }

  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      title={`Buka ${label}`}
      aria-label={`Buka ${label}`}
      className={cn(
        "inline-flex size-10 overflow-hidden rounded-lg border border-line bg-[#f3f5f5] transition-transform hover:scale-[1.04] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
        className,
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={url}
        alt={label}
        className="h-full w-full object-cover"
        loading="lazy"
      />
    </a>
  );
}
