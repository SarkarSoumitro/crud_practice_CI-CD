import { ArrowDownUp, ArrowUpRight, Circle, CircleCheck, Clock3, Plus, Search, X } from "lucide-react";
import { useMemo, useState } from "react";
import { NavLink } from "react-router-dom";

const statusNames = { todo: "To do", in_progress: "In progress", done: "Done" };

export function StatusBadge({ status }) {
  const Icon = status === "done" ? CircleCheck : status === "in_progress" ? Clock3 : Circle;
  return <span className={`status-badge status-${status}`}><Icon size={13} />{statusNames[status] || status}</span>;
}

export function PriorityLabel({ priority }) {
  return <span className={`priority priority-${priority}`}><i />{priority}</span>;
}

export function TaskRows({ tasks, compact = false }) {
  if (!tasks.length) return null;
  return <div className={`task-table${compact ? " compact" : ""}`}>
    {!compact && <div className="table-head"><span>Task</span><span>Status</span><span>Priority</span><span>Due date</span><span /></div>}
    {tasks.map((task) => <NavLink className="task-row" to={`/tasks/${task.id}`} key={task.id}>
      <div className="task-title-cell"><span className={`task-check${task.status === "done" ? " checked" : ""}`}>{task.status === "done" && <CircleCheck size={17} />}</span><span><strong>{task.title}</strong>{task.description && !compact && <small>{task.description}</small>}</span></div>
      <StatusBadge status={task.status} />
      <PriorityLabel priority={task.priority} />
      <span className="due-date">{task.due_date ? formatDate(task.due_date) : "—"}</span>
      <ArrowUpRight className="row-arrow" size={16} />
    </NavLink>)}
  </div>;
}

export function formatDate(value) {
  return new Date(`${value.slice(0, 10)}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export default function TaskList({ tasks, loading }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const filteredTasks = useMemo(() => {
    const searchTerm = query.trim().toLowerCase();
    return tasks.filter((task) => {
      const matchesStatus = status === "all" || task.status === status;
      const matchesQuery = !searchTerm
        || task.title.toLowerCase().includes(searchTerm)
        || task.description?.toLowerCase().includes(searchTerm);
      return matchesStatus && matchesQuery;
    });
  }, [tasks, query, status]);
  return <div className="page-content list-page">
    <div className="page-title-row"><div><div className="eyebrow">YOUR WORKSPACE</div><h1>All tasks</h1><p className="page-subtitle">{tasks.length} {tasks.length === 1 ? "task" : "tasks"} in your workspace</p></div><NavLink className="button button-dark" to="/tasks/new"><Plus size={16} /> New task</NavLink></div>
    <div className="task-controls">
      <label className="task-search">
        <Search size={16} aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search tasks or notes"
          aria-label="Search tasks or notes"
        />
        {query && <button type="button" onClick={() => setQuery("")} aria-label="Clear search"><X size={15} /></button>}
      </label>
      <label className="status-filter">
        <span>Status</span>
        <select value={status} onChange={(event) => setStatus(event.target.value)} aria-label="Filter tasks by status">
          <option value="all">All statuses</option>
          <option value="todo">To do</option>
          <option value="in_progress">In progress</option>
          <option value="done">Done</option>
        </select>
      </label>
    </div>
    <div className="list-toolbar"><span><ArrowDownUp size={15} /> Sorted by recently added</span><span className="table-count">{filteredTasks.length} OF {tasks.length} TASKS</span></div>
    {loading ? <div className="loading-line">Loading your tasks…</div> : filteredTasks.length ? <TaskRows tasks={filteredTasks} /> : tasks.length ? <div className="empty-inline"><p>No tasks match these filters.</p><button className="clear-filters" type="button" onClick={() => { setQuery(""); setStatus("all"); }}>Clear filters</button></div> : <div className="empty-inline"><p>Your task list is clear.</p><NavLink to="/tasks/new"><Plus size={15} /> Create a task</NavLink></div>}
  </div>;
}