import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  Link,
  NavLink,
  Routes,
  Route,
  Navigate,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Search, UserRound, ShoppingBag, Orbit } from "lucide-react";
import { useEffect } from "react";
import { Provider, useShop } from "./context/shop";
import { Catalogue, Details } from "./pages/Catalogue";
import { Account } from "./pages/Account";
import { Cart, Orders, Receipt } from "./pages/Orders";
import { Admin } from "./pages/Admin";
import "./style.css";
const client = new QueryClient({
  defaultOptions: { queries: { retry: false, networkMode: "always" } },
});
function Store() {
  const { user, cart } = useShop(),
    location = useLocation(),
    navigate = useNavigate();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location]);
  const pages = {
    cart: <Cart />,
    checkout: <Cart checkout />,
    orders: <Orders />,
    "orders/:id": <Receipt />,
    "confirmation/:id": <Receipt confirmation />,
    profile: <Account mode="profile" />,
  };
  return (
    <>
      <header>
        <nav>
          <Link className="brand" to="/">
            <Orbit size={32} />
            ShopSphere
          </Link>
          <NavLink className="desktop" to="/">
            Home
          </NavLink>
          <NavLink to="/shop">Shop</NavLink>
          <form
            key={location.search}
            onSubmit={(e) => {
              e.preventDefault();
              const q = e.target.elements.q.value.trim();
              navigate("/shop" + (q ? "?q=" + encodeURIComponent(q) : ""));
            }}
          >
            <button aria-label="Search">
              <Search size={18} />
            </button>
            <input
              name="q"
              maxLength={100}
              defaultValue={new URLSearchParams(location.search).get("q") || ""}
              aria-label="Search products"
              placeholder="Search products…"
            />
          </form>
          {user?.role === "admin" && <Link to="/admin">Admin</Link>}
          <Link
            aria-label={user ? "Account" : "Sign in"}
            to={user ? "/profile" : "/login"}
          >
            <UserRound size={20} />
            <span className="desktop">{user ? "Account" : "Sign in"}</span>
          </Link>
          <Link to="/cart">
            <span className="sr-only">Cart</span>
            <ShoppingBag size={21} />
            <b>
              {user ? cart?.items.reduce((s, i) => s + i.quantity, 0) || 0 : 0}
            </b>
          </Link>
        </nav>
      </header>
      <main>
        <Routes>
          <Route index element={<Catalogue home />} />
          <Route path="/shop" element={<Catalogue />} />
          <Route path="/products/:id" element={<Details />} />
          {["login", "register"].map((mode) => (
            <Route
              key={mode}
              path={mode}
              element={
                user ? (
                  <Navigate to="/" replace />
                ) : (
                  <Account key={mode} mode={mode} />
                )
              }
            />
          ))}
          {["", "products", "categories", "orders"].map((k) => (
            <Route
              key={k}
              path={"admin/" + k}
              element={
                user?.role === "admin" ? (
                  <Admin kind={k} />
                ) : (
                  <Navigate to={user ? "/" : "/login"} replace />
                )
              }
            />
          ))}
          {Object.entries(pages).map(([path, page]) => (
            <Route
              key={path}
              path={path}
              element={
                user ? (
                  page
                ) : (
                  <Navigate
                    to="/login"
                    replace
                    state={{ from: location.pathname }}
                  />
                )
              }
            />
          ))}
          <Route
            path="*"
            element={
              <>
                <h1>Page not found</h1>
                <Link to="/">Return home</Link>
              </>
            }
          />
        </Routes>
      </main>
      <footer className="row">
        <strong>ShopSphere</strong>
        <Link to="/orders">My orders</Link>
        <Link to="/shop">Shop all</Link>
      </footer>
    </>
  );
}
createRoot(document.getElementById("root")).render(
  <QueryClientProvider client={client}>
    <BrowserRouter>
      <Provider>
        <Store />
      </Provider>
    </BrowserRouter>
  </QueryClientProvider>,
);
