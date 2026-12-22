import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { createTask, deleteTask, getTasks, request } from "./api.js";

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
});

test("getTasks requests the tasks endpoint and returns JSON", async () => {
  globalThis.fetch = async (url, options) => {
    assert.equal(url, "/api/tasks");
    assert.equal(options.headers["Content-Type"], "application/json");
    return Response.json([{ id: 1, title: "Write tests" }]);
  };

  assert.deepEqual(await getTasks(), [{ id: 1, title: "Write tests" }]);
});

test("createTask sends the task as JSON in a POST request", async () => {
  const task = { title: "Write tests" };
  globalThis.fetch = async (url, options) => {
    assert.equal(url, "/api/tasks");
    assert.equal(options.method, "POST");
    assert.equal(options.body, JSON.stringify(task));
    return Response.json({ id: 5, ...task }, { status: 201 });
  };

  assert.deepEqual(await createTask(task), { id: 5, title: task.title });
});

test("deleteTask returns null for a successful 204 response", async () => {
  globalThis.fetch = async (url, options) => {
    assert.equal(url, "/api/tasks/5");
    assert.equal(options.method, "DELETE");
    return new Response(null, { status: 204 });
  };

  assert.equal(await deleteTask(5), null);
});

test("request reports the API error message", async () => {
  globalThis.fetch = async () => Response.json({ error: "Task not found" }, { status: 404 });

  await assert.rejects(request("/tasks/999"), { message: "Task not found" });
});

test("request falls back to a generic message for non-JSON errors", async () => {
  globalThis.fetch = async () => new Response("Unavailable", { status: 503 });

  await assert.rejects(request("/tasks"), {
    message: "Something went wrong. Please try again.",
  });
});
