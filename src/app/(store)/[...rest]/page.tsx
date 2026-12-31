import { notFound } from "next/navigation";

/** Unknown addresses get the shop's own "nobody home" page, with the shop still around it. */
export default function Rest() {
  notFound();
}
