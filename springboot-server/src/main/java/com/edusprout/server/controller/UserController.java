package com.edusprout.server.controller;

import com.edusprout.server.model.ConnectionRequest;
import com.edusprout.server.model.Course;
import com.edusprout.server.model.User;
import com.edusprout.server.repository.ConnectionRequestRepository;
import com.edusprout.server.repository.CourseRepository;
import com.edusprout.server.repository.UserRepository;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api")
public class UserController {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private CourseRepository courseRepository;

    @Autowired
    private ConnectionRequestRepository connectionRequestRepository;

    @PostMapping("/user/profile")
    public ResponseEntity<?> updateProfile(HttpServletRequest request, @RequestBody Map<String, Object> body) {
        Long userId = (Long) request.getAttribute("userId");
        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Unauthorized"));
        }

        Optional<User> userOpt = userRepository.findById(userId);
        if (userOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "User not found"));
        }

        User user = userOpt.get();

        try {
            if (body.containsKey("name")) user.setName((String) body.get("name"));
            if (body.containsKey("class")) user.setClassVal((String) body.get("class"));
            if (body.containsKey("syllabus")) user.setSyllabus((String) body.get("syllabus"));
            if (body.containsKey("board")) user.setBoard((String) body.get("board"));
            if (body.containsKey("address")) user.setAddress((String) body.get("address"));
            if (body.containsKey("state")) user.setState((String) body.get("state"));
            if (body.containsKey("schedule_preference")) user.setSchedulePreference((String) body.get("schedule_preference"));
            if (body.containsKey("study_goal")) user.setStudyGoal((String) body.get("study_goal"));

            if (body.containsKey("courses")) {
                @SuppressWarnings("unchecked")
                List<?> courseItems = (List<?>) body.get("courses");
                Set<Course> updatedCourses = new HashSet<>();
                if (courseItems != null) {
                    for (Object item : courseItems) {
                        if (item instanceof Number) {
                            Optional<Course> c = courseRepository.findById(((Number) item).longValue());
                            c.ifPresent(updatedCourses::add);
                        } else if (item instanceof String) {
                            String str = (String) item;
                            try {
                                Long courseId = Long.parseLong(str.trim());
                                Optional<Course> c = courseRepository.findById(courseId);
                                if (c.isPresent()) {
                                    updatedCourses.add(c.get());
                                    continue;
                                }
                            } catch (NumberFormatException e) {
                                // Ignore and fall back to find by code
                            }
                            Optional<Course> c = courseRepository.findByCourseCode(str);
                            c.ifPresent(updatedCourses::add);
                        }
                    }
                }
                user.setEnrolledCourses(updatedCourses);
            }

            userRepository.save(user);
            return ResponseEntity.ok(Map.of("user", buildUserResponseMap(user)));

        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(Map.of("error", "Profile update failed"));
        }
    }

    @GetMapping("/students")
    public ResponseEntity<?> getAllStudents(HttpServletRequest request) {
        Long userId = (Long) request.getAttribute("userId");
        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Unauthorized"));
        }

        Optional<User> currentUserOpt = userRepository.findById(userId);
        if (currentUserOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "User not found"));
        }

        User currentUser = currentUserOpt.get();

        // Get all students except current user
        List<User> otherStudents = userRepository.findOtherStudents(userId);
        List<Map<String, Object>> formattedStudents = new ArrayList<>();

        for (User student : otherStudents) {
            // Filter: must be enrolled in at least one course (standard dashboard client behavior)
            if (student.getEnrolledCourses().isEmpty()) {
                continue;
            }

            // Connection request status
            Optional<ConnectionRequest> reqOpt = connectionRequestRepository.findBetweenUsers(currentUser, student);
            String connectionStatus = "none";
            Long requestId = null;

            if (reqOpt.isPresent()) {
                ConnectionRequest connReq = reqOpt.get();
                requestId = connReq.getId();
                if ("accepted".equalsIgnoreCase(connReq.getStatus())) {
                    connectionStatus = "accepted";
                } else if ("pending".equalsIgnoreCase(connReq.getStatus())) {
                    if (connReq.getSender().getId().equals(userId)) {
                        connectionStatus = "pending_sent";
                    } else {
                        connectionStatus = "pending_received";
                    }
                } else if ("rejected".equalsIgnoreCase(connReq.getStatus())) {
                    connectionStatus = "rejected";
                }
            }

            Map<String, Object> map = new HashMap<>();
            map.put("id", student.getId());
            map.put("name", student.getName());
            map.put("email", student.getEmail());
            map.put("schedule_preference", student.getSchedulePreference());
            map.put("study_goal", student.getStudyGoal());
            map.put("connectionStatus", connectionStatus);
            map.put("requestId", requestId);

            // enrolled courses roster
            List<Map<String, Object>> coursesList = new ArrayList<>();
            for (Course c : student.getEnrolledCourses()) {
                coursesList.add(Map.of(
                    "id", c.getId(),
                    "code", c.getCourseCode(),
                    "name", c.getCourseName()
                ));
            }
            map.put("enrolled_courses", coursesList);

            formattedStudents.add(map);
        }

        // Sort alphabetically by name
        formattedStudents.sort((s1, s2) -> ((String) s1.get("name")).compareToIgnoreCase((String) s2.get("name")));

        return ResponseEntity.ok(formattedStudents);
    }

    private Map<String, Object> buildUserResponseMap(User user) {
        Map<String, Object> map = new HashMap<>();
        map.put("id", user.getId());
        map.put("name", user.getName());
        map.put("email", user.getEmail());
        map.put("role", user.getRole());
        map.put("schedule_preference", user.getSchedulePreference());
        map.put("study_goal", user.getStudyGoal());
        map.put("class", user.getClassVal());
        map.put("syllabus", user.getSyllabus());
        map.put("board", user.getBoard());
        map.put("address", user.getAddress());
        map.put("state", user.getState());

        List<Map<String, Object>> coursesList = new ArrayList<>();
        for (Course c : user.getEnrolledCourses()) {
            coursesList.add(Map.of(
                "id", c.getId(),
                "code", c.getCourseCode(),
                "name", c.getCourseName()
            ));
        }
        map.put("courses", coursesList);
        return map;
    }
}
