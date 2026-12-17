export const base = import.meta.env.VITE_API_URL || "";
export async function api(path, method = "GET", data) {
  const file = data instanceof FormData;
  const r = await fetch(base + "/api/v1" + path, {
    method,
    credentials: "include",
    headers: {
      "X-Sphere": "1",
      ...(!file && data ? { "Content-Type": "application/json" } : {}),
    },
    body: file ? data : JSON.stringify(data),
  });
  const json = await r.json();
  if (!r.ok) {
    if (r.status === 401 && !path.startsWith("/auth/"))
      window.dispatchEvent(new Event("expired"));
    throw Object.assign(Error(json.error), { status: r.status });
  }
  return json;
}
