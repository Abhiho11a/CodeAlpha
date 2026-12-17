import { useEffect, createContext, useContext, useState, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useLocation, useNavigate } from "react-router-dom";
import { api, useData } from "../services/api";
const Shop = createContext(null);
export const useShop = () => useContext(Shop);
export function Provider({ children }) {
  const { data: user, isPending, error } = useData("auth/me"),
    client = useQueryClient(),
    nav = useNavigate(),
    location = useLocation();
  const { data: cart } = useData("cart", !!user);
  const [message, set] = useState(""),
    timer = useRef();
  useEffect(() => {
    function sync(event) {
      if (event.key === "shopsphere-session") window.location.reload();
    }
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("storage", sync);
      clearTimeout(timer.current);
    };
  }, []);
  function toast(text) {
    set(text);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => set(""), 4000);
  }
  async function run(path, method, body, notice, after) {
    try {
      const data = await api(path, method, body);
      if (/^auth\/(login|logout|register)/.test(path)) {
        client.removeQueries({
          predicate: (query) => query.queryKey[0] !== "auth/me",
        });
        client.setQueryData(["auth/me"], path === "auth/logout" ? null : data);
        localStorage.setItem("shopsphere-session", crypto.randomUUID());
      } else if (path.startsWith("cart")) client.setQueryData(["cart"], data);
      else if (path === "auth/me") client.setQueryData(["auth/me"], data);
      else
        await client.invalidateQueries({
          predicate: (q) => q.queryKey[0] !== "auth/me",
        });
      if (notice) toast(notice);
      after?.(data);
      return data;
    } catch (e) {
      toast(e.message);
      if (e.status === 409)
        await client.invalidateQueries({
          predicate: (q) => q.queryKey[0] !== "auth/me",
        });
      if (e.message === "Session expired" || e.message === "Please sign in")
        client.invalidateQueries({ queryKey: ["auth/me"] });
    }
  }
  function add(productId, quantity = 1) {
    if (!user)
      return nav("/login", {
        state: { from: location.pathname + location.search },
      });
    return run("cart/items", "POST", { productId, quantity }, "Added to cart");
  }
  if (isPending) return <div className="skeleton" />;
  if (error)
    return (
      <p>
        Store unavailable.{" "}
        <button onClick={() => locationReload()}>Retry</button>
      </p>
    );
  return (
    <Shop.Provider value={{ user, cart, run, add, toast }}>
      {children}
      {message && (
        <div role="status" className="toast">
          {message}
        </div>
      )}
    </Shop.Provider>
  );
}
function locationReload() {
  window.location.reload();
}
