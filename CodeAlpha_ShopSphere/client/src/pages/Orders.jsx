import { Link, useNavigate, useParams } from "react-router-dom";
import { useState } from "react";
import { useData, money } from "../services/api";
import { useShop } from "../context/shop";
import { Counter, Load, Photo } from "../components/ui";
import { Form, delivery } from "./Account";
function Summary({ bill, edit = false }) {
  const { run } = useShop();
  return (
    <section className="panel stack">
      <h2>Order summary</h2>
      {bill.items.map((i) => {
        const path = "cart/items/" + i.productId;
        return (
          <div className="line" key={i.productId}>
            <Photo width={76} alt={i.productName} src={i.image} />
            <div className="grow">
              <h3>{i.productName}</h3>
              <p>
                {money(i.unitPrice)} × {i.quantity}
              </p>
              {edit && (
                <div className="flex flex-wrap gap-2">
                  <Counter
                    value={i.quantity}
                    max={i.stock}
                    onChange={(quantity) => run(path, "PATCH", { quantity })}
                  />
                  <button className="plain" onClick={() => run(path, "DELETE")}>
                    Remove
                  </button>
                  {i.stock < i.quantity && (
                    <span role="alert">Available today · {i.stock}</span>
                  )}
                </div>
              )}
            </div>
            <strong>{money(i.unitPrice * i.quantity)}</strong>
          </div>
        );
      })}
      <div className="row">
        Subtotal <span>{money(bill.subtotal)}</span>
      </div>
      <div className="row">
        Delivery <span>{money(bill.deliveryFee)}</span>
      </div>
      <h3 className="row">
        Total <span>{money(bill.totalAmount)}</span>
      </h3>
    </section>
  );
}
export function Cart({ checkout = false }) {
  const query = useData("cart"),
    { run, user } = useShop(),
    nav = useNavigate(),
    [key] = useState(() => crypto.randomUUID());
  return (
    <Load query={query}>
      {(bill) =>
        !bill.items.length ? (
          <div className="stack">
            <h1>Your cart is empty</h1>
            <Link to="/shop">Browse products →</Link>
          </div>
        ) : (
          <>
            <h1>{checkout ? "Checkout" : "Shopping cart"}</h1>
            <div className="split">
              <Summary bill={bill} edit={!checkout} />
              <section className="panel stack">
                {bill.items.some((i) => i.stock < i.quantity) ? (
                  <Link to="/cart">
                    Update your cart to match available stock
                  </Link>
                ) : checkout ? (
                  <>
                    <h2>Delivery details</h2>
                    <label>
                      Payment method
                      <select>
                        <option>Cash on delivery</option>
                      </select>
                    </label>
                    <Form
                      fields={{
                        name: "Full name",
                        phone: "Phone number",
                        address: "Street address",
                        city: "City",
                        state: "State",
                        postalCode: "PIN code",
                      }}
                      initial={{
                        name: user.name,
                        phone: user.phone || "",
                        address: user.addresses[0] || "",
                      }}
                      schema={delivery}
                      label={"Place order · " + money(bill.totalAmount)}
                      onSave={(shippingAddress) =>
                        run(
                          "orders",
                          "POST",
                          {
                            shippingAddress,
                            idempotencyKey: key,
                            quoteId: bill.quoteId,
                            paymentMethod: "COD",
                          },
                          "Order placed",
                          (o) =>
                            nav("/confirmation/" + o._id, { replace: true }),
                        )
                      }
                    />
                  </>
                ) : (
                  <Link className="btn" to="/checkout">
                    Checkout · {money(bill.totalAmount)}
                  </Link>
                )}
                {!checkout && (
                  <button
                    className="plain"
                    onClick={() =>
                      confirm("Clear your cart?") && run("cart", "DELETE")
                    }
                  >
                    Clear cart
                  </button>
                )}
              </section>
            </div>
          </>
        )
      }
    </Load>
  );
}
export function OrderLinks({ orders }) {
  return orders.length ? (
    orders.map((o) => (
      <Link className="line" key={o._id} to={"/orders/" + o._id}>
        <div className="grow">
          #{o.orderNumber.slice(0, 8)}
          <p>
            {new Date(o.createdAt).toLocaleDateString("en-IN")} ·{" "}
            {o.shippingAddress.name}
          </p>
        </div>
        {o.orderStatus} <strong>{money(o.totalAmount)}</strong>
      </Link>
    ))
  ) : (
    <p>No orders yet.</p>
  );
}
export function Orders({ manage = false }) {
  const query = useData(manage ? "admin/orders" : "orders/me");
  return (
    <>
      <h1>{manage ? "Customer orders" : "My orders"}</h1>
      <Load query={query}>{(orders) => <OrderLinks orders={orders} />}</Load>
    </>
  );
}
export function Receipt({ confirmation = false }) {
  const { id } = useParams(),
    q = useData("orders/" + id),
    { run, user } = useShop();
  return (
    <Load query={q}>
      {(o) => {
        const a = o.shippingAddress,
          next = {
            Pending: "Confirmed",
            Confirmed: "Processing",
            Processing: "Shipped",
            Shipped: "Delivered",
          }[o.orderStatus];
        function update(status) {
          if (confirm("Change order to " + status + "?"))
            run(
              "admin/orders/" + id + "/status",
              "PATCH",
              { status },
              "Order updated",
            );
        }
        return (
          <>
            <h1>
              {confirmation
                ? "Thank you for your order"
                : "Order #" + o.orderNumber.slice(0, 8)}
            </h1>
            <div className="split">
              <Summary bill={o} />
              <section className="panel stack">
                <h2>{o.orderStatus}</h2>
                <p>{o.orderNumber}</p>
                <p>
                  {a.name} · {a.phone}
                  <br />
                  {a.address}, {a.city}, {a.state} {a.postalCode}
                </p>
                Cash on delivery · {o.paymentStatus}
                {o.statusHistory.map((h) => (
                  <p key={h._id}>
                    {h.status} · {new Date(h.at).toLocaleString("en-IN")}
                  </p>
                ))}
                {user.role === "admin" && next && (
                  <button onClick={() => update(next)}>Mark {next}</button>
                )}
                {["Pending", "Confirmed"].includes(o.orderStatus) && (
                  <button
                    className="plain"
                    onClick={() =>
                      user.role === "admin"
                        ? update("Cancelled")
                        : confirm("Cancel this order?") &&
                          run(
                            "orders/" + id + "/cancel",
                            "POST",
                            {},
                            "Order cancelled",
                          )
                    }
                  >
                    Cancel order
                  </button>
                )}
                <Link to="/orders">My orders</Link>
              </section>
            </div>
          </>
        );
      }}
    </Load>
  );
}
