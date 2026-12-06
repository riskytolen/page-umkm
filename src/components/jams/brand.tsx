import { cn } from "@/lib/utils";

export function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("size-6", className)}
      aria-hidden="true"
    >
      <path d="M3 5h13l-4 6H7l-4 7h7l4-6h4l3-7M11 19h10" />
    </svg>
  );
}

export function Brand() {
  return (
    <div className="flex items-center gap-2.5 px-2.5 pb-6">
      <div className="grid size-[35px] place-items-center rounded-[9px] bg-brand text-white">
        <BrandMark />
      </div>
      <div className="min-w-0">
        <b className="block truncate text-[17px] leading-none tracking-[-0.6px]">
          JAMS Logistics
        </b>
        <small className="mt-1 block text-[10px] text-ink-muted">SDD UMKM</small>
      </div>
    </div>
  );
}
