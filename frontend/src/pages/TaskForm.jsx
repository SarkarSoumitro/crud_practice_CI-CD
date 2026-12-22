import { ArrowLeft, CalendarDays, Check, ChevronDown } from "lucide-react";
import { useEffect, useState } from "react";
import { NavLink, useNavigate, useParams } from "react-router-dom";
import { createTask, getTask, updateTask } from "../api.js";

const blankTask = { title: "", description: "", status: "todo", priority: "normal", due_date: "" };

export default function TaskForm({ onSaved }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState(blankTask);
  const [loading, setLoading] = useState(Boolean(id));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!id) return;
    getTask(id).then((task) => setForm({ ...task, due_date: task.due_date?.slice(0, 10) || "" }))
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false));
  }, [id]);

  function change(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const task = id ? await updateTask(id, form) : await createTask(form);
      await onSaved();
      navigate(`/tasks/${task.id}`);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <div className="page-content"><div className="loading-line">Loading task…</div></div>;

  return <div className="page-content form-page">
    <NavLink className="back-link" to={id ? `/tasks/${id}` : "/tasks"}><ArrowLeft size={15} /> {id ? "Back to task" : "All tasks"}</NavLink>
    <div className="form-heading"><div className="eyebrow">{id ? "MAKE AN UPDATE" : "GET IT OUT OF YOUR HEAD"}</div><h1>{id ? "Edit task" : "New task"}</h1><p>Give it a name, add a few details, and set it in motion.</p></div>
    <form className="task-form" onSubmit={submit}>
      {error && <div className="form-error" role="alert">{error}</div>}
      <label className="field-label" htmlFor="title">Task name <span>Required</span></label>
      <input id="title" name="title" value={form.title} onChange={change} maxLength={160} placeholder="What needs doing?" required autoFocus />
      <div className="field-meta"><span>Make it clear and actionable</span><span>{form.title.length}/160</span></div>
      <label className="field-label" htmlFor="description">Notes <span>Optional</span></label>
      <textarea id="description" name="description" value={form.description} onChange={change} rows={5} placeholder="Add context, links, or the next small step…" />
      <div className="form-grid">
        <div><label className="field-label" htmlFor="status">Status</label><div className="select-wrap"><select id="status" name="status" value={form.status} onChange={change}><option value="todo">To do</option><option value="in_progress">In progress</option><option value="done">Done</option></select><ChevronDown size={16} /></div></div>
        <div><label className="field-label" htmlFor="priority">Priority</label><div className="select-wrap"><select id="priority" name="priority" value={form.priority} onChange={change}><option value="low">Low</option><option value="normal">Normal</option><option value="high">High</option></select><ChevronDown size={16} /></div></div>
      </div>
      <label className="field-label" htmlFor="due_date">Due date <span>Optional</span></label>
      <div className="date-wrap"><input id="due_date" name="due_date" type="date" value={form.due_date || ""} onChange={change} /><CalendarDays size={16} /></div>
      <div className="form-actions"><NavLink className="button button-quiet" to={id ? `/tasks/${id}` : "/tasks"}>Cancel</NavLink><button className="button button-dark" type="submit" disabled={saving}>{saving ? "Saving…" : <><Check size={16} /> {id ? "Save changes" : "Create task"}</>}</button></div>
    </form>
  </div>;
}