import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Heart, MessageCircle, Link2, Pencil, Trash2 } from "lucide-react";
import { Picture, Person, List, State } from "../components/common";
import { useSession } from "../context/session";
import { useAction, useOne } from "../hooks/data";
import { time } from "../utils/time";
function Entry({ item, comment = false, detail = false }) {
  const { user } = useSession(),
    [editing, set] = useState(false),
    a = useAction(),
    go = useNavigate(),
    path = (comment ? "/comments/" : "/posts/") + item._id;
  return (
    <>
      <header className="flex gap-1 items-center">
        <Person u={item.author}>
          {" "}
          ·{" "}
          <time title={new Date(item.createdAt).toLocaleString()}>
            {time(item.createdAt)}
          </time>
          {(item.editedAt ||
            (comment && item.createdAt !== item.updatedAt)) && (
            <span title={new Date(item.updatedAt).toLocaleString()}>
              {" "}
              · edited
            </span>
          )}
        </Person>
        {item.authorId === user._id && (
          <>
            <button aria-label="Edit" onClick={() => set(!editing)}>
              <Pencil />
            </button>
            <button
              aria-label="Delete"
              disabled={a.isPending}
              onClick={() => {
                if (
                  confirm("Delete this " + (comment ? "comment" : "post") + "?")
                )
                  a.mutate([path, "DELETE"], {
                    onSuccess: () => {
                      if (detail) go("/");
                    },
                  });
              }}
            >
              <Trash2 />
            </button>
          </>
        )}
      </header>
      {editing ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            a.mutate([path, "PATCH", { content: e.target.content.value }], {
              onSuccess: () => set(false),
            });
          }}
        >
          <textarea
            name="content"
            aria-label="Edit text"
            defaultValue={item.content}
            maxLength={comment ? 500 : 2000}
          />
          <button className="primary">Save</button>
          <button type="button" onClick={() => set(false)}>
            Cancel
          </button>
        </form>
      ) : (
        <p className="content">{item.content}</p>
      )}
    </>
  );
}
export function Post({ p, detail = false }) {
  const a = useAction(),
    { toast } = useSession(),
    path = "/posts/" + p._id;
  return (
    <article className="panel">
      <Entry item={p} detail={detail} />
      {p.media && (
        <Link to={path}>
          <Picture
            className="media"
            src={p.media}
            alt={"Photo by " + p.author.displayName}
            fallback="Photo unavailable"
          />
        </Link>
      )}
      <footer>
        <button
          aria-label={p.liked ? "Unlike" : "Like"}
          className={p.liked ? "liked" : ""}
          disabled={a.isPending}
          onClick={() => a.mutate([path + "/like", p.liked ? "DELETE" : "PUT"])}
        >
          <Heart fill={p.liked ? "currentColor" : "none"} />
          {p.likes}
        </button>
        <Link to={path}>
          <MessageCircle />
          {p.comments} <span>Comments</span>
        </Link>
        <button
          className="ml-auto"
          aria-label="Copy link"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(location.origin + path);
              toast("Link copied");
            } catch {
              prompt("Copy post link", location.origin + path);
            }
          }}
        >
          <Link2 />
        </button>
      </footer>
    </article>
  );
}
export function Timeline({ path }) {
  return (
    <List
      path={path}
      render={(p) => <Post p={p} key={p._id} />}
      empty={
        <>
          No posts yet. <Link to="/explore">Explore the community</Link>
        </>
      }
    />
  );
}
export function Thread({ id }) {
  const path = "/posts/" + id,
    q = useOne(path),
    a = useAction();
  return (
    <State q={q}>
      {q.data && (
        <>
          <Post p={q.data} detail />
          <section className="panel">
            <h2>Comments</h2>
            <form
              className="flex gap-2 my-3"
              onSubmit={(e) => {
                e.preventDefault();
                const f = e.target;
                a.mutate(
                  [path + "/comments", "POST", { content: f.content.value }],
                  { onSuccess: () => f.reset() },
                );
              }}
            >
              <input
                name="content"
                placeholder="Add a comment…"
                aria-label="Comment"
                required
                maxLength={500}
              />
              <button className="primary" disabled={a.isPending}>
                Send
              </button>
            </form>
            <List
              path={path + "/comments"}
              empty="Be the first to comment"
              render={(x) => (
                <div className="comment" key={x._id}>
                  <Entry item={x} comment />
                </div>
              )}
            />
          </section>
        </>
      )}
    </State>
  );
}
