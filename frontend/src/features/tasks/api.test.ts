import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, taskApi } from "./api";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("taskApi", () => {
  it("uses the existing tasks endpoint and returns task data", async () => {
    const tasks = [{ id: 1, title: "Test", status: "todo" }];
    const fetchMock = vi.fn().mockResolvedValue(Response.json(tasks));
    vi.stubGlobal("fetch", fetchMock);

    await expect(taskApi.list()).resolves.toEqual(tasks);
    expect(fetchMock).toHaveBeenCalledWith("/api/tasks", expect.objectContaining({
      headers: { "Content-Type": "application/json" },
    }));
  });

  it("sends a task payload to the existing create endpoint", async () => {
    const payload = {
      title: "Task",
      description: "",
      status: "todo" as const,
      priority: "normal" as const,
      due_date: null,
    };
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ id: 2, ...payload }, { status: 201 })));

    await expect(taskApi.create(payload)).resolves.toMatchObject({ id: 2, title: "Task" });
    expect(fetch).toHaveBeenCalledWith("/api/tasks", expect.objectContaining({
      method: "POST",
      body: JSON.stringify(payload),
    }));
  });

  it("uses the backend error field for failed requests", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ error: "Title is required" }, { status: 400 })));

    await expect(taskApi.create({
      title: "",
      description: "",
      status: "todo",
      priority: "normal",
      due_date: null,
    })).rejects.toEqual(expect.objectContaining<ApiError>({
      name: "ApiError",
      message: "Title is required",
      status: 400,
    }));
  });
});
