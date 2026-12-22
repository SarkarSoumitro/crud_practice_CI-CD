import { CalendarDays, Circle, CircleCheck, Clock3, Trash2 } from "lucide-react";
import type { Task, TaskStatus } from "../types";

const statusLabel: Record<TaskStatus, string> = {
  todo: "To do",
  in_progress: "In progress112",
  done: "Done",
};

interface TaskCardProps {
  task: Task;
  onOpen: (task: Task) => void;
  onDelete: (task: Task) => void;
  onStatusChange: (task: Task, status: TaskStatus) => void;
  draggable?: boolean;
}

export function TaskCard({ task, onOpen, onDelete, onStatusChange, draggable = false }: TaskCardProps) {
  const StatusIcon = task.status === "done" ? CircleCheck : task.status === "in_progress" ? Clock3 : Circle;

  return (
    <article
      className="task-card"
      draggable={draggable}
      onDragStart={(event) => {
        event.dataTransfer.setData("text/task-id", String(task.id));
        event.dataTransfer.effectAllowed = "move";
      }}
    >
      <div className="task-card-heading">
        <button className="task-title" onClick={() => onOpen(task)}>{task.title}</button>
        <button className="icon-button task-delete" aria-label={`Delete ${task.title}`} onClick={() => onDelete(task)}>
          <Trash2 size={16} />
        </button>
      </div>
      {task.description && <p className="task-description">{task.description}</p>}
      <div className="task-card-meta">
        <label className={`status-pill status-${task.status}`}>
          <StatusIcon size={14} />
          <span className="sr-only">Status</span>
          <select
            aria-label={`Status for ${task.title}`}
            value={task.status}
            onChange={(event) => onStatusChange(task, event.target.value as TaskStatus)}
          >
            {Object.entries(statusLabel).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <span className={`priority-pill priority-${task.priority}`}>{task.priority}</span>
        {task.due_date && <span className="due-pill"><CalendarDays size={13} />{new Date(`${task.due_date}T12:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</span>}
      </div>
    </article>
  );
}
