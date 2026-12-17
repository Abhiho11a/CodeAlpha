import { createContext, useContext, useEffect, useState, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { io } from "socket.io-client";
import { api, base } from "../services/api";
const Context = createContext(null);
export const useSession = () => useContext(Context);
export function Session({ children }) {
  const qc = useQueryClient(),
    [message, set] = useState(""),
    timer = useRef();
  function toast(msg) {
    clearTimeout(timer.current);
    set(msg);
    timer.current = setTimeout(() => set(""), 3500);
  }
  const {
    data: user,
    isPending,
    error,
    refetch,
  } = useQuery({
    queryKey: ["me"],
    queryFn: async () => {
      try {
        return await api("/auth/me");
      } catch (e) {
        if (e.status === 401) return null;
        throw e;
      }
    },
  });
  function login(u) {
    qc.removeQueries({ predicate: (q) => q.queryKey[0] !== "me" });
    qc.setQueryData(["me"], u);
  }
  useEffect(() => {
    if (!user) return;
    const socket = io(base || window.location.origin, {
      withCredentials: true,
    });
    const refresh = () =>
      qc.invalidateQueries({ queryKey: ["/notifications"] });
    socket
      .on("connect", refresh)
      .on("notification:new", () => {
        refresh();
        toast("New activity");
      })
      .on("notification:read", refresh);
    const expire = () => login(null);
    window.addEventListener("expired", expire);
    return () => {
      socket.close();
      window.removeEventListener("expired", expire);
    };
  }, [user?._id]);
  if (isPending) return <div className="skeleton" />;
  if (error)
    return (
      <button className="primary" onClick={() => refetch()}>
        Connection failed · Retry
      </button>
    );
  return (
    <Context.Provider value={{ user, login, toast }}>
      {children}
      {message && (
        <div role="status" className="toast">
          {message}
        </div>
      )}
    </Context.Provider>
  );
}
