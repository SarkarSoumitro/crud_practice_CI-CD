import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { taskApi } from "./api";
import type { Task, TaskPayload } from "./types";

export const taskKeys = {
  all: ["tasks"] as const,
  detail: (id: number) => ["tasks", id] as const,
};

export function useTasks() {
  return useQuery({ queryKey: taskKeys.all, queryFn: taskApi.list });
}

export function useTask(id: number) {
  return useQuery({
    queryKey: taskKeys.detail(id),
    queryFn: () => taskApi.get(id),
    enabled: Number.isFinite(id) && id > 0,
  });
}

export function useCreateTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: taskApi.create,
    onMutate: async (payload: TaskPayload) => {
      await queryClient.cancelQueries({ queryKey: taskKeys.all });
      const previous = queryClient.getQueryData<Task[]>(taskKeys.all);
      const now = new Date().toISOString();
      const optimistic: Task = {
        ...payload,
        due_date: payload.due_date,
        id: -Date.now(),
        created_at: now,
        updated_at: now,
      };
      queryClient.setQueryData<Task[]>(taskKeys.all, (current) => [optimistic, ...(current ?? [])]);
      return { previous };
    },
    onError: (_error, _payload, context) => {
      if (context?.previous) queryClient.setQueryData(taskKeys.all, context.previous);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: taskKeys.all }),
  });
}

export function useUpdateTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: TaskPayload }) => taskApi.update(id, payload),
    onMutate: async ({ id, payload }) => {
      await queryClient.cancelQueries({ queryKey: taskKeys.all });
      const previous = queryClient.getQueryData<Task[]>(taskKeys.all);
      queryClient.setQueryData<Task[]>(taskKeys.all, (current) =>
        current?.map((task) => task.id === id ? { ...task, ...payload } : task),
      );
      queryClient.setQueryData<Task>(taskKeys.detail(id), (current) =>
        current ? { ...current, ...payload } : current,
      );
      return { previous };
    },
    onError: (_error, { id }, context) => {
      if (context?.previous) queryClient.setQueryData(taskKeys.all, context.previous);
      queryClient.invalidateQueries({ queryKey: taskKeys.detail(id) });
    },
    onSettled: (_data, _error, { id }) => {
      queryClient.invalidateQueries({ queryKey: taskKeys.all });
      queryClient.invalidateQueries({ queryKey: taskKeys.detail(id) });
    },
  });
}

export function useDeleteTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: taskApi.remove,
    onMutate: async (id: number) => {
      await queryClient.cancelQueries({ queryKey: taskKeys.all });
      const previous = queryClient.getQueryData<Task[]>(taskKeys.all);
      queryClient.setQueryData<Task[]>(taskKeys.all, (current) => current?.filter((task) => task.id !== id));
      return { previous };
    },
    onError: (_error, _id, context) => {
      if (context?.previous) queryClient.setQueryData(taskKeys.all, context.previous);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: taskKeys.all }),
  });
}
