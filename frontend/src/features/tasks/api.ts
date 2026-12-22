import type { Task, TaskPayload } from "./types";

const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/$/, "");

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${apiBaseUrl}/api${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });

  if (!response.ok) {
    let message = "Something went wrong. Please try again.";
    try {
      const body: unknown = await response.json();
      if (typeof body === "object" && body !== null && "error" in body && typeof body.error === "string") {
        message = body.error;
      }
    } catch {
      // Some server errors do not include a JSON body.
    }
    throw new ApiError(message, response.status);
  }

  if (response.status === 204) return null as T;
  return response.json() as Promise<T>;
}

export const taskApi = {
  list: () => request<Task[]>("/tasks"),
  get: (id: number) => request<Task>(`/tasks/${id}`),
  create: (task: TaskPayload) =>
    request<Task>("/tasks", { method: "POST", body: JSON.stringify(task) }),
  update: (id: number, task: TaskPayload) =>
    request<Task>(`/tasks/${id}`, { method: "PUT", body: JSON.stringify(task) }),
  remove: (id: number) => request<null>(`/tasks/${id}`, { method: "DELETE" }),
};
