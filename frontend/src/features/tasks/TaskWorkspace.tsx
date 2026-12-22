import { useMemo, useRef, useState, type DragEvent, type FormEvent } from "react";
import { LayoutGrid, List, Plus, Search, SlidersHorizontal, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { TaskCard } from "./components/TaskCard";
import { useCreateTask, useTasks, useUpdateTask } from "./queries";
import type { Task, TaskPriority, TaskStatus } from "./types";

const statusColumns: { status: TaskStatus; label: string }[] = [
  { status: "todo", label: "To do" },
  { status: "in_progress", label: "In progress" },
  { status: "done", label: "Done" },
];

type SortOption = "newest" | "oldest" | "title" | "due";

interface TaskWorkspaceProps {
  view: "list" | "board";
  onDelete: (task: Task) => void;
  onSuccess: (message: string) => void;
  onError: (message: string) => void;
}

export function TaskWorkspace({ view, onDelete, onSuccess, onError }: TaskWorkspaceProps) {
  const navigate = useNavigate();
  const searchRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<TaskStatus | "all">("all");
  const [priority, setPriority] = useState<TaskPriority | "all">("all");
  const [sort, setSort] = useState<SortOption>("newest");
  const [quickTitle, setQuickTitle] = useState("");
  const [quickError, setQuickError] = useState("");
  const { data: tasks = [], isPending, isError, error, refetch } = useTasks();
  const createTask = useCreateTask();
  const updateTask = useUpdateTask();

  const filteredTasks = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase();
    return tasks
      .filter((task) => (status === "all" || task.status === status))
      .filter((task) => (priority === "all" || task.priority === priority))
      .filter((task) => !needle || task.title.toLocaleLowerCase().includes(needle) || task.description.toLocaleLowerCase().includes(needle))
      .sort((a, b) => {
        if (sort === "title") return a.title.localeCompare(b.title);
        if (sort === "oldest") return a.created_at.localeCompare(b.created_at);
        if (sort === "due") return (a.due_date ?? "9999").localeCompare(b.due_date ?? "9999");
        return b.created_at.localeCompare(a.created_at);
      });
  }, [tasks, query, status, priority, sort]);

  async function quickAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = quickTitle.trim();
    if (!title) return;
    setQuickError("");
    try {
      await createTask.mutateAsync({
        title,
        description: "",
        status: "todo",
        priority: "normal",
        due_date: null,
      });
      setQuickTitle("");
      onSuccess("Task added");
    } catch (mutationError) {
      setQuickError(mutationError instanceof Error ? mutationError.message : "Could not create task");
    }
  }

  function changeStatus(task: Task, nextStatus: TaskStatus) {
    updateTask.mutate({ id: task.id, payload: {
      title: task.title,
      description: task.description,
      status: nextStatus,
      priority: task.priority,
      due_date: task.due_date,
    } }, {
      onSuccess: () => onSuccess("Task updated"),
      onError: (mutationError) => onError(mutationError instanceof Error ? mutationError.message : "Could not update task"),
    });
  }

  function dropTask(event: DragEvent<HTMLElement>, nextStatus: TaskStatus) {
    event.preventDefault();
    const id = Number(event.dataTransfer.getData("text/task-id"));
    const task = tasks.find((item) => item.id === id);
    if (task && task.status !== nextStatus) changeStatus(task, nextStatus);
  }

  return (
    <main className="workspace">
      <section className="page-heading">
        <div>
          <p className="eyebrow">YOUR WORKSPACE</p>
          <h1>{view === "board" ? "Task board" : "Tasks"}</h1>
          <p className="subheading">A clear view of what needs your attention.</p>
        </div>
        <span className="task-total">{tasks.length} {tasks.length === 1 ? "task" : "tasks"}</span>
      </section>

      <form className="quick-add" onSubmit={(event) => void quickAdd(event)}>
        <Plus size={20} aria-hidden="true" />
        <input
          value={quickTitle}
          onChange={(event) => setQuickTitle(event.target.value)}
          placeholder="Add a task… press Enter"
          aria-label="Quick add task"
          maxLength={160}
        />
        <span className="key-hint">Enter</span>
        <button className="button button-primary" type="submit" disabled={!quickTitle.trim() || createTask.isPending}>
          {createTask.isPending ? "Adding…" : "Add"}
        </button>
      </form>
      {quickError && <p className="form-error inline-error" role="alert">{quickError}</p>}

      <section className="toolbar" aria-label="Task filters">
        <label className="search-field">
          <Search size={18} aria-hidden="true" />
          <input ref={searchRef} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search tasks" aria-label="Search tasks" />
          {query && <button className="quiet-icon" type="button" onClick={() => setQuery("")} aria-label="Clear search"><X size={16} /></button>}
          {!query && <span className="key-hint">/</span>}
        </label>
        <label className="filter-field">
          <SlidersHorizontal size={16} aria-hidden="true" />
          <span className="sr-only">Filter by status</span>
          <select value={status} onChange={(event) => setStatus(event.target.value as TaskStatus | "all")} aria-label="Filter by status">
            <option value="all">All statuses</option><option value="todo">To do</option><option value="in_progress">In progress</option><option value="done">Done</option>
          </select>
        </label>
        <label className="filter-field">
          <span className="sr-only">Filter by priority</span>
          <select value={priority} onChange={(event) => setPriority(event.target.value as TaskPriority | "all")} aria-label="Filter by priority">
            <option value="all">All priorities</option><option value="high">High priority</option><option value="normal">Normal priority</option><option value="low">Low priority</option>
          </select>
        </label>
        <label className="filter-field sort-field">
          <span className="sr-only">Sort tasks</span>
          <select value={sort} onChange={(event) => setSort(event.target.value as SortOption)} aria-label="Sort tasks">
            <option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="title">Title A–Z</option><option value="due">Due date</option>
          </select>
        </label>
        <div className="view-switch" aria-label="Change task view">
          <button className={view === "list" ? "selected" : ""} onClick={() => navigate("/")} aria-label="List view"><List size={17} /></button>
          <button className={view === "board" ? "selected" : ""} onClick={() => navigate("/board")} aria-label="Board view"><LayoutGrid size={17} /></button>
        </div>
      </section>

      {isPending ? <div className="state-card" role="status"><span className="spinner" /> Loading tasks…</div>
        : isError ? <div className="state-card state-error" role="alert"><strong>Tasks couldn’t load</strong><p>{error instanceof Error ? error.message : "Check your connection and try again."}</p><button className="button button-secondary" onClick={() => void refetch()}>Try again</button></div>
          : tasks.length === 0 ? <div className="state-card empty-state"><span className="empty-mark"><Plus size={22} /></span><h2>A fresh start</h2><p>Add your first task above. You can set its status, priority, and due date anytime.</p></div>
            : filteredTasks.length === 0 ? <div className="state-card empty-state"><span className="empty-mark"><Search size={20} /></span><h2>No matches</h2><p>Try a different search or clear a filter.</p><button className="button button-secondary" onClick={() => { setQuery(""); setStatus("all"); setPriority("all"); }}>Clear filters</button></div>
              : view === "list" ? <section className="task-list" aria-label="Task list">
                {filteredTasks.map((task) => <TaskCard key={task.id} task={task} onOpen={(item) => navigate(`/tasks/${item.id}`, { state: { from: "/" } })} onDelete={onDelete} onStatusChange={changeStatus} />)}
              </section> : <section className="board" aria-label="Task board">
                {statusColumns.map((column) => {
                  const columnTasks = filteredTasks.filter((task) => task.status === column.status);
                  return <div
                    className="board-column"
                    key={column.status}
                    onDragOver={(event) => { event.preventDefault(); event.dataTransfer.dropEffect = "move"; }}
                    onDrop={(event) => dropTask(event, column.status)}
                  >
                    <header><span className={`column-dot dot-${column.status}`} /><h2>{column.label}</h2><span className="column-count">{columnTasks.length}</span></header>
                    <div className="board-cards">
                      {columnTasks.map((task) => <TaskCard key={task.id} task={task} draggable onOpen={(item) => navigate(`/tasks/${item.id}`, { state: { from: "/board" } })} onDelete={onDelete} onStatusChange={changeStatus} />)}
                      {!columnTasks.length && <p className="column-empty">Drop a task here</p>}
                    </div>
                  </div>;
                })}
              </section>}
      <span className="sr-only" aria-live="polite">{updateTask.isPending ? "Saving task changes" : ""}</span>
    </main>
  );
}
