/** The price lives on a swing tag, because that's where you look for it in a shop. */
export function PriceTag({
  price,
  was,
  note,
  size = "md",
  className = "",
  tone = "khadi",
}: {
  price: string;
  was?: string | null;
  note?: string | null;
  size?: "sm" | "md" | "lg";
  className?: string;
  tone?: "khadi" | "lac";
}) {
  // "Rs 18,900" needs a smaller hand than "$189".
  const step = price.length <= 6 ? 0 : price.length <= 8 ? 1 : price.length <= 10 ? 2 : 3;
  const s = {
    sm: { box: "w-[5.9rem] pt-7 pb-3 px-1.5", price: ["text-[1.3rem]", "text-[1.05rem]", "text-[0.88rem]", "text-[0.78rem]"][step], hole: "4px" },
    md: { box: "w-[7.6rem] pt-10 pb-4 px-2", price: ["text-[1.75rem]", "text-[1.35rem]", "text-[1.12rem]", "text-[0.95rem]"][step], hole: "5px" },
    lg: { box: "w-[9.4rem] pt-12 pb-5 px-2.5", price: ["text-[2.15rem]", "text-[1.65rem]", "text-[1.4rem]", "text-[1.15rem]"][step], hole: "6px" },
  }[size];
  return (
    <span
      className={`swing-tag tnum flex flex-col items-center justify-end text-center leading-none ${s.box} ${
        tone === "khadi" ? "bg-khadi text-kohl" : "bg-lac text-khadi"
      } ${className}`}
      style={{ ["--hole" as string]: s.hole, ["--hole-y" as string]: size === "sm" ? "17%" : "16%" }}
    >
      <span className={`font-bold ${s.price}`} style={{ fontStretch: "118%", letterSpacing: "-0.03em" }}>
        {price}
      </span>
      {was && (
        <s className="mt-1.5 text-[0.85rem] opacity-70">
          <span className="sr-only">Was </span>
          {was}
        </s>
      )}
      {note && <span className={`mt-1.5 text-[0.82rem] font-semibold ${tone === "khadi" ? "text-sindoor-deep" : ""}`}>{note}</span>}
    </span>
  );
}
