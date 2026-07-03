package com.edusprout.server.controller;

import com.edusprout.server.model.ChatRoom;
import com.edusprout.server.model.ConnectionRequest;
import com.edusprout.server.model.Course;
import com.edusprout.server.model.User;
import com.edusprout.server.repository.ChatRoomRepository;
import com.edusprout.server.repository.ConnectionRequestRepository;
import com.edusprout.server.repository.UserRepository;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/connections")
public class ConnectionController {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ConnectionRequestRepository connectionRequestRepository;

    @Autowired
    private ChatRoomRepository chatRoomRepository;

    @PostMapping("/request")
    public ResponseEntity<?> sendRequest(HttpServletRequest request, @RequestBody Map<String, Object> body) {
        Long userId = (Long) request.getAttribute("userId");
        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Unauthorized"));
        }

        Object peerIdObj = body.get("peerId");
        if (peerIdObj == null) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("error", "peerId is required"));
        }

        Long peerId = ((Number) peerIdObj).longValue();

        if (userId.equals(peerId)) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("error", "Cannot connect to yourself"));
        }

        Optional<User> senderOpt = userRepository.findById(userId);
        Optional<User> receiverOpt = userRepository.findById(peerId);

        if (senderOpt.isEmpty() || receiverOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "User not found"));
        }

        User sender = senderOpt.get();
        User receiver = receiverOpt.get();

        // Check if connection already exists
        Optional<ConnectionRequest> existing = connectionRequestRepository.findBetweenUsers(sender, receiver);
        if (existing.isPresent()) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("error", "Connection request already exists"));
        }

        ConnectionRequest connReq = new ConnectionRequest(sender, receiver, "pending");
        connectionRequestRepository.save(connReq);

        return ResponseEntity.ok(Map.of(
            "request", Map.of(
                "id", connReq.getId(),
                "sender_id", sender.getId(),
                "receiver_id", receiver.getId(),
                "status", connReq.getStatus(),
                "created_at", connReq.getCreatedAt().toString()
            )
        ));
    }

    @GetMapping("/incoming")
    public ResponseEntity<?> getIncomingRequests(HttpServletRequest request) {
        Long userId = (Long) request.getAttribute("userId");
        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Unauthorized"));
        }

        Optional<User> userOpt = userRepository.findById(userId);
        if (userOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "User not found"));
        }

        List<ConnectionRequest> pending = connectionRequestRepository.findByReceiverAndStatus(userOpt.get(), "pending");
        List<Map<String, Object>> formattedList = new ArrayList<>();

        for (ConnectionRequest cr : pending) {
            User sender = cr.getSender();
            Map<String, Object> map = new HashMap<>();
            map.put("request_id", cr.getId());
            map.put("id", sender.getId());
            map.put("name", sender.getName());
            map.put("email", sender.getEmail());
            map.put("schedule_preference", sender.getSchedulePreference());
            map.put("study_goal", sender.getStudyGoal());
            map.put("created_at", cr.getCreatedAt().toString());
            formattedList.add(map);
        }

        return ResponseEntity.ok(formattedList);
    }

    @PostMapping("/respond")
    public ResponseEntity<?> respondRequest(HttpServletRequest request, @RequestBody Map<String, Object> body) {
        Long userId = (Long) request.getAttribute("userId");
        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Unauthorized"));
        }

        Object reqIdObj = body.get("requestId");
        String action = (String) body.get("action"); // 'accept' or 'reject'

        if (reqIdObj == null || action == null) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("error", "requestId and action are required"));
        }

        Long requestId = ((Number) reqIdObj).longValue();

        if (!"accept".equalsIgnoreCase(action) && !"reject".equalsIgnoreCase(action)) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("error", "Invalid action, must be accept or reject"));
        }

        Optional<ConnectionRequest> crOpt = connectionRequestRepository.findById(requestId);
        if (crOpt.isEmpty() || !crOpt.get().getReceiver().getId().equals(userId)) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "Connection request not found or unauthorized"));
        }

        ConnectionRequest connReq = crOpt.get();

        if ("reject".equalsIgnoreCase(action)) {
            connectionRequestRepository.delete(connReq);
            return ResponseEntity.ok(Map.of("message", "Connection request rejected successfully"));
        }

        // Accept connection request
        connReq.setStatus("accepted");
        connectionRequestRepository.save(connReq);

        User sender = connReq.getSender();
        User receiver = connReq.getReceiver();

        List<ChatRoom> senderRooms = chatRoomRepository.findByMember(sender);

        // 1. Create a General direct chat room (course = null) so they can discuss any subject
        boolean generalRoomExists = false;
        for (ChatRoom room : senderRooms) {
            if (room.getCourse() == null && room.getMembers().contains(receiver)) {
                generalRoomExists = true;
                break;
            }
        }

        if (!generalRoomExists) {
            ChatRoom room = new ChatRoom();
            room.setCourse(null); // Null course represents "General Discussion / Any Subject"
            
            Set<User> members = new HashSet<>();
            members.add(sender);
            members.add(receiver);
            room.setMembers(members);
            
            chatRoomRepository.save(room);
            System.out.println("Created general direct chat room ID " + room.getId() + " between " + sender.getName() + " and " + receiver.getName());
        }

        // 2. Auto-create chat room for their first mutual course if it exists
        Set<Course> senderCourses = sender.getEnrolledCourses();
        Set<Course> receiverCourses = receiver.getEnrolledCourses();

        Course mutualCourse = null;
        if (senderCourses != null && receiverCourses != null) {
            for (Course sc : senderCourses) {
                if (receiverCourses.contains(sc)) {
                    mutualCourse = sc;
                    break;
                }
            }
        }

        if (mutualCourse != null) {
            // Check if chat room already exists between them for this course
            boolean roomExists = false;
            for (ChatRoom room : senderRooms) {
                if (room.getCourse() != null && room.getCourse().getId().equals(mutualCourse.getId())) {
                    if (room.getMembers().contains(receiver)) {
                        roomExists = true;
                        break;
                    }
                }
            }

            if (!roomExists) {
                ChatRoom room = new ChatRoom();
                room.setCourse(mutualCourse);
                
                Set<User> members = new HashSet<>();
                members.add(sender);
                members.add(receiver);
                room.setMembers(members);
                
                chatRoomRepository.save(room);
                System.out.println("Created study chat room ID " + room.getId() + " for mutual course: " + mutualCourse.getCourseCode());
            }
        }

        return ResponseEntity.ok(Map.of("message", "Connection request accepted successfully"));
    }
}
