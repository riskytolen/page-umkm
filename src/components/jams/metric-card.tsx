import type { ComponentType, ReactNode } from "react";
import { cn } from "@/lib/utils";

export type MetricTone = "teal" | "blue" | "amber" | "grape" | "danger";

const tones: Record<MetricTone, { accent: string; tint: string }> = {
  teal: { accent: "#26aa91", tint: "#e1f7f0" },
  blue: { accent: "#3983f9", tint: "#eaf2ff" },
  amber: { accent: "#dba120", tint: "#fff5d9" },
  grape: { accent: "#9360ee", tint: "#f1e9ff" },
  danger: { accent: "#c2553f", tint: "#fdeae6" },
};

type IconType = ComponentType<{ className?: string; strokeWidth?: number }>;

export function MetricCard({
  label,
  value,
  trend,
  trendLabel,
  tone = "teal",
  icon: Icon,
  spark = true,
  className,
  footer,
}: {
  label: string;
  value: ReactNode;
  trend?: string;
  trendLabel?: string;
  tone?: MetricTone;
  icon: IconType;
  spark?: boolean;
  className?: string;
  footer?: ReactNode;
}) {
  const { accent, tint } = tones[tone];
  return (
    <div
      className={cn(
        "relative min-h-[132px] overflow-hidden rounded-panel bg-white p-[13px] min-[1100px]:min-h-[150px] min-[1100px]:p-[18px] xl:min-h-[164px] xl:p-[22px]",
        className,
      )}
    >
      <div
        className="absolute top-2.5 right-2.5 grid size-[26px] place-items-center rounded-full min-[1100px]:top-[15px] min-[1100px]:right-[15px] min-[1100px]:size-[35px]"
        style={{ backgroundColor: tint, color: accent, boxShadow: `0 0 0 5px ${tint}80` }}
      >
        <Icon className="size-[14px] min-[1100px]:size-[17px]" strokeWidth={1.7} />
      </div>
      <div className="mt-1 text-[22px] leading-tight font-semibold tracking-[-1px] min-[1100px]:text-[24px] xl:text-[29px]">
        {value}
      </div>
      <div className="mt-1 max-w-[70%] text-[11px] text-[#7d8987]">
        {label}
      </div>
      {footer ?? (
        <div className="absolute bottom-[13px] left-[13px] flex items-center gap-1.5 text-[9px] text-[#95a09d] min-[1100px]:bottom-[18px] min-[1100px]:left-[18px] min-[1100px]:text-[10px]">
          {trend ? (
            <span
              className="rounded-full px-[7px] py-1 text-[9px] font-semibold whitespace-nowrap sm:text-[10px]"
              style={{ backgroundColor: tint, color: accent }}
            >
              {trend}
            </span>
          ) : null}
          {trendLabel}
        </div>
      )}
      {spark ? (
        <Spark tone={tone} className="absolute right-2.5 bottom-4 h-[40px] w-[29%] max-w-[90px] min-[1100px]:right-3.5 min-[1100px]:h-[52px] min-[1100px]:w-[34%]" />
      ) : null}
    </div>
  );
}

function Spark({ tone, className }: { tone: MetricTone; className?: string }) {
  const stroke = tones[tone].accent;
  if (tone === "blue") {
    return (
      <svg viewBox="0 0 90 55" className={className} aria-hidden="true">
        <g fill="#deebff">
          {[
            [2, 40, 12],
            [15, 30, 22],
            [28, 35, 17],
            [41, 22, 30],
            [54, 27, 25],
            [67, 16, 36],
          ].map(([x, y, h]) => (
            <rect key={x} x={x} y={y} width="8" height={h} rx="2" />
          ))}
        </g>
        <rect x="80" y="5" width="8" height="47" rx="2" fill={stroke} />
      </svg>
    );
  }
  if (tone === "amber") {
    return (
      <svg viewBox="0 0 90 55" className={className} aria-hidden="true">
        <rect x="4" y="8" width="30" height="44" rx="5" fill="#f8c332" />
        <rect x="33" y="20" width="29" height="32" rx="5" fill="#ffedb5" />
        <rect x="61" y="33" width="25" height="19" rx="5" fill="#fff4d3" />
      </svg>
    );
  }
  if (tone === "grape" || tone === "danger") {
    return (
      <svg viewBox="0 0 90 55" className={className} aria-hidden="true">
        <path
          d="M4 31v12m10-20v27m10-15v9m10-29v36m10-30v25m10-44v49m10-34v27m10-20v11m10-27v36"
          stroke={stroke}
          strokeWidth="4"
          strokeLinecap="round"
          fill="none"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 90 55" className={className} aria-hidden="true">
      <path d="M8 48a37 37 0 0174 0" fill="none" stroke="#e7f5f0" strokeWidth="11" />
      <path d="M8 48a37 37 0 0157-31" fill="none" stroke="#49c6aa" strokeWidth="11" />
      <path d="M20 48a25 25 0 0142-18" fill="none" stroke="#a1e2d4" strokeWidth="7" />
    </svg>
  );
}
