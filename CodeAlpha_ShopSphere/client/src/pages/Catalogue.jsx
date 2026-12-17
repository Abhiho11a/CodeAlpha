import { Link, useSearchParams, useParams } from "react-router-dom";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ShoppingBag,
} from "lucide-react";
import { useState } from "react";
import { useData } from "../services/api";
import { useShop } from "../context/shop";
import { Cards, Load, Photo, Price, Counter } from "../components/ui";
function Hero({ items }) {
  const [index, set] = useState(0),
    slides = items.slice(0, 3),
    p = slides[index % slides.length];
  if (!p) return null;
  return (
    <section className="hero">
      <div className="copy">
        <small>THE SHOPSPHERE EDIT</small>
        <h1>
          Discover. Shop.
          <br />
          <em>Simplified.</em>
        </h1>
        <p>Everyday essentials and standout finds, all in one place.</p>
        <Link className="btn" to="/shop">
          Shop collection <ArrowRight size={18} />
        </Link>
      </div>
      <div className="feature">
        <Link to={"/products/" + p._id}>
          <Photo src={p.images[0]} alt={p.name} />
        </Link>
        <div className="slider">
          <button
            aria-label="Previous"
            onClick={() => set((index + slides.length - 1) % slides.length)}
          >
            <ChevronLeft />
          </button>
          <Link to={"/products/" + p._id}>{p.name}</Link>
          <button
            aria-label="Next"
            onClick={() => set((index + 1) % slides.length)}
          >
            <ChevronRight />
          </button>
        </div>
      </div>
    </section>
  );
}
export function Catalogue({ home = false }) {
  const [params, set] = useSearchParams(),
    cats = useData("categories"),
    query = useData("products?" + (home ? "limit=8" : params.toString()));
  function update(key, value) {
    const n = new URLSearchParams(params);
    n.delete("page");
    if (value) n.set(key, value);
    else n.delete(key);
    set(n);
  }
  return (
    <>
      <Load query={cats}>
        {(categories) => (
          <>
            {home ? (
              <>
                <Load query={query}>
                  {(d) => (
                    <Hero
                      items={[d.items[2], d.items[0], d.items[1]].filter(
                        Boolean,
                      )}
                    />
                  )}
                </Load>
                <div className="row section">
                  <h2>Shop by category</h2>
                  <Link to="/shop">
                    View all <ArrowRight size={16} />
                  </Link>
                </div>
              </>
            ) : (
              <h1>
                {params.get("q")
                  ? "Results for “" + params.get("q") + "”"
                  : "All products"}
              </h1>
            )}
            <div className="chips">
              {!home && (
                <button
                  className={!params.has("category") ? "selected" : ""}
                  onClick={() => update("category", "")}
                >
                  All
                </button>
              )}
              {categories.map((c) => (
                <Link
                  key={c._id}
                  className={params.get("category") === c._id ? "selected" : ""}
                  to={
                    "/shop?" +
                    new URLSearchParams({
                      ...Object.fromEntries(home ? [] : params),
                      category: c._id,
                      page: 1,
                    })
                  }
                >
                  {c.name}
                </Link>
              ))}
            </div>
            {home ? (
              <h2 className="section">Featured picks</h2>
            ) : (
              <form
                className="filters"
                key={params.toString()}
                onSubmit={(e) => {
                  e.preventDefault();
                  const n = new URLSearchParams(params);
                  n.delete("page");
                  for (const [k, v] of new FormData(e.target))
                    if (v) n.set(k, Math.round(Number(v) * 100));
                    else n.delete(k);
                  set(n);
                }}
              >
                {["min", "max"].map((k) => (
                  <input
                    key={k}
                    aria-label={k + " price in rupees"}
                    placeholder={k + " ₹"}
                    type="number"
                    min="0"
                    step=".01"
                    name={k}
                    defaultValue={params.has(k) ? params.get(k) / 100 : ""}
                  />
                ))}
                <button>Apply</button>
                <select
                  aria-label="Sort"
                  value={params.get("sort") || "new"}
                  onChange={(e) => update("sort", e.target.value)}
                >
                  <option value="new">Newest</option>
                  <option value="low">Price ↑</option>
                  <option value="high">Price ↓</option>
                  <option value="name">Name</option>
                </select>
                <Link to="/shop">Reset</Link>
              </form>
            )}
            <Load query={query}>
              {(d) => (
                <>
                  <Cards items={d.items} categories={categories} />
                  {!home && d.total > d.limit && (
                    <div className="row section">
                      <button
                        disabled={d.page <= 1}
                        onClick={() => update("page", d.page - 1)}
                      >
                        Previous
                      </button>
                      {d.page} / {Math.ceil(d.total / d.limit)}
                      <button
                        disabled={d.page * d.limit >= d.total}
                        onClick={() => update("page", d.page + 1)}
                      >
                        Next
                      </button>
                    </div>
                  )}
                </>
              )}
            </Load>
          </>
        )}
      </Load>
    </>
  );
}
export function Details() {
  const { id } = useParams(),
    q = useData("products/" + id);
  return <Load query={q}>{(p) => <Product key={p._id} p={p} />}</Load>;
}
function Product({ p }) {
  const [image, set] = useState(p.images[0]),
    [qty, change] = useState(1),
    { add, cart } = useShop(),
    related = useData("products?category=" + p.categoryId),
    cats = useData("categories");
  const available =
    p.stock - (cart?.items.find((i) => i.productId === p._id)?.quantity || 0);
  return (
    <>
      <div className="split">
        <div>
          <div className="picture">
            <Photo src={image} alt={p.name} />
          </div>
          <div className="chips">
            {p.images.map((src, i) => (
              <button
                key={src}
                onClick={() => set(src)}
                aria-label={"View " + (i + 1)}
              >
                <Photo width={48} src={src} />
              </button>
            ))}
          </div>
        </div>
        <section className="stack">
          <small>{cats.data?.find((c) => c._id === p.categoryId)?.name}</small>
          <h1>{p.name}</h1>
          <Price p={p} />
          <p>{p.description}</p>
          <h2 className="text-lg">Specifications</h2>
          {p.specifications}
          <p>{p.stock} in stock</p>
          <Counter value={qty} max={available} onChange={change} />
          <button
            disabled={qty > available}
            onClick={() => {
              add(p._id, qty);
              change(1);
            }}
          >
            <ShoppingBag /> Add to cart
          </button>
          <Link to="/cart">View cart →</Link>
        </section>
      </div>
      <h2 className="section">Related products</h2>
      <Load query={related}>
        {(d) => (
          <Cards
            categories={cats.data}
            items={d.items.filter((r) => r._id !== p._id).slice(0, 4)}
          />
        )}
      </Load>
    </>
  );
}
