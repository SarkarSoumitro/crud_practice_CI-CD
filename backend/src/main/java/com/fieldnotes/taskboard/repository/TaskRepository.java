package com.fieldnotes.taskboard.repository;

import com.fieldnotes.taskboard.model.Task;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TaskRepository extends JpaRepository<Task, Long> {
    List<Task> findAllByOrderByCreatedAtDescIdDesc();
}