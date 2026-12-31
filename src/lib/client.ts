/** Small browser helpers. Storage can be blocked in private windows, so every call is guarded. */
export type ApiError = Error & { field?: string; status?: number };

export async function api<T>(url: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      method: body === undefined ? "GET" : "POST",
      headers: { "x-aasra": "1", ...(body === undefined ? {} : { "content-type": "application/json" }) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new Error("We couldn't reach the shop. Check your connection and try again.");
  }
  const json = (await res.json().catch(() => null)) as (T & { error?: string; field?: string }) | null;
  if (!res.ok || !json) {
    const e = new Error(json?.error ?? "Something went wrong on our side. Please try again.") as ApiError;
    e.field = json?.field;
    e.status = res.status;
    throw e;
  }
  return json;
}

export function load<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(`aasra.${key}`);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function save(key: string, value: unknown) {
  try {
    window.localStorage.setItem(`aasra.${key}`, JSON.stringify(value));
  } catch {
    /* storage is off, so the bag lasts for this visit only */
  }
}

let memorySession = "";
export function sessionId(): string {
  const make = () => Math.random().toString(36).slice(2) + Date.now().toString(36);
  try {
    let id = window.sessionStorage.getItem("aasra.sid");
    if (!id) {
      id = make();
      window.sessionStorage.setItem("aasra.sid", id);
    }
    return id;
  } catch {
    memorySession ||= make();
    return memorySession;
  }
}

export function track(type: string, productId?: number) {
  try {
    void fetch("/api/track", {
      method: "POST",
      keepalive: true,
      headers: { "content-type": "application/json", "x-aasra": "1" },
      body: JSON.stringify({ sessionId: sessionId(), type, productId, path: window.location.pathname }),
    }).catch(() => undefined);
  } catch {
    /* analytics never gets in the way of shopping */
  }
}
