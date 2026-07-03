package com.edusprout.server.controller;

import com.edusprout.server.model.StudyTask;
import com.edusprout.server.model.User;
import com.edusprout.server.repository.StudyTaskRepository;
import com.edusprout.server.repository.UserRepository;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/tasks")
public class TaskController {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private StudyTaskRepository studyTaskRepository;

    @GetMapping
    public ResponseEntity<?> getTasks(HttpServletRequest request) {
        Long userId = (Long) request.getAttribute("userId");
        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Unauthorized"));
        }

        Optional<User> userOpt = userRepository.findById(userId);
        if (userOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "User not found"));
        }

        List<StudyTask> tasks = studyTaskRepository.findByUserOrderByCreatedAtDesc(userOpt.get());
        List<Map<String, Object>> formattedList = new ArrayList<>();

        for (StudyTask t : tasks) {
            Map<String, Object> map = new HashMap<>();
            map.put("id", t.getId());
            map.put("user_id", t.getUser().getId());
            map.put("task_text", t.getTaskText());
            map.put("is_completed", t.getIsCompleted());
            map.put("created_at", t.getCreatedAt().toString());
            formattedList.add(map);
        }

        return ResponseEntity.ok(formattedList);
    }

    @PostMapping
    public ResponseEntity<?> createTask(HttpServletRequest request, @RequestBody Map<String, String> body) {
        Long userId = (Long) request.getAttribute("userId");
        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Unauthorized"));
        }

        String taskText = body.get("task_text");
        if (taskText == null || taskText.trim().isEmpty()) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("error", "task_text is required"));
        }

        Optional<User> userOpt = userRepository.findById(userId);
        if (userOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "User not found"));
        }

        StudyTask task = new StudyTask(userOpt.get(), taskText.trim(), false);
        studyTaskRepository.save(task);

        return ResponseEntity.ok(Map.of(
            "id", task.getId(),
            "user_id", userId,
            "task_text", task.getTaskText(),
            "is_completed", task.getIsCompleted(),
            "created_at", task.getCreatedAt().toString()
        ));
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> updateTask(HttpServletRequest request, @PathVariable Long id, @RequestBody Map<String, Object> body) {
        Long userId = (Long) request.getAttribute("userId");
        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Unauthorized"));
        }

        Optional<StudyTask> taskOpt = studyTaskRepository.findById(id);
        if (taskOpt.isEmpty() || !taskOpt.get().getUser().getId().equals(userId)) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "Task not found or unauthorized"));
        }

        StudyTask task = taskOpt.get();
        if (body.containsKey("is_completed")) {
            task.setIsCompleted((Boolean) body.get("is_completed"));
        }
        studyTaskRepository.save(task);

        return ResponseEntity.ok(Map.of(
            "id", task.getId(),
            "user_id", userId,
            "task_text", task.getTaskText(),
            "is_completed", task.getIsCompleted(),
            "created_at", task.getCreatedAt().toString()
        ));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteTask(HttpServletRequest request, @PathVariable Long id) {
        Long userId = (Long) request.getAttribute("userId");
        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Unauthorized"));
        }

        Optional<StudyTask> taskOpt = studyTaskRepository.findById(id);
        if (taskOpt.isEmpty() || !taskOpt.get().getUser().getId().equals(userId)) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "Task not found or unauthorized"));
        }

        studyTaskRepository.delete(taskOpt.get());
        return ResponseEntity.ok(Map.of("message", "Task deleted successfully"));
    }
}
