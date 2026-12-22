import { useEffect, useState } from "react";
import {
  Activity,
  ArrowUpRight,
  Check,
  CheckCheck,
  CircleHelp,
  ClipboardList,
  Plus,
} from "lucide-react";
import { NavLink, Route, Routes, useLocation } from "react-router-dom";
import { getTasks } from "./api.js";
import TaskDetail from "./pages/TaskDetail.jsx";
import TaskForm from "./pages/TaskForm.jsx";
import TaskList from "./pages/TaskList.jsx";

const navItems = [
  { to: "/", label: "Overview", icon: Activity, end: true },
  { to: "/tasks", label: "All tasks", icon: ClipboardList },
];

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const location = useLocation();

  async function refreshTasks() {
    try {
      setLoadError("");
      setTasks(await getTasks());
    } catch (error) {
      setLoadError(error.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refreshTasks();
  }, []);

  const pageTitle = location.pathname.startsWith("/tasks/new")
    ? "New task"
    : location.pathname.includes("/edit")
      ? "Edit task"
      : location.pathname.startsWith("/tasks/")
        ? "Task details"
        : location.pathname === "/tasks"
          ? "All tasks"
          : "Overview";

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <NavLink className="brand" to="/" aria-label="Fieldnotes home">
          <span className="brand-mark">f.</span>
          <span className="brand-copy">fieldnotes<span>WORKSPACE</span></span>
        </NavLink>
        <div className="workspace-switcher">
          <span className="workspace-dot" />
          <span>Personal workspace</span>
          <span className="switcher-caret">⌄</span>
        </div>
        <div className="nav-caption">WORKSPACE</div>
        <nav className="primary-nav" aria-label="Main navigation">
          {navItems.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}>
              <Icon size={17} strokeWidth={1.8} />
              <span>{label}</span>
              {label === "All tasks" && <span className="nav-count">{tasks.length}</span>}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-note">
            <div className="note-icon"><CheckCheck size={17} /></div>
            <p>A little progress<br />adds up.</p>
            <span>Keep your focus close.</span>
          </div>
          <button className="help-link" type="button"><CircleHelp size={16} /> Help & feedback</button>
          <div className="profile-row">
            <div className="avatar">Y</div>
            <div><strong>Your workspace</strong><span>Free plan</span></div>
            <span className="profile-dots">···</span>
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumb"><span>Workspace</span><span className="crumb-divider">/</span><strong>{pageTitle}</strong></div>
          <NavLink className="topbar-create" to="/tasks/new"><Plus size={16} /> <span>New task</span></NavLink>
        </header>
        {loadError && <div className="global-error" role="alert">{loadError}<button onClick={refreshTasks}>Retry</button></div>}
        <Routes>
          <Route path="/" element={<Overview tasks={tasks} loading={loading} />} />
          <Route path="/tasks" element={<TaskList tasks={tasks} loading={loading} onRefresh={refreshTasks} />} />
          <Route path="/tasks/new" element={<TaskForm onSaved={refreshTasks} />} />
          <Route path="/tasks/:id" element={<TaskDetail onChanged={refreshTasks} />} />
          <Route path="/tasks/:id/edit" element={<TaskForm onSaved={refreshTasks} />} />
          <Route path="*" element={<div className="page-content"><h1>Page not found</h1><NavLink to="/">Back to overview</NavLink></div>} />
        </Routes>
      </main>
    </div>
  );
}

function Overview({ tasks, loading }) {
  const completed = tasks.filter((task) => task.status === "done").length;
  const active = tasks.filter((task) => task.status !== "done").length;
  const today = new Date().toISOString().slice(0, 10);
  const dueSoon = tasks.filter((task) => task.due_date && task.due_date <= today && task.status !== "done").length;
  const recent = [...tasks].slice(0, 5);
  const weekday = new Date().toLocaleDateString("en-US", { weekday: "long" }).toUpperCase();

  return (
    <div className="page-content overview-page">
      <div className="welcome-row">
        <div><div className="eyebrow">{weekday}, YOUR WORKSPACE</div><h1>Make room for<br /><em>good work.</em></h1></div>
        <div className="welcome-stamp"><span>DAILY NOTE</span><strong>{new Date().toLocaleDateString("en-US", { day: "2-digit" })}</strong><small>{new Date().toLocaleDateString("en-US", { month: "short" }).toUpperCase()}</small></div>
      </div>
      <div className="metrics-row">
        <Metric label="In progress" value={active} note="Tasks on your plate" color="green" />
        <Metric label="Completed" value={completed} note="A solid bit of progress" color="blue" />
        <Metric label="Past due" value={dueSoon} note="Worth a quick look" color="coral" />
      </div>
      <section className="section-block">
        <div className="section-heading"><div><span className="eyebrow">YOUR QUEUE</span><h2>Recent tasks</h2></div><NavLink className="text-link" to="/tasks">View all <ArrowUpRight size={15} /></NavLink></div>
        {loading ? <div className="loading-line">Loading your tasks…</div> : recent.length ? <TaskList tasks={recent} compact /> : <EmptyState />}
      </section>
      <section className="focus-strip">
        <div className="focus-symbol"><Check size={18} /></div>
        <div><strong>Small steps, steady pace.</strong><p>Capture what's on your mind, then give one thing your attention.</p></div>
        <NavLink to="/tasks/new" aria-label="Add a task"><Plus size={18} /></NavLink>
      </section>
    </div>
  );
}

function Metric({ label, value, note, color }) {
  return <div className={`metric metric-${color}`}><div className="metric-top"><span>{label}</span><span className="metric-mark" /></div><strong>{value}</strong><small>{note}</small></div>;
}

function EmptyState() {
  return <div className="empty-state"><div className="empty-icon"><ClipboardList size={21} /></div><h3>Nothing on your list yet</h3><p>Create a task to give your next idea a place to land.</p><NavLink className="button button-dark" to="/tasks/new"><Plus size={16} /> Add your first task</NavLink></div>;
}