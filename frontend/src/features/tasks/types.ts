import { z } from "zod";

export const taskStatusSchema = z.enum(["todo", "in_progress", "done"]);
export const taskPrioritySchema = z.enum(["low", "normal", "high"]);

export const taskFormSchema = z.object({
  title: z.string().trim().min(1, "A title is required").max(160, "Title must be 160 characters or fewer"),
  description: z.string().max(10000, "Notes must be 10000 characters or fewer"),
  status: taskStatusSchema,
  priority: taskPrioritySchema,
  due_date: z.string().refine((value) => {
    if (!value) return true;
    const date = new Date(`${value}T00:00:00Z`);
    return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
  }, "Enter a valid date"),
});

export type TaskStatus = z.infer<typeof taskStatusSchema>;
export type TaskPriority = z.infer<typeof taskPrioritySchema>;
export type TaskFormValues = z.infer<typeof taskFormSchema>;

export interface Task {
  id: number;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  due_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface TaskPayload {
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  due_date: string | null;
}

export const emptyTaskForm: TaskFormValues = {
  title: "",
  description: "",
  status: "todo",
  priority: "normal",
  due_date: "",
};
