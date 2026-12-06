import type { ReactNode } from "react";
import { ShieldCheck } from "lucide-react";
import { BrandMark } from "@/components/jams/brand";

export function AuthShell({
  title,
  description,
  badge = "Akses internal",
  children,
  footer,
}: {
  title: string;
  description: string;
  badge?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <main className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-canvas px-4 py-10 sm:px-6">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute -top-40 left-1/2 h-[460px] w-[680px] -translate-x-1/2 rounded-full bg-brand/12 blur-3xl" />
        <div className="absolute right-[-12%] bottom-[-22%] h-[380px] w-[380px] rounded-full bg-[#dcefe7]/80 blur-3xl" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(16,42,37,0.025)_1px,transparent_1px),linear-gradient(to_bottom,rgba(16,42,37,0.025)_1px,transparent_1px)] bg-[size:44px_44px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_72%)]" />
      </div>

      <div className="relative w-full max-w-[420px]">
        <div className="mb-6 flex items-center justify-center gap-2.5">
          <div className="grid size-10 place-items-center rounded-[11px] bg-forest text-white shadow-[0_12px_28px_-14px_rgba(16,42,37,0.9)]">
            <BrandMark className="size-[22px]" />
          </div>
          <div>
            <b className="block text-[16px] leading-none tracking-[-0.45px] text-forest">
              JAMS Logistics
            </b>
            <small className="mt-1 block text-[9px] font-semibold tracking-[1.45px] text-ink-faint uppercase">
              Admin Portal
            </small>
          </div>
        </div>

        <section className="rounded-[20px] border border-white/80 bg-white/95 p-6 shadow-[0_28px_80px_-42px_rgba(16,42,37,0.55)] backdrop-blur-sm sm:p-8">
          <div className="mb-6">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-2.5 py-1 text-[10px] font-semibold text-brand-deep">
              <ShieldCheck className="size-3" />
              {badge}
            </span>
            <h1 className="mt-3 text-[22px] leading-tight font-semibold tracking-[-0.7px] text-forest">
              {title}
            </h1>
            <p className="mt-1.5 text-[12px] leading-relaxed text-ink-muted">
              {description}
            </p>
          </div>

          {children}
        </section>

        {footer}

        <p className="mt-6 text-center text-[10px] text-ink-faint">
          © 2026 JAMS Logistics · Same Day Delivery UMKM
        </p>
      </div>
    </main>
  );
}
