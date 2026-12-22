import { ArrowLeft, CalendarDays, Clock3, Edit3, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { NavLink, useNavigate, useParams } from "react-router-dom";
import { deleteTask, getTask } from "../api.js";
import { formatDate, PriorityLabel, StatusBadge } from "./TaskList.jsx";

export default function TaskDetail({ onChanged }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [task, setTask] = useState(null);
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    getTask(id).then(setTask).catch((requestError) => setError(requestError.message));
  }, [id]);

  async function remove() {
    if (!window.confirm("Delete this task? This cannot be undone.")) return;
    setDeleting(true);
    try {
      await deleteTask(id);
      await onChanged();
      navigate("/tasks");
    } catch (requestError) {
      setError(requestError.message);
      setDeleting(false);
    }
  }

  if (error) return <div className="page-content"><NavLink className="back-link" to="/tasks"><ArrowLeft size={15} /> All tasks</NavLink><div className="form-error">{error}</div></div>;
  if (!task) return <div className="page-content"><div className="loading-line">Loading task…</div></div>;

  return <div className="page-content detail-page">
    <NavLink className="back-link" to="/tasks"><ArrowLeft size={15} /> All tasks</NavLink>
    <div className="detail-topline"><span className="eyebrow">TASK {String(task.id).padStart(3, "0")}</span><div className="detail-actions"><NavLink className="icon-button" to={`/tasks/${id}/edit`} aria-label="Edit task" title="Edit task"><Edit3 size={16} /></NavLink><button className="icon-button danger-icon" onClick={remove} disabled={deleting} aria-label="Delete task" title="Delete task"><Trash2 size={16} /></button></div></div>
    <h1 className={task.status === "done" ? "detail-title is-done" : "detail-title"}>{task.title}</h1>
    <div className="detail-badges"><StatusBadge status={task.status} /><PriorityLabel priority={task.priority} /></div>
    <div className="detail-divider" />
    <div className="detail-section"><span className="eyebrow">NOTES</span><p className="detail-description">{task.description || "No notes added."}</p></div>
    <div className="detail-meta">
      <div><CalendarDays size={16} /><span>Due date</span><strong>{task.due_date ? formatDate(task.due_date) : "No date set"}</strong></div>
      <div><Clock3 size={16} /><span>Created</span><strong>{new Date(task.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</strong></div>
    </div>
  </div>;
}