import {
  Routes,
  Route,
  Navigate,
  useLocation,
  useParams,
  Link,
} from "react-router-dom";
import { useSession } from "../context/session";
import Shell, { SettingsPage } from "../layouts/Shell";
import { Landing, Auth } from "../pages/Public";
import { Profile, Activity, Edit, Search } from "../pages/Community";
import Composer from "../features/Composer";
import { Timeline, Thread } from "../features/Post";
function Dynamic({ tab }) {
  const { id, name } = useParams();
  return id ? <Thread key={id} id={id} /> : <Profile name={name} tab={tab} />;
}
export default function App() {
  const { user } = useSession(),
    loc = useLocation();
  if (!user)
    return (
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Auth key="in" />} />
        <Route path="/register" element={<Auth key="up" signup />} />
        <Route
          path="*"
          element={
            <Navigate
              replace
              to="/login"
              state={{ from: loc.pathname + loc.search }}
            />
          }
        />
      </Routes>
    );
  return (
    <Routes>
      <Route element={<Shell />}>
        {[
          [
            "/",
            "Home",
            <>
              <Composer />
              <Timeline path="/feed/home" />
            </>,
          ],
          ["/explore", "Explore", <Timeline path="/feed/explore" />],
          ["/create", "Create post", <Composer standalone />],
          ["/edit", "Edit profile", <Edit />],
          ["/notifications", "Notifications", <Activity />],
          ["/settings", "Account settings", <SettingsPage />],
          ["/search", "Search", <Search />],
          ["/posts/:id", "Post", <Dynamic />],
          ["/u/:name", "Profile", <Dynamic />],
          ["/u/:name/followers", "Followers", <Dynamic tab="followers" />],
          ["/u/:name/following", "Following", <Dynamic tab="following" />],
          ["/login", "", <Navigate to="/" replace />],
          ["/register", "", <Navigate to="/" replace />],
          ["*", "Page not found", <Link to="/">Return home</Link>],
        ].map(([path, title, page]) => (
          <Route
            key={path}
            path={path}
            element={
              <div key={path}>
                <h1>{title}</h1>
                {page}
              </div>
            }
          />
        ))}
      </Route>
    </Routes>
  );
}
