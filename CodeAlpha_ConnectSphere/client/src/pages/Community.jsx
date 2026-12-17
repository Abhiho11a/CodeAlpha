import { Link, useSearchParams, useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import { Search as Glass } from "lucide-react";
import { useSession } from "../context/session";
import { useAction, useList, useOne } from "../hooks/data";
import { Avatar, Picture, Follow, List, State } from "../components/common";
import { Timeline } from "../features/Post";
import { Upload } from "../features/Composer";
import { time } from "../utils/time";
export function Profile({ name, tab }) {
  const { user } = useSession(),
    q = useOne("/users/" + name),
    u = q.data,
    path = "/u/" + name;
  return (
    <State q={q}>
      {u && (
        <>
          <section className="panel profile">
            <div className="cover">
              <Picture src={u.coverImage} alt="Cover" />
            </div>
            <div className="flex justify-between items-end">
              <Avatar u={u} />
              {user._id === u._id ? (
                <Link className="soft" to="/edit">
                  Edit profile
                </Link>
              ) : (
                <Follow u={u} />
              )}
            </div>
            <h2>{u.displayName}</h2>
            <small>
              @{u.username} · Joined{" "}
              {new Date(u.createdAt).toLocaleDateString()}
            </small>
            <p className="content">{u.bio}</p>
            <div className="stats">
              <Link to={path}>{u.posts} posts</Link>
              <Link to={path + "/followers"}>{u.followers} followers</Link>
              <Link to={path + "/following"}>{u.followingCount} following</Link>
            </div>
          </section>
          {tab ? (
            <section className="panel">
              <h2 className="capitalize">{tab}</h2>
              <List path={"/users/" + u._id + "/" + tab} />
            </section>
          ) : (
            <Timeline path={"/users/" + u._id + "/posts"} />
          )}
        </>
      )}
    </State>
  );
}
export function Edit() {
  const { user, toast, login } = useSession(),
    go = useNavigate(),
    a = useAction();
  return (
    <form
      className="panel stack"
      onSubmit={(e) => {
        e.preventDefault();
        const form = new FormData(e.target);
        for (const k of ["avatar", "coverImage"])
          if (!form.get(k).size) form.delete(k);
        a.mutate(["/users/me", "PATCH", form], {
          onSuccess: (u) => {
            login(u);
            toast("Profile saved");
            go("/u/" + user.username);
          },
        });
      }}
    >
      <label>
        Display name
        <input
          name="displayName"
          required
          maxLength={50}
          defaultValue={user.displayName}
        />
      </label>
      <label>
        Bio
        <textarea maxLength={240} name="bio" defaultValue={user.bio} />
      </label>
      <Upload name="avatar" label="Change profile picture" />
      <Upload name="coverImage" label="Change cover" />
      <small>JPEG, PNG or WebP · 5 MB each</small>
      <button disabled={a.isPending} className="primary">
        Save changes
      </button>
    </form>
  );
}
export function Search() {
  const [params, set] = useSearchParams(),
    q = params.get("q") || "",
    [value, change] = useState(q),
    [posts, toggle] = useState(false);
  useEffect(() => {
    const t = setTimeout(
      () => set(value.trim() ? { q: value.trim() } : {}, { replace: true }),
      300,
    );
    return () => clearTimeout(t);
  }, [value]);
  return (
    <>
      <section className="panel">
        <label className="flex gap-3 items-center">
          <Glass />
          <input
            type="search"
            placeholder="Search people or posts"
            aria-label="Search"
            maxLength={64}
            value={value}
            onChange={(e) => change(e.target.value)}
          />
        </label>
        {q && (
          <div className="flex gap-2 mt-4">
            <button
              className={!posts ? "soft" : ""}
              onClick={() => toggle(false)}
            >
              People
            </button>
            <button
              className={posts ? "soft" : ""}
              onClick={() => toggle(true)}
            >
              Posts
            </button>
          </div>
        )}
      </section>
      {q && posts ? (
        <Timeline path={"/feed/explore?q=" + encodeURIComponent(q)} />
      ) : (
        <section className="panel">
          <h2>{q ? "People" : "Suggested accounts"}</h2>
          <List
            path={
              q
                ? "/users/search?q=" + encodeURIComponent(q)
                : "/users/suggestions"
            }
            empty="No people found"
          />
        </section>
      )}
    </>
  );
}
export function Activity() {
  const q = useList("/notifications"),
    a = useAction();
  return (
    <section className="panel">
      <button
        className="soft"
        disabled={!q.data?.pages[0].unread}
        onClick={() => a.mutate(["/notifications/read-all", "PATCH"])}
      >
        Mark all as read
      </button>
      <List
        path="/notifications"
        empty="You’re all caught up"
        render={(n) => (
          <Link
            key={n._id}
            className={"activity " + (!n.isRead ? "fresh" : "")}
            onClick={() => {
              if (!n.isRead)
                a.mutate(["/notifications/" + n._id + "/read", "PATCH"]);
            }}
            to={
              n.type === "follow"
                ? "/u/" + n.author.username
                : "/posts/" + n.resourceId
            }
          >
            <Avatar u={n.author} />
            <span>
              <strong>{n.author.displayName}</strong>{" "}
              {
                {
                  follow: "followed you",
                  like: "liked your post",
                  comment: "commented on your post",
                }[n.type]
              }
              <small>{time(n.createdAt)}</small>
            </span>
          </Link>
        )}
      />
    </section>
  );
}
