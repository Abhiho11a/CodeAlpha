import { useState } from "react";
import { Link } from "react-router-dom";
import { Check, UserPlus } from "lucide-react";
import { base } from "../services/api";
import { useSession } from "../context/session";
import { useAction, useList } from "../hooks/data";
export function Picture({ src, alt = "", fallback = null, ...props }) {
  const [broken, set] = useState(null);
  return src && broken !== src ? (
    <img
      {...props}
      loading="lazy"
      src={src.startsWith("/") ? base + src : src}
      alt={alt}
      onError={() => set(src)}
    />
  ) : (
    fallback
  );
}
export function Avatar({ u }) {
  return (
    <span
      className="avatar"
      style={{
        background:
          "hsl(" +
          ((u.username.charCodeAt(u.username.length - 1) * 47) % 360) +
          " 64% 87%)",
      }}
    >
      <Picture
        src={u.avatar}
        fallback={u.displayName.slice(0, 1).toUpperCase()}
      />
    </span>
  );
}
export function Person({ u, children }) {
  return (
    <Link className="person" to={"/u/" + u.username}>
      <Avatar u={u} />
      <span>
        <strong>{u.displayName}</strong>
        <small>
          @{u.username}
          {children}
        </small>
      </span>
    </Link>
  );
}
export function Follow({ u }) {
  const { user } = useSession(),
    a = useAction();
  return (
    user._id !== u._id && (
      <button
        disabled={a.isPending}
        className={u.following ? "soft" : "primary"}
        onClick={() =>
          a.mutate([
            "/users/" + u._id + "/follow",
            u.following ? "DELETE" : "PUT",
          ])
        }
      >
        {u.following ? <Check /> : <UserPlus />}
        {u.following ? "Following" : "Follow"}
      </button>
    )
  );
}
export function Row({ u }) {
  return (
    <div className="row">
      <Person u={u} />
      <Follow u={u} />
    </div>
  );
}
export function State({ q, children }) {
  if (q.isPending) return <div className="skeleton" aria-label="Loading" />;
  if (q.isError && !q.data)
    return (
      <div className="panel center" role="alert">
        {q.error.message}
        <button onClick={() => q.refetch()}>Retry</button>
      </div>
    );
  return children;
}
export function List({
  path,
  render = (x) => <Row key={x._id} u={x} />,
  empty = "Nothing here yet",
}) {
  const q = useList(path),
    items = q.data?.pages.flatMap((p) => p.items) || [];
  return (
    <State q={q}>
      {items.length ? (
        items.map(render)
      ) : (
        <div className="center muted">{empty}</div>
      )}
      {(q.hasNextPage || q.isFetchNextPageError) && (
        <button
          className="more soft"
          disabled={q.isFetching}
          onClick={() => q.fetchNextPage()}
        >
          {q.isFetchNextPageError ? "Retry" : "Load more"}
        </button>
      )}
    </State>
  );
}
