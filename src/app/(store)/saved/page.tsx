import type { Metadata } from "next";
import { SavedList } from "@/components/store/SavedList";

export const metadata: Metadata = { title: "Saved pieces", robots: { index: false } };

export default function SavedPage() {
  return <SavedList />;
}
