package com.edusprout.server.repository;

import com.edusprout.server.model.StudyTask;
import com.edusprout.server.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface StudyTaskRepository extends JpaRepository<StudyTask, Long> {
    List<StudyTask> findByUserOrderByCreatedAtDesc(User user);
}
