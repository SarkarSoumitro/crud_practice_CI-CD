package com.fieldnotes.taskboard.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.fieldnotes.taskboard.dto.TaskRequest;
import com.fieldnotes.taskboard.model.Task;
import com.fieldnotes.taskboard.repository.TaskRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

@ExtendWith(MockitoExtension.class)
class TaskServiceTest {
    @Mock
    private TaskRepository taskRepository;

    private TaskService taskService;

    @BeforeEach
    void setUp() {
        taskService = new TaskService(taskRepository);
    }

    @Test
    void listTasksReturnsTasksInRepositoryOrder() {
        List<Task> tasks = List.of(task("First"), task("Second"));
        when(taskRepository.findAllByOrderByCreatedAtDescIdDesc()).thenReturn(tasks);

        assertSame(tasks, taskService.listTasks());
    }

    @Test
    void getTaskThrowsNotFoundWhenTaskDoesNotExist() {
        when(taskRepository.findById(42L)).thenReturn(Optional.empty());

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class, () -> taskService.getTask(42L));

        assertEquals(HttpStatus.NOT_FOUND, exception.getStatusCode());
        assertEquals("Task not found", exception.getReason());
    }

    @Test
    void createTaskTrimsValuesAndAppliesDefaults() {
        when(taskRepository.save(any(Task.class))).thenAnswer(invocation -> invocation.getArgument(0));

        Task created = taskService.createTask(new TaskRequest("  Write tests  ", "  Notes  ", null, null, null));

        assertEquals("Write tests", created.getTitle());
        assertEquals("Notes", created.getDescription());
        assertEquals("todo", created.getStatus());
        assertEquals("normal", created.getPriority());
    }

    @Test
    void updateTaskReplacesTaskFields() {
        Task existing = task("Old title");
        when(taskRepository.findById(7L)).thenReturn(Optional.of(existing));
        when(taskRepository.save(existing)).thenReturn(existing);

        Task updated = taskService.updateTask(
                7L, new TaskRequest("  New title ", null, "done", "high", LocalDate.parse("2026-12-31")));

        assertSame(existing, updated);
        assertEquals("New title", updated.getTitle());
        assertEquals("", updated.getDescription());
        assertEquals("done", updated.getStatus());
        assertEquals("high", updated.getPriority());
        assertEquals(LocalDate.parse("2026-12-31"), updated.getDueDate());
    }

    @Test
    void deleteTaskRemovesTheFoundTask() {
        Task existing = task("Remove me");
        when(taskRepository.findById(3L)).thenReturn(Optional.of(existing));

        taskService.deleteTask(3L);

        verify(taskRepository).delete(existing);
    }

    private Task task(String title) {
        return new Task(title, "", "todo", "normal", null);
    }
}
