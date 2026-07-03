package com.edusprout.server.controller;

import com.edusprout.server.model.ConnectionRequest;
import com.edusprout.server.model.Course;
import com.edusprout.server.model.User;
import com.edusprout.server.repository.ConnectionRequestRepository;
import com.edusprout.server.repository.UserRepository;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/matches")
public class MatchController {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ConnectionRequestRepository connectionRequestRepository;

    @GetMapping("/{userId}")
    public ResponseEntity<?> getMatches(@PathVariable Long userId, HttpServletRequest request) {
        Long loggedInUserId = (Long) request.getAttribute("userId");
        if (loggedInUserId == null || !userId.equals(loggedInUserId)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", "Unauthorized matches access"));
        }

        Optional<User> currentUserOpt = userRepository.findById(userId);
        if (currentUserOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "User not found"));
        }

        User currentUser = currentUserOpt.get();
        String mySched = currentUser.getSchedulePreference();
        String myGoal = currentUser.getStudyGoal();
        Set<Course> myCourses = currentUser.getEnrolledCourses();

        List<User> otherStudents = userRepository.findOtherStudents(userId);
        List<Map<String, Object>> formattedMatches = new ArrayList<>();

        for (User other : otherStudents) {
            int matchScore = 0;
            if (mySched != null && mySched.equalsIgnoreCase(other.getSchedulePreference())) {
                matchScore += 20;
            }
            if (myGoal != null && myGoal.equalsIgnoreCase(other.getStudyGoal())) {
                matchScore += 20;
            }

            // Calculate shared courses
            Set<Course> otherCourses = other.getEnrolledCourses();
            List<String> sharedCourseNames = new ArrayList<>();
            if (myCourses != null && otherCourses != null) {
                for (Course c : myCourses) {
                    if (otherCourses.contains(c)) {
                        sharedCourseNames.add(c.getCourseName());
                    }
                }
            }

            int maxScoreBenchmark = 40;
            int matchPercentage = Math.min(100, Math.round(((float) matchScore / maxScoreBenchmark) * 100));

            // Get connection request between them
            Optional<ConnectionRequest> reqOpt = connectionRequestRepository.findBetweenUsers(currentUser, other);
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

            Map<String, Object> matchMap = new HashMap<>();
            matchMap.put("id", other.getId());
            matchMap.put("name", other.getName());
            matchMap.put("email", other.getEmail());
            matchMap.put("schedule_preference", other.getSchedulePreference());
            matchMap.put("study_goal", other.getStudyGoal());
            matchMap.put("shared_course_count", sharedCourseNames.size());
            matchMap.put("shared_courses", sharedCourseNames);
            matchMap.put("match_score", matchScore);
            matchMap.put("match_percentage", matchPercentage);
            matchMap.put("connectionStatus", connectionStatus);
            matchMap.put("requestId", requestId);

            formattedMatches.add(matchMap);
        }

        // Sort by match score descending
        formattedMatches.sort((m1, m2) -> Integer.compare((Integer) m2.get("match_score"), (Integer) m1.get("match_score")));

        return ResponseEntity.ok(formattedMatches);
    }
}
