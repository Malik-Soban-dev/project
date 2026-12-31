import { redirect } from "next/navigation";
import { isAdmin } from "./auth";

/** Pages can be requested on their own, so each admin page checks for itself. */
export async function guard() {
  if (!(await isAdmin())) redirect("/admin");
}
