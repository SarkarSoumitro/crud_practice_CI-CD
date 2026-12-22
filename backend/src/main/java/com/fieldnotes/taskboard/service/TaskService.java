package com.fieldnotes.taskboard.service;

import com.fieldnotes.taskboard.dto.TaskRequest;
import com.fieldnotes.taskboard.model.Task;
import com.fieldnotes.taskboard.repository.TaskRepository;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class TaskService {
    private final TaskRepository taskRepository;

    public TaskService(TaskRepository taskRepository) {
        this.taskRepository = taskRepository;
    }

    @Transactional(readOnly = true)
    public List<Task> listTasks() {
        return taskRepository.findAllByOrderByCreatedAtDescIdDesc();
    }

    @Transactional(readOnly = true)
    public Task getTask(Long id) {
        return findTask(id);
    }

    @Transactional
    public Task createTask(TaskRequest request) {
        return taskRepository.save(toTask(request));
    }

    @Transactional
    public Task updateTask(Long id, TaskRequest request) {
        Task task = findTask(id);
        Task updates = toTask(request);
        task.update(updates.getTitle(), updates.getDescription(), updates.getStatus(),
                updates.getPriority(), updates.getDueDate());
        return taskRepository.save(task);
    }

    @Transactional
    public void deleteTask(Long id) {
        taskRepository.delete(findTask(id));
    }

    private Task findTask(Long id) {
        return taskRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Task not found"));
    }

    private Task toTask(TaskRequest request) {
        return new Task(
                request.title().trim(),
                request.description() == null ? "" : request.description().trim(),
                request.status() == null ? "todo" : request.status(),
                request.priority() == null ? "normal" : request.priority(),
                request.dueDate());
    }
}