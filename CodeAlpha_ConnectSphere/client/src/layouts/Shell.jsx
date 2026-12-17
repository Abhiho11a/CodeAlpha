import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  House,
  Compass,
  Bell,
  Search,
  Settings,
  Plus,
  UserRound,
} from "lucide-react";
import { List, Person, Avatar } from "../components/common";
import { useSession } from "../context/session";
import { useList } from "../hooks/data";
import { api } from "../services/api";
export function Brand() {
  return (
    <Link to="/" className="brand">
      <i />
      ConnectSphere
    </Link>
  );
}
export function SettingsPage() {
  const { user, login, toast } = useSession(),
    go = useNavigate();
  return (
    <div className="panel stack">
      <Person u={user} />
      <Link className="soft" to="/edit">
        Edit public profile
      </Link>
      <small>Signing out ends your sessions on all devices.</small>
      <button
        className="primary"
        onClick={async () => {
          try {
            await api("/auth/logout", "POST");
            go("/login", { replace: true });
            login(null);
          } catch (e) {
            toast(e.message);
          }
        }}
      >
        Sign out everywhere
      </button>
    </div>
  );
}
export default function Shell() {
  const { user } = useSession(),
    count = useList("/notifications").data?.pages[0].unread;
  return (
    <div className="layout">
      <aside className="left">
        <Brand />
        <Link className="mobile" aria-label="Account settings" to="/settings">
          <Avatar u={user} />
        </Link>
        <nav>
          {[
            ["/", "Home", House],
            ["/explore", "Explore", Compass],
            ["/search", "Search", Search],
            ["/notifications", "Notifications", Bell],
            ["/u/" + user.username, "Profile", UserRound],
            ["/settings", "Settings", Settings],
            ["/create", "Create post", Plus],
          ].map(([path, title, Icon]) => (
            <NavLink key={path} aria-label={title} to={path}>
              <Icon />
              <span>{title}</span>
              {title === "Notifications" && !!count && <b>{count}</b>}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto">
          <Person u={user} />
        </div>
      </aside>
      <main>
        <Outlet />
      </main>
      <aside className="right">
        <section className="panel">
          <h2>Who to follow</h2>
          <List path="/users/suggestions?limit=4" empty="No new suggestions" />
          <Link className="accent" to="/search">
            Find people →
          </Link>
        </section>
        <small>© ConnectSphere · Connect. Share. Belong.</small>
      </aside>
    </div>
  );
}
