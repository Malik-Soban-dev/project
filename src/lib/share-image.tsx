import { ImageResponse } from "next/og";
import { house } from "./gable";

export const shareSize = { width: 1200, height: 630 };

/** The link preview people see in WhatsApp and Instagram: lettering on blue, photo and price on red. */
export function shareImage({ lines, photo, price }: { lines: string[]; photo?: string | null; price?: string | null }) {
  const g = house(lines, { width: 620, wall: [0, 330, 190, 132][lines.length] ?? 120, roof: 180 });
  const scale = Math.min(500 / g.width, 520 / g.height);
  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", background: "#bdcdd9" }}>
        <div style={{ display: "flex", width: 600, height: 630, alignItems: "flex-end", paddingLeft: 50 }}>
          <svg width={g.width * scale} height={g.height * scale} viewBox={`0 0 ${g.width} ${g.height}`}>
            <clipPath id="roof"><path d={g.clip} /></clipPath>
            <path d={g.d} fill="none" stroke="#4a0c1e" strokeWidth={g.stroke} strokeMiterlimit={3} clipPath="url(#roof)" />
          </svg>
        </div>
        <div style={{ display: "flex", position: "relative", width: 600, height: 630, background: "#4a0c1e", alignItems: "flex-end", justifyContent: "center" }}>
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photo} alt="" width={440} height={560} style={{ objectFit: "cover", clipPath: "polygon(50% 0, 100% 17%, 100% 100%, 0 100%, 0 17%)" }} />
          ) : (
            <div style={{ display: "flex", width: 440, height: 560, background: "#6b2136", clipPath: "polygon(50% 0, 100% 17%, 100% 100%, 0 100%, 0 17%)" }} />
          )}
          {price ? (
            <div style={{ display: "flex", position: "absolute", right: 34, top: 190, width: 190, height: 170, background: "#f4ede0", color: "#2d2b29", alignItems: "flex-end", justifyContent: "center", paddingBottom: 30, fontSize: price.length > 7 ? 36 : 50, fontWeight: 700, clipPath: "polygon(50% 0, 100% 27%, 100% 100%, 0 100%, 0 27%)" }}>{price}</div>
          ) : null}
        </div>
      </div>
    ),
    { ...shareSize },
  );
}
