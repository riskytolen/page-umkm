import { cn } from "@/lib/utils";
import { initials } from "@/lib/jams/format";

const sizes = {
  xs: "size-7 text-[10px]",
  sm: "size-[30px] text-[10px]",
  md: "size-[34px] text-[11px]",
  lg: "size-11 text-[13px]",
  xl: "size-14 text-base",
};

export function Avatar({
  name,
  size = "md",
  className,
  tone = "mint",
}: {
  name: string;
  size?: keyof typeof sizes;
  className?: string;
  tone?: "mint" | "blue" | "amber" | "grape";
}) {
  const palette = {
    mint: "bg-[#dcefe7] text-[#377c68]",
    blue: "bg-[#e3edff] text-[#3974d9]",
    amber: "bg-[#fff2d2] text-[#a87a1c]",
    grape: "bg-[#efe6ff] text-[#7c4bd8]",
  } as const;
  return (
    <span
      className={cn(
        "grid shrink-0 place-items-center rounded-full font-bold select-none",
        sizes[size],
        palette[tone],
        className,
      )}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  );
}
