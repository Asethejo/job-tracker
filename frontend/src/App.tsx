import { useEffect, useState } from "react";
import { useAuth } from "./auth";
import AuthPage from "./components/AuthPage";
import Dashboard from "./components/Dashboard";
import ApplicationsPage from "./components/ApplicationsPage";
import ContactsPage from "./components/ContactsPage";

type View = "dashboard" | "applications" | "contacts";

const NAV: { id: View; label: string; icon: string }[] = [
  { id: "dashboard", label: "Dashboard", icon: "◫" },
  { id: "applications", label: "Applications", icon: "▤" },
  { id: "contacts", label: "Contacts", icon: "◉" },
];

export default function App() {
  const { user, logout } = useAuth();
  const [view, setView] = useState<View>("dashboard");
  const [theme, setTheme] = useState<"light" | "dark">(
    () => (localStorage.getItem("jt_theme") as "light" | "dark") ?? "light"
  );

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("jt_theme", theme);
  }, [theme]);

  if (!user) return <AuthPage />;

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          Job<span>Tracker</span>
        </div>
        <nav>
          {NAV.map((item) => (
            <button
              key={item.id}
              className={`nav-item ${view === item.id ? "active" : ""}`}
              onClick={() => setView(item.id)}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>

        <div className="sidebar-foot">
          <button className="ghost theme-toggle" onClick={() => setTheme(theme === "light" ? "dark" : "light")}>
            {theme === "light" ? "Dark mode" : "Light mode"}
          </button>
          <div className="me">
            <div className="avatar">{user.name.charAt(0).toUpperCase()}</div>
            <div className="me-text">
              <strong>{user.name}</strong>
              <small>{user.email}</small>
            </div>
          </div>
          <button className="ghost" onClick={logout}>Log out</button>
        </div>
      </aside>

      <main>
        {view === "dashboard" && <Dashboard />}
        {view === "applications" && <ApplicationsPage />}
        {view === "contacts" && <ContactsPage />}
      </main>
    </div>
  );
}
