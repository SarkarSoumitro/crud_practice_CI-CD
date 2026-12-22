export async function request(path, options = {}) {
  const response = await fetch(`/api${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  if (!response.ok) {
    const result = await response.json().catch(() => ({}));
    throw new Error(result.error || "Something went wrong. Please try again.");
  }

  if (response.status === 204) return null;
  return response.json();
}

export const getTasks = () => request("/tasks");
export const getTask = (id) => request(`/tasks/${id}`);
export const createTask = (task) =>
  request("/tasks", { method: "POST", body: JSON.stringify(task) });
export const updateTask = (id, task) =>
  request(`/tasks/${id}`, { method: "PUT", body: JSON.stringify(task) });
export const deleteTask = (id) => request(`/tasks/${id}`, { method: "DELETE" });