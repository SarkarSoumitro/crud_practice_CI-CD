package com.fieldnotes.taskboard.controller;

import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fieldnotes.taskboard.config.ApiCorsConfiguration;
import com.fieldnotes.taskboard.dto.TaskRequest;
import com.fieldnotes.taskboard.exception.ApiExceptionHandler;
import com.fieldnotes.taskboard.model.Task;
import com.fieldnotes.taskboard.service.TaskService;
import java.time.LocalDate;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.context.annotation.Import;

@WebMvcTest(TaskController.class)
@Import({ApiExceptionHandler.class, ApiCorsConfiguration.class})
class TaskControllerTest {
    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private TaskService taskService;

    @Test
    void createTaskReturnsCreatedTaskAndUsesSnakeCaseJson() throws Exception {
        when(taskService.createTask(org.mockito.ArgumentMatchers.any(TaskRequest.class)))
                .thenReturn(new Task("Plan release", "Release notes", "in_progress", "high",
                        LocalDate.parse("2026-12-31")));

        mockMvc.perform(post("/api/tasks")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "Plan release",
                                  "description": "Release notes",
                                  "status": "in_progress",
                                  "priority": "high",
                                  "due_date": "2026-12-31"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.title").value("Plan release"))
                .andExpect(jsonPath("$.status").value("in_progress"))
                .andExpect(jsonPath("$.due_date").value("2026-12-31"));

        verify(taskService).createTask(argThat(request ->
                request.title().equals("Plan release")
                        && request.dueDate().equals(LocalDate.parse("2026-12-31"))));
    }

    @Test
    void createTaskRejectsBlankTitle() throws Exception {
        mockMvc.perform(post("/api/tasks")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "   ",
                                  "description": "",
                                  "status": "todo",
                                  "priority": "normal"
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("Title is required"));
    }

    @Test
    void createTaskRejectsInvalidStatus() throws Exception {
        mockMvc.perform(post("/api/tasks")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "Plan release",
                                  "status": "blocked"
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("Invalid task status"));
    }

    @Test
    void apiAllowsRequestsFromProductionFrontendOrigin() throws Exception {
        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options("/api/tasks")
                        .header("Origin", "https://crud9.duckdns.org")
                        .header("Access-Control-Request-Method", "POST"))
                .andExpect(status().isOk())
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.header()
                        .string("Access-Control-Allow-Origin", "https://crud9.duckdns.org"));
    }
}
