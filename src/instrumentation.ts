/** Set the shop up while the server starts, so the first visitor doesn't wait for it. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { ready } = await import("./lib/seed");
  // If the database isn't up yet, the first request tries again.
  await ready().catch((e) => console.error("Shop setup will retry on the first visit.", e));
}
