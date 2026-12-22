import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Moon, PanelRightClose, Sun } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { BrowserRouter, Link, useLocation, useNavigate } from "react-router-dom";
import { TaskWorkspace } from "../features/tasks/TaskWorkspace";
import { useDeleteTask, useTask, useUpdateTask } from "../features/tasks/queries";
import type { Task, TaskPayload } from "../features/tasks/types";
import { TaskForm } from "../features/tasks/components/TaskForm";
import { Toast } from "../shared/components/Toast";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, retry: 1 },
  },
});

function AppFrame() {
  const location = useLocation();
  const navigate = useNavigate();
  const deleteTask = useDeleteTask();
  const pendingDelete = useRef<{ task: Task; timer: number } | null>(null);
  const [toast, setToast] = useState<{ message: string; tone: "success" | "error" } | null>(null);
  const [undoTask, setUndoTask] = useState<Task | null>(null);
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem("taskboard-theme") === "dark");
  const [editing, setEditing] = useState(false);
  const detailMatch = location.pathname.match(/^\/tasks\/(\d+)$/);
  const taskId = detailMatch ? Number(detailMatch[1]) : null;
  const routeState = location.state as { from?: string } | null;
  const returnTo = routeState?.from === "/board" ? "/board" : "/";
  const boardView = location.pathname === "/board" || (taskId !== null && returnTo === "/board");

  useEffect(() => {
    document.documentElement.dataset.theme = darkMode ? "dark" : "light";
    localStorage.setItem("taskboard-theme", darkMode ? "dark" : "light");
  }, [darkMode]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target;
      const typing = target instanceof HTMLElement
        && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));
      if (event.key === "Escape" && taskId !== null) {
        setEditing(false);
        navigate(returnTo);
      } else if (typing || event.metaKey || event.ctrlKey || event.altKey) {
        return;
      } else if (event.key.toLowerCase() === "n") {
        event.preventDefault();
        document.querySelector<HTMLInputElement>('[aria-label="Quick add task"]')?.focus();
      } else if (event.key === "/") {
        event.preventDefault();
        document.querySelector<HTMLInputElement>('[aria-label="Search tasks"]')?.focus();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [navigate, returnTo, taskId]);

  useEffect(() => () => {
    if (pendingDelete.current) window.clearTimeout(pendingDelete.current.timer);
  }, []);

  function showSuccess(message: string) {
    setToast({ message, tone: "success" });
    window.setTimeout(() => setToast(null), 3000);
  }

  function showError(message: string) {
    setToast({ message, tone: "error" });
  }

  async function commitDelete(task: Task) {
    if (pendingDelete.current?.task.id === task.id) {
      window.clearTimeout(pendingDelete.current.timer);
      pendingDelete.current = null;
    }
    setUndoTask(null);
    try {
      await deleteTask.mutateAsync(task.id);
      showSuccess("Task deleted");
    } catch (error) {
      queryClient.setQueryData<Task[]>(["tasks"], (current) => {
        if (current?.some((item) => item.id === task.id)) return current;
        return [...(current ?? []), task].sort((a, b) => b.created_at.localeCompare(a.created_at));
      });
      showError(error instanceof Error ? error.message : "Could not delete task");
    }
  }

  function scheduleDelete(task: Task) {
    if (pendingDelete.current) {
      void commitDelete(pendingDelete.current.task);
    }
    setUndoTask(task);
    const timer = window.setTimeout(() => {
      void commitDelete(task);
    }, 5000);
    pendingDelete.current = { task, timer };
    void queryClient.cancelQueries({ queryKey: ["tasks"] });
    queryClient.setQueryData<Task[]>(["tasks"], (current) => current?.filter((item) => item.id !== task.id));
  }

  function undoDelete() {
    if (!pendingDelete.current || !undoTask) return;
    window.clearTimeout(pendingDelete.current.timer);
    pendingDelete.current = null;
    queryClient.setQueryData<Task[]>(["tasks"], (current) => {
      const restored = [...(current ?? []), undoTask];
      return restored.sort((a, b) => b.created_at.localeCompare(a.created_at));
    });
    setUndoTask(null);
    showSuccess("Delete undone");
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <Link className="brand" to="/" aria-label="Taskboard home">
          <span className="brand-mark">t</span><span>taskboard</span>
        </Link>
        <nav className="main-nav" aria-label="Main navigation">
          <Link className={!boardView ? "active" : ""} to="/">Tasks</Link>
          <Link className={boardView ? "active" : ""} to="/board">Board</Link>
        </nav>
        <button className="theme-toggle" onClick={() => setDarkMode((current) => !current)} aria-label={`Switch to ${darkMode ? "light" : "dark"} mode`}>
          {darkMode ? <Sun size={18} /> : <Moon size={18} />}
          <span>{darkMode ? "Light" : "Dark"}</span>
        </button>
      </header>

      <TaskWorkspace
        key={boardView ? "board" : "list"}
        view={boardView ? "board" : "list"}
        onDelete={scheduleDelete}
        onSuccess={showSuccess}
        onError={showError}
      />
      {taskId !== null && (
        <TaskPanel
          id={taskId}
          editing={editing}
          onEdit={() => setEditing(true)}
          onClose={() => { setEditing(false); navigate(returnTo); }}
          onDelete={(task) => { scheduleDelete(task); navigate(returnTo); }}
          onSuccess={showSuccess}
          onError={showError}
        />
      )}
      {undoTask && <Toast message="Task removed" tone="success" onClose={() => void commitDelete(undoTask)} action={{ label: "Undo", onClick: undoDelete }} />}
      {toast && !undoTask && <Toast message={toast.message} tone={toast.tone} onClose={() => setToast(null)} />}
      <footer className="app-footer"><span>Simple, steady progress.</span><span><kbd>N</kbd> new task <kbd>/</kbd> search</span></footer>
    </div>
  );
}

interface TaskPanelProps {
  id: number;
  editing: boolean;
  onEdit: () => void;
  onClose: () => void;
  onDelete: (task: Task) => void;
  onSuccess: (message: string) => void;
  onError: (message: string) => void;
}

function TaskPanel({ id, editing, onEdit, onClose, onDelete, onSuccess, onError }: TaskPanelProps) {
  const { data: task, isPending, isError, error, refetch } = useTask(id);
  const deleteTask = useDeleteTask();
  const saveTask = useUpdateTask();
  const panelRef = useRef<HTMLElement>(null);
  const initialValues = useMemo(() => task ? {
    title: task.title,
    description: task.description,
    status: task.status,
    priority: task.priority,
    due_date: task.due_date ?? "",
  } : undefined, [task]);

  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const focusable = () => panelRef.current?.querySelectorAll<HTMLElement>(
      'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), a[href]',
    );
    focusable()?.[0]?.focus();

    function keepFocusInside(event: KeyboardEvent) {
      if (event.key !== "Tab") return;
      const elements = focusable();
      if (!elements?.length) return;
      const first = elements[0];
      const last = elements[elements.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", keepFocusInside);
    return () => {
      document.removeEventListener("keydown", keepFocusInside);
      previousFocus?.focus();
    };
  }, [id]);

  async function save(payload: TaskPayload) {
    try {
      await saveTask.mutateAsync({ id, payload });
      onSuccess("Changes saved");
      onClose();
    } catch (saveError) {
      onError(saveError instanceof Error ? saveError.message : "Could not save task");
    }
  }

  if (isPending) return <div className="panel-backdrop" onMouseDown={onClose}><section ref={panelRef} className="detail-panel" role="dialog" aria-modal="true" aria-label="Task detail" onMouseDown={(event) => event.stopPropagation()}><button className="panel-close" onClick={onClose} aria-label="Close panel"><PanelRightClose size={20} /></button><div className="state-card"><span className="spinner" /> Loading task…</div></section></div>;
  if (isError || !task) return <div className="panel-backdrop" onMouseDown={onClose}><section ref={panelRef} className="detail-panel" role="dialog" aria-modal="true" aria-label="Task detail" onMouseDown={(event) => event.stopPropagation()}><button className="panel-close" onClick={onClose} aria-label="Close panel"><PanelRightClose size={20} /></button><div className="state-card state-error" role="alert"><h2>Couldn’t open this task</h2><p>{error instanceof Error ? error.message : "Task not found"}</p><button className="button button-secondary" onClick={() => void refetch()}>Try again</button></div></section></div>;

  return (
    <div className="panel-backdrop" onMouseDown={onClose}>
      <section ref={panelRef} className="detail-panel" role="dialog" aria-modal="true" aria-labelledby="panel-title" onMouseDown={(event) => event.stopPropagation()}>
        <header className="panel-header"><span className="eyebrow">TASK DETAILS</span><button className="panel-close" onClick={onClose} aria-label="Close panel"><PanelRightClose size={20} /></button></header>
        {editing ? <>
          <div className="panel-title-row"><h2 id="panel-title">Edit task</h2></div>
          <TaskForm
            initialValues={initialValues}
            submitting={saveTask.isPending}
            submitLabel="Save changes"
            serverError={saveTask.error instanceof Error ? saveTask.error.message : ""}
            onSubmit={(payload) => void save(payload)}
          />
        </> : <>
          <div className="panel-title-row"><h2 id="panel-title">{task.title}</h2><button className="button button-secondary" onClick={onEdit}>Edit</button></div>
          <div className="detail-tags"><span className={`status-pill status-${task.status}`}>{task.status.replace("_", " ")}</span><span className={`priority-pill priority-${task.priority}`}>{task.priority} priority</span></div>
          <section className="detail-section"><h3>Notes</h3><p>{task.description || "No notes added."}</p></section>
          <section className="detail-section"><h3>Due date</h3><p>{task.due_date ? new Date(`${task.due_date}T12:00:00`).toLocaleDateString(undefined, { dateStyle: "long" }) : "No due date"}</p></section>
          <div className="panel-actions"><button className="button button-danger" onClick={() => onDelete(task)} disabled={deleteTask.isPending}>Delete task</button><button className="button button-secondary" onClick={onClose}>Close</button></div>
        </>}
      </section>
    </div>
  );
}

export default function App() {
  return <QueryClientProvider client={queryClient}><BrowserRouter><AppFrame /></BrowserRouter></QueryClientProvider>;
}
