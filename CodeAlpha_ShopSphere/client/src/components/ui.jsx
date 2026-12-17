import { useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { ShoppingBag, Plus, Minus } from "lucide-react";
import { useShop } from "../context/shop";
import { money } from "../services/api";
export function Load({ query, children }) {
  const client = useQueryClient();
  return query.isPending ? (
    <div className="skeleton" aria-label="Loading" />
  ) : query.error ? (
    <p>
      {query.error.message}{" "}
      <button
        onClick={() =>
          client.refetchQueries({
            type: "active",
            predicate: (q) => q.state.status === "error",
          })
        }
      >
        Retry
      </button>
    </p>
  ) : (
    children(query.data)
  );
}
export function Photo({ src, alt = "", ...props }) {
  return (
    <img
      {...props}
      src={src || "/fallback.svg"}
      alt={alt}
      onError={(e) => {
        if (e.currentTarget.getAttribute("src") !== "/fallback.svg")
          e.currentTarget.src = "/fallback.svg";
      }}
    />
  );
}
export function Price({ p }) {
  return (
    <strong>
      {money(p.discountPrice ?? p.price)}{" "}
      {p.discountPrice && <del>{money(p.price)}</del>}
    </strong>
  );
}
export function Counter({ value, max, onChange }) {
  return (
    <div className="counter">
      <button
        aria-label="Decrease"
        disabled={value <= 1}
        onClick={() => onChange(value - 1)}
      >
        <Minus size={15} />
      </button>
      {value}
      <button
        aria-label="Increase"
        disabled={value >= Math.min(99, max)}
        onClick={() => onChange(value + 1)}
      >
        <Plus size={15} />
      </button>
    </div>
  );
}
export function Cards({ items, categories = [] }) {
  const { add } = useShop();
  return items.length ? (
    <div className="cards">
      {items.map((p) => (
        <article key={p._id}>
          <Link to={"/products/" + p._id}>
            <div className="picture">
              <Photo src={p.images[0]} alt={p.name} />
              {p.discountPrice && (
                <small className="badge">
                  {Math.round(100 - (p.discountPrice / p.price) * 100)}% off
                </small>
              )}
            </div>
            <small>
              {categories.find((c) => c._id === p.categoryId)?.name} ·{" "}
              {p.stock ? p.stock + " in stock" : "Sold out"}
            </small>
            <h3>{p.name}</h3>
            <p className="line-clamp-2">{p.description}</p>
          </Link>
          <div className="row">
            <Price p={p} />
            <button
              aria-label={"Add " + p.name + " to cart"}
              disabled={!p.stock}
              onClick={() => add(p._id)}
            >
              <ShoppingBag size={17} /> Add
            </button>
          </div>
        </article>
      ))}
    </div>
  ) : (
    <p>No products found. Try a different search.</p>
  );
}
