import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { taskFormSchema, type TaskFormValues, type TaskPayload, emptyTaskForm } from "../types";

interface TaskFormProps {
  initialValues?: TaskFormValues;
  submitting: boolean;
  submitLabel: string;
  serverError?: string;
  onSubmit: (payload: TaskPayload) => void;
}

function fieldForServerError(message: string): keyof TaskFormValues | undefined {
  const normalized = message.toLowerCase();
  if (normalized.includes("title")) return "title";
  if (normalized.includes("notes") || normalized.includes("description")) return "description";
  if (normalized.includes("status")) return "status";
  if (normalized.includes("priority")) return "priority";
  if (normalized.includes("date")) return "due_date";
  return undefined;
}

export function TaskForm({ initialValues = emptyTaskForm, submitting, submitLabel, serverError, onSubmit }: TaskFormProps) {
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<TaskFormValues>({
    resolver: zodResolver(taskFormSchema),
    defaultValues: initialValues,
  });

  useEffect(() => reset(initialValues), [initialValues, reset]);

  useEffect(() => {
    if (!serverError) return;
    const field = fieldForServerError(serverError);
    if (field) setError(field, { type: "server", message: serverError });
  }, [serverError, setError]);

  const submit = handleSubmit((values) => onSubmit({
    ...values,
    title: values.title.trim(),
    due_date: values.due_date || null,
  }));

  return (
    <form className="task-form" onSubmit={(event) => void submit(event)} noValidate>
      {serverError && !fieldForServerError(serverError) && <p className="form-error" role="alert">{serverError}</p>}
      <label className="field">
        <span>Task title</span>
        <input autoFocus {...register("title")} maxLength={160} placeholder="What needs doing?" aria-invalid={Boolean(errors.title)} />
        {errors.title && <small className="field-error" role="alert">{errors.title.message}</small>}
      </label>
      <label className="field">
        <span>Notes <em>Optional</em></span>
        <textarea {...register("description")} rows={4} maxLength={10000} placeholder="Add a little context…" aria-invalid={Boolean(errors.description)} />
        {errors.description && <small className="field-error" role="alert">{errors.description.message}</small>}
      </label>
      <div className="form-row">
        <label className="field"><span>Status</span>
          <select {...register("status")}>
            <option value="todo">To do</option><option value="in_progress">In progress</option><option value="done">Done</option>
          </select>
          {errors.status && <small className="field-error" role="alert">{errors.status.message}</small>}
        </label>
        <label className="field"><span>Priority</span>
          <select {...register("priority")}>
            <option value="low">Low</option><option value="normal">Normal</option><option value="high">High</option>
          </select>
          {errors.priority && <small className="field-error" role="alert">{errors.priority.message}</small>}
        </label>
      </div>
      <label className="field"><span>Due date <em>Optional</em></span>
        <input type="date" {...register("due_date")} />
        {errors.due_date && <small className="field-error" role="alert">{errors.due_date.message}</small>}
      </label>
      <button className="button button-primary form-submit" type="submit" disabled={submitting}>
        {submitting ? "Saving…" : submitLabel}
      </button>
    </form>
  );
}
