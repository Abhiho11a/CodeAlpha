import { Link } from "react-router-dom";
import { useState } from "react";
import { useData, money } from "../services/api";
import { useShop } from "../context/shop";
import { Load } from "../components/ui";
import { OrderLinks, Orders } from "./Orders";
function Dashboard() {
  const q = useData("admin/dashboard");
  return (
    <Load query={q}>
      {(d) => (
        <div className="stack">
          <h1>Store overview</h1>
          <div className="cards">
            {["products", "customers", "orders", "revenue"].map((k) => (
              <section className="panel" key={k}>
                {k === "revenue" ? "Delivered revenue" : k}
                <h2>{k === "revenue" ? money(d[k]) : d[k]}</h2>
              </section>
            ))}
          </div>
          <h2>Low stock · 5 or fewer</h2>
          {d.low.map((p) => (
            <p key={p._id}>
              {p.name} · {p.stock}
            </p>
          ))}
          <h2>Recent orders</h2>
          <OrderLinks orders={d.recent} />
        </div>
      )}
    </Load>
  );
}
function Manage({ kind }) {
  const [page, setPage] = useState(1),
    [row, set] = useState({}),
    products = kind === "products",
    cats = useData("admin/categories"),
    query = useData("admin/" + kind + (products ? "?page=" + page : "")),
    { run } = useShop();
  async function submit(e) {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(e.target));
    if (row._id) values.expectedVersion = row.__v;
    if (products) {
      values.price = Math.round(values.price * 100);
      values.discountPrice = values.discountPrice
        ? Math.round(values.discountPrice * 100)
        : null;
      values.stock = Number(values.stock);
      values.images = values.images.split(",").map((s) => s.trim());
    }
    const form = e.target;
    await run(
      kind + (row._id ? "/" + row._id : ""),
      row._id ? "PATCH" : "POST",
      values,
      "Saved",
      () => {
        form.reset();
        set({});
        setPage(1);
      },
    );
  }
  return (
    <>
      <h1 className="capitalize">{kind}</h1>
      <div className="split">
        <form key={row._id || "new"} onSubmit={submit} className="stack panel">
          <h2>{row._id ? "Edit" : "Create"}</h2>
          {Object.entries({
            name: "Name",
            description: "Description",
            ...(products
              ? {
                  sku: "SKU",
                  images:
                    "Image paths, comma separated (e.g. /images/90-1.webp)",
                  specifications: "Specifications",
                  stock: "Stock",
                  price: "Price ₹",
                  discountPrice: "Sale price ₹ (optional)",
                }
              : {}),
          }).map(([k, title]) => {
            const cost = k.toLowerCase().includes("price");
            return (
              <label key={k}>
                {title}
                <input
                  name={k}
                  required={k !== "discountPrice"}
                  type={cost || k === "stock" ? "number" : "text"}
                  step={cost ? ".01" : undefined}
                  min={cost ? ".01" : 0}
                  defaultValue={cost && row[k] ? row[k] / 100 : (row[k] ?? "")}
                />
              </label>
            );
          })}
          {products && (
            <label>
              Category
              <select required name="categoryId" defaultValue={row.categoryId}>
                <option value="">Choose</option>
                {cats.data?.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <button>Save</button>
          {row._id && (
            <button type="button" onClick={() => set({})}>
              Cancel edit
            </button>
          )}
        </form>
        <Load query={query}>
          {(d) => (
            <div>
              {(products ? d.items : d).map((p) => (
                <div className="line flex-wrap" key={p._id}>
                  <div className="grow">
                    {p.name}
                    {products && (
                      <p>
                        {money(p.discountPrice ?? p.price)} · {p.stock} left
                      </p>
                    )}
                  </div>
                  <button
                    onClick={() => {
                      set(p);
                      window.scrollTo(0, 0);
                    }}
                  >
                    Edit
                  </button>
                  <button
                    className="plain"
                    onClick={() =>
                      confirm("Change visibility of " + p.name + "?") &&
                      run(
                        kind + "/" + p._id,
                        p.isActive ? "DELETE" : "PATCH",
                        { isActive: true },
                        "Visibility updated",
                      )
                    }
                  >
                    {p.isActive ? "Deactivate" : "Restore"}
                  </button>
                </div>
              ))}
              {products && (
                <div className="row">
                  <button
                    disabled={page === 1}
                    onClick={() => setPage(page - 1)}
                  >
                    Previous
                  </button>
                  {page}
                  <button
                    disabled={page * d.limit >= d.total}
                    onClick={() => setPage(page + 1)}
                  >
                    Next
                  </button>
                </div>
              )}
            </div>
          )}
        </Load>
      </div>
    </>
  );
}
export function Admin({ kind }) {
  return (
    <>
      <div className="chips">
        {["", "products", "categories", "orders"].map((k) => (
          <Link key={k} to={"/admin/" + k}>
            {k || "Overview"}
          </Link>
        ))}
      </div>
      {!kind ? (
        <Dashboard />
      ) : kind === "orders" ? (
        <Orders manage />
      ) : (
        <Manage key={kind} kind={kind} />
      )}
    </>
  );
}
