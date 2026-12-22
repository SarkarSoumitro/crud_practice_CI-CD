package com.fieldnotes.taskboard.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

public record TaskRequest(
        @NotBlank(message = "Title is required") @Size(max = 160, message = "Title must be 160 characters or fewer") String title,
        @Size(max = 10000, message = "Notes must be 10000 characters or fewer") String description,
        @Pattern(regexp = "todo|in_progress|done", message = "Invalid task status") String status,
        @Pattern(regexp = "low|normal|high", message = "Invalid task priority") String priority,
        LocalDate dueDate) {
}