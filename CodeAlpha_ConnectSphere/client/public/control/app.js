const el = (id) => document.getElementById(id);
const put = (parent, tag, text, cls = "") => {
  const node = document.createElement(tag);
  node.textContent = text;
  node.className = cls;
  parent.append(node);
  return node;
};
let section = "activity",
  page = 1,
  query = "",
  closed = false,
  busy = false,
  expires;
const title = (k) =>
  ({
    activity: "Activity",
    projectmemberships: "Members",
    activitylogs: "Project history",
    sharedfiles: "File metadata",
    messages: "Message metadata",
    _id: "Record ID",
    ms: "Time (ms)",
    at: "Local time",
  })[k] ||
  k.charAt(0).toUpperCase() +
    k.slice(1).replace(/[A-Z]/g, (m) => " " + m.toLowerCase());
function signedIn(yes) {
  el("login").hidden = yes;
  el("panel").hidden = el("logout").hidden = !yes;
  if (!yes) {
    clearTimeout(expires);
    for (const k of [
      "rows",
      "head",
      "cards",
      "tabs",
      "range",
      "policy",
      "detail",
      "question",
    ])
      el(k).replaceChildren();
    el("confirm").close();
    el("query").value = query = "";
    section = "activity";
    page = 1;
  }
}
async function api(path, body) {
  const r = await fetch("/control-api/" + path, {
    method: body ? "POST" : "GET",
    cache: "no-store",
    headers: { "Content-Type": "application/json", "X-Site-Control": "1" },
    body: JSON.stringify(body),
  });
  if (r.status === 401) signedIn(false);
  const data = await r.json().catch(() => null);
  if (!data || !r.ok)
    throw Error(data?.error || "Service unavailable. Please retry.");
  return data;
}
async function run(fn) {
  if (busy) return;
  busy = true;
  el("error").hidden = true;
  el("progress").textContent = "Working…";
  try {
    await fn();
  } catch (e) {
    el("error").textContent = e.message;
    el("error").hidden = false;
    if (el("panel").hidden) signedIn(false);
  } finally {
    busy = false;
    el("progress").textContent = "";
  }
}
function actions(r) {
  switch (section) {
    case "users":
      return r.role === "admin"
        ? []
        : r.accountStatus === "suspended"
          ? ["Restore"]
          : ["Revoke sessions", "Suspend"];
    case "products":
    case "categories":
      return [r.isActive ? "Unpublish" : "Publish"];
    case "orders":
      return (
        {
          Pending: ["Confirmed", "Cancelled"],
          Confirmed: ["Processing", "Cancelled"],
          Processing: ["Shipped"],
          Shipped: ["Delivered"],
        }[r.orderStatus] || []
      );
    case "comments":
    case "posts":
      return [r.visibility === "hidden" ? "Show" : "Hide"];
    case "projects":
      return ["Active", "On Hold", "Archived"].filter((v) => v !== r.status);
    case "invitations":
      return r.status === "Pending" ? ["Revoke"] : [];
    case "meetings":
      return r.status === "ended"
        ? []
        : [r.isLocked ? "Unlock" : "Lock", "End meeting"];
    default:
      return [];
  }
}
function confirmation(question, detail, fn) {
  if (busy) return;
  const modal = el("confirm");
  el("question").textContent = question;
  el("detail").textContent = detail;
  modal.returnValue = "";
  modal.onclose = () => {
    if (modal.returnValue === "yes")
      run(async () => {
        await fn();
        await refresh();
      });
  };
  modal.showModal();
}
function value(k, v) {
  if (v == null) return k === "accountStatus" ? "active" : "—";
  if (k === "at" || k.endsWith("At")) return new Date(v).toLocaleString();
  if (["totalAmount", "price"].includes(k))
    return (v / 100).toLocaleString("en-IN", {
      style: "currency",
      currency: "INR",
    });
  if (typeof v === "boolean") return v ? "Yes" : "No";
  return String(v);
}
async function list() {
  el("rows").replaceChildren();
  el("head").replaceChildren();
  el("title").textContent = title(section);
  el("help").textContent =
    section === "activity"
      ? "Last 90 days, starting when logging was enabled. Search by action, account ID or HTTP status. Updates every 30 seconds."
      : "Search by name, visible text or a full record ID. Times are local.";
  for (const tab of el("tabs").children)
    tab.setAttribute("aria-current", String(tab.dataset.key === section));
  const d = await api(
    "list/" + section + "?" + new URLSearchParams({ q: query, page }),
  );
  const cols = d.fields.filter(
    (k) =>
      !d.items.length ||
      d.items.some((r) => r[k] != null) ||
      k === "accountStatus",
  );
  if (section !== "activity") cols.push("_id");
  const changeable = d.items.some((r) => actions(r).length);
  const h = put(el("head"), "tr", "");
  if (changeable) put(h, "th", "Actions");
  for (const k of cols) put(h, "th", title(k));
  for (const r of d.items) {
    const tr = put(el("rows"), "tr", "");
    if (changeable) {
      const cell = put(tr, "td", "");
      for (const action of actions(r)) {
        const button = put(cell, "button", action);
        button.onclick = () =>
          confirmation(
            action + " · " + title(section) + "?",
            (r.name || r.email || r.title || r.orderNumber || "Record") +
              " · " +
              r._id +
              ". This change takes effect immediately.",
            () => api("change", { section, id: r._id, action }),
          );
      }
    }
    for (const k of cols) {
      const v = value(k, r[k]);
      const td = put(
        tr,
        "td",
        "",
        k === "status" && Number(v) >= 400 ? "bad" : "",
      );
      if (/^[a-f0-9]{24}$/.test(v)) put(td, "code", v);
      else td.textContent = v;
    }
  }
  el("range").textContent = d.total
    ? d.total + " records · Page " + page + " of " + Math.ceil(d.total / 20)
    : "No records found";
  el("prev").disabled = page === 1;
  el("next").disabled = page * 20 >= d.total;
  el("time").textContent = "Updated " + new Date().toLocaleTimeString();
}
async function refresh() {
  const data = await api("summary");
  signedIn(true);
  clearTimeout(expires);
  expires = setTimeout(() => signedIn(false), Math.max(0, data.remaining));
  const cards = el("cards");
  cards.replaceChildren();
  const main = data.sections[2];
  for (const [label, num] of [
    ["Accounts", data.counts.users],
    [title(main), data.counts[main]],
    ["Events · 24h", data.recent],
    ["Server errors · 24h", data.errors],
  ])
    put(put(cards, "div", label), "b", num);
  el("tabs").replaceChildren();
  for (const key of data.sections) {
    const b = put(el("tabs"), "button", title(key));
    b.dataset.key = key;
    b.onclick = () =>
      run(() => {
        section = key;
        el("query").value = query = "";
        page = 1;
        return list();
      });
  }
  closed = data.closed;
  el("policy").textContent = closed
    ? "New accounts are paused. Existing users can sign in."
    : "Visitors can create new accounts.";
  el("registration").textContent = closed
    ? "Reopen registration"
    : "Pause registration";
  await list();
}
el("login").onsubmit = (e) => {
  e.preventDefault();
  run(async () => {
    const password = el("password").value;
    el("password").value = "";
    await api("login", { username: el("username").value.trim(), password });
    await refresh();
  });
};
el("logout").onclick = () =>
  run(async () => {
    await api("logout", {});
    signedIn(false);
  });
el("registration").onclick = () =>
  confirmation(
    el("registration").textContent + "?",
    "This affects all new signups.",
    () => api("registration", { closed: !closed }),
  );
el("refresh").onclick = () => run(refresh);
el("filter").onsubmit = (e) => {
  e.preventDefault();
  run(() => {
    query = el("query").value.trim();
    page = 1;
    return list();
  });
};
el("prev").onclick = () =>
  run(() => {
    page--;
    return list();
  });
el("next").onclick = () =>
  run(() => {
    page++;
    return list();
  });
setInterval(() => {
  if (
    !document.hidden &&
    !el("panel").hidden &&
    !el("confirm").open &&
    section === "activity" &&
    page === 1
  )
    run(refresh);
}, 30000);
window.addEventListener("pagehide", () => signedIn(false));
window.addEventListener("pageshow", (e) => {
  if (e.persisted) location.reload();
});
run(async () => {
  try {
    await refresh();
  } catch (e) {
    if (e.message !== "Please sign in again.") throw e;
  }
});
