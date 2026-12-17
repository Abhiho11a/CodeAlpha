import { useQuery } from "@tanstack/react-query";
export async function api(path, method = "GET", body) {
  if (!navigator.onLine) throw Error("You are offline. Reconnect and retry.");
  const response = await fetch("/api/v1/" + path, {
    method,
    headers: { "Content-Type": "application/json", "X-Shop": "1" },
    body: JSON.stringify(body),
  });
  const result = await response.json();
  if (!response.ok) {
    if (path === "auth/me" && method === "GET" && response.status === 401)
      return null;
    throw Object.assign(Error(result.error || "Request failed"), {
      status: response.status,
    });
  }
  return result.data;
}
export const useData = (path, enabled = true) =>
  useQuery({ queryKey: [path], queryFn: () => api(path), enabled });
export const money = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 0,
  }).format(value / 100);
