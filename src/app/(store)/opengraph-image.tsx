import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { getSettings } from "@/lib/settings";
import { shareImage, shareSize } from "@/lib/share-image";

export const size = shareSize;
export const contentType = "image/png";
export const alt = "AASRA. Wear your shelter.";
export const dynamic = "force-dynamic";

export default async function Image() {
  const s = await getSettings();
  const file = await readFile(join(process.cwd(), "public/images/campaign-hero.jpg")).catch(() => null);
  return shareImage({ lines: s.heroLines, photo: file ? `data:image/jpeg;base64,${file.toString("base64")}` : null });
}
