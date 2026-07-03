package com.edusprout.server.controller;

import com.edusprout.server.config.JwtUtil;
import com.edusprout.server.model.Course;
import com.edusprout.server.model.User;
import com.edusprout.server.repository.CourseRepository;
import com.edusprout.server.repository.UserRepository;
import org.mindrot.jbcrypt.BCrypt;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private CourseRepository courseRepository;

    @Autowired
    private JwtUtil jwtUtil;

    public static class RegisterRequest {
        public String name;
        public String email;
        public String password;
        public String role; // 'student', 'teacher', 'admin'
        public String schedule_preference;
        public String study_goal;
        public List<String> courses; // Course codes
        public String passcode;
        public Integer age;
        public String classVal; // Map 'class' manually since it's a java keyword
        public String syllabus;
        public String board;
        public String father_name;
        public String mother_name;
        public String address;
        public String state;

        // Custom setter for 'class' from JSON mapping if needed, but Map is easier to extract custom fields if they conflict with java keywords.
        // We will just map request fields manually from a Map to avoid any jackson 'class' mapping errors!
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody Map<String, Object> body) {
        try {
            String name = (String) body.get("name");
            String email = (String) body.get("email");
            if (email != null && (name == null || name.trim().isEmpty())) {
                name = email.trim().toLowerCase();
            }
            String password = (String) body.get("password");
            String role = (String) body.get("role");
            String schedulePreference = (String) body.get("schedule_preference");
            String studyGoal = (String) body.get("study_goal");
            String passcode = (String) body.get("passcode");
            
            Integer age = null;
            if (body.get("age") != null) {
                Object ageObj = body.get("age");
                if (ageObj instanceof Number) {
                    age = ((Number) ageObj).intValue();
                } else if (ageObj instanceof String && !((String) ageObj).toString().trim().isEmpty()) {
                    try {
                        age = Integer.parseInt(((String) ageObj).toString().trim());
                    } catch (NumberFormatException e) {
                        // Keep as null if not a valid integer string
                    }
                }
            }
            String classVal = (String) body.get("class"); // mapped from "class" keyword
            String syllabus = (String) body.get("syllabus");
            String board = (String) body.get("board");
            String fatherName = (String) body.get("father_name");
            String motherName = (String) body.get("mother_name");
            String address = (String) body.get("address");
            String state = (String) body.get("state");

            @SuppressWarnings("unchecked")
            List<String> courses = (List<String>) body.get("courses");

            if (name == null || email == null || password == null) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("error", "Name, email and password are required"));
            }

            String cleanEmail = email.trim().toLowerCase();

            if (userRepository.findByEmail(cleanEmail).isPresent()) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("error", "Email is already registered"));
            }

            // Force role to student only
            role = "student";

            User user = new User();
            user.setName(name);
            user.setEmail(cleanEmail);
            user.setPasswordHash(BCrypt.hashpw(password, BCrypt.gensalt(4)));
            user.setRole(role.toLowerCase());
            user.setSchedulePreference(schedulePreference != null && !schedulePreference.trim().isEmpty() ? schedulePreference : "Flexible");
            user.setStudyGoal(studyGoal != null && !studyGoal.trim().isEmpty() ? studyGoal : "Deep Dive");
            user.setClassVal(classVal);
            user.setSyllabus(syllabus);
            user.setBoard(board);
            user.setAddress(address);
            user.setState(state);

            // Add courses if any
            if (body.get("courses") != null) {
                @SuppressWarnings("unchecked")
                List<String> requestCourses = (List<String>) body.get("courses");
                if (requestCourses != null && !requestCourses.isEmpty()) {
                    Set<Course> userCourses = new HashSet<>();
                    for (String code : requestCourses) {
                        Optional<Course> courseOpt = courseRepository.findByCourseCode(code);
                        courseOpt.ifPresent(userCourses::add);
                    }
                    user.setEnrolledCourses(userCourses);
                }
            }

            userRepository.save(user);

            // Generate Token
            String token = jwtUtil.generateToken(user.getId(), user.getEmail(), user.getRole());

            return ResponseEntity.ok(Map.of(
                "token", token,
                "user", buildUserResponseMap(user)
            ));

        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(Map.of("error", "Server registration error"));
        }
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody Map<String, String> body) {
        String email = body.get("email");
        String password = body.get("password");

        if (email == null || password == null) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("error", "Email and password are required"));
        }

        String cleanEmail = email.trim().toLowerCase();
        Optional<User> userOpt = userRepository.findByEmail(cleanEmail);

        if (userOpt.isEmpty() || !BCrypt.checkpw(password, userOpt.get().getPasswordHash())) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Invalid email or password"));
        }

        User user = userOpt.get();
        String token = jwtUtil.generateToken(user.getId(), user.getEmail(), user.getRole());

        return ResponseEntity.ok(Map.of(
            "token", token,
            "user", buildUserResponseMap(user)
        ));
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<?> forgotPassword(@RequestBody Map<String, String> body) {
        String email = body.get("email");
        if (email == null) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("error", "Email is required"));
        }

        String cleanEmail = email.trim().toLowerCase();
        Optional<User> userOpt = userRepository.findByEmail(cleanEmail);

        if (userOpt.isEmpty()) {
            return ResponseEntity.ok(Map.of("message", "If that email is registered, recovery instructions have been sent."));
        }

        User user = userOpt.get();
        
        // Generate raw random token
        byte[] bytes = new byte[16];
        new SecureRandom().nextBytes(bytes);
        StringBuilder sb = new StringBuilder();
        for (byte b : bytes) {
            sb.append(String.format("%02x", b));
        }
        String token = sb.toString();
        LocalDateTime expiry = LocalDateTime.now().plusHours(1);

        user.setResetToken(token);
        user.setResetTokenExpiry(expiry);
        userRepository.save(user);

        // Print recovery email to console simulator
        System.out.println("\n============================================================");
        System.out.println("📧 OUTGOING EMAIL (PASSWORD RECOVERY SIMULATOR)");
        System.out.println("To: " + cleanEmail);
        System.out.println("Subject: EduSprout - Password Reset Request");
        System.out.println("\nHi " + user.getName() + ",");
        System.out.println("\nYou requested a password reset for your EduSprout account.");
        System.out.println("Please copy the link below and open it in your browser to recover your account:");
        System.out.println("\nhttp://localhost:3000/?action=reset-password&token=" + token + "&email=" + cleanEmail);
        System.out.println("============================================================\n");

        return ResponseEntity.ok(Map.of("message", "Password reset link generated. Check console logs."));
    }

    @PostMapping("/reset-password")
    public ResponseEntity<?> resetPassword(@RequestBody Map<String, String> body) {
        String email = body.get("email");
        String token = body.get("token");
        String newPassword = body.get("newPassword");

        if (email == null || token == null || newPassword == null) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("error", "Email, token, and new password are required"));
        }

        if (newPassword.length() < 6) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("error", "Password must be at least 6 characters long"));
        }

        String cleanEmail = email.trim().toLowerCase();
        Optional<User> userOpt = userRepository.findByEmail(cleanEmail);

        if (userOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("error", "Invalid or expired password reset link."));
        }

        User user = userOpt.get();
        if (user.getResetToken() == null || !user.getResetToken().equals(token) || 
            user.getResetTokenExpiry() == null || user.getResetTokenExpiry().isBefore(LocalDateTime.now())) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("error", "Invalid or expired password reset link."));
        }

        user.setPasswordHash(BCrypt.hashpw(newPassword, BCrypt.gensalt(4)));
        user.setResetToken(null);
        user.setResetTokenExpiry(null);
        userRepository.save(user);

        return ResponseEntity.ok(Map.of("message", "Password updated successfully! You can now sign in."));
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
