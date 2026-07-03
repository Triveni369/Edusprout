package com.edusprout.server.controller;

import com.edusprout.server.model.ChatRoom;
import com.edusprout.server.model.Course;
import com.edusprout.server.model.Message;
import com.edusprout.server.model.User;
import com.edusprout.server.repository.ChatRoomRepository;
import com.edusprout.server.repository.CourseRepository;
import com.edusprout.server.repository.MessageRepository;
import com.edusprout.server.repository.UserRepository;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/chat-rooms")
public class ChatRoomController {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ChatRoomRepository chatRoomRepository;

    @Autowired
    private MessageRepository messageRepository;

    @Autowired
    private CourseRepository courseRepository;

    @GetMapping
    public ResponseEntity<?> getChatRooms(HttpServletRequest request) {
        Long userId = (Long) request.getAttribute("userId");
        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Unauthorized"));
        }

        Optional<User> userOpt = userRepository.findById(userId);
        if (userOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "User not found"));
        }

        User user = userOpt.get();
        List<ChatRoom> rooms = chatRoomRepository.findByMember(user);
        List<Map<String, Object>> formattedRooms = new ArrayList<>();

        for (ChatRoom room : rooms) {
            // Find peers (all members except logged-in user)
            List<String> peerNames = new ArrayList<>();
            for (User member : room.getMembers()) {
                if (!member.getId().equals(userId)) {
                    peerNames.add(member.getName());
                }
            }
            String peerName = peerNames.isEmpty() ? "Study Room" : String.join(", ", peerNames);

            // Fetch last message
            List<Message> messages = messageRepository.findByRoomOrderBySentAtAsc(room);
            String lastMessage = "";
            String lastMessageTime = "";
            if (!messages.isEmpty()) {
                Message lastMsg = messages.get(messages.size() - 1);
                lastMessage = lastMsg.getMessageText();
                lastMessageTime = lastMsg.getSentAt().toString();
            }

            Map<String, Object> map = new HashMap<>();
            map.put("room_id", room.getId().toString());
            map.put("course_id", room.getCourse() != null ? room.getCourse().getId().toString() : null);
            map.put("course_code", room.getCourse() != null ? room.getCourse().getCourseCode() : null);
            map.put("course_name", room.getCourse() != null ? room.getCourse().getCourseName() : null);
            map.put("peer_name", peerName);
            map.put("last_message", lastMessage);
            map.put("last_message_time", lastMessageTime);

            formattedRooms.add(map);
        }

        // Sort by last message time descending (newest chat activity first)
        formattedRooms.sort((r1, r2) -> {
            String t1 = (String) r1.get("last_message_time");
            String t2 = (String) r2.get("last_message_time");
            if (t1 == null || t1.isEmpty()) return 1;
            if (t2 == null || t2.isEmpty()) return -1;
            return t2.compareTo(t1);
        });

        return ResponseEntity.ok(formattedRooms);
    }

    @PostMapping
    public ResponseEntity<?> createRoom(HttpServletRequest request, @RequestBody Map<String, Object> body) {
        Long userId = (Long) request.getAttribute("userId");
        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Unauthorized"));
        }

        Object courseIdObj = body.get("courseId");
        Object peerIdObj = body.get("peerId");
        Optional<User> userOpt = userRepository.findById(userId);

        if (userOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "User not found"));
        }

        User currentUser = userOpt.get();

        // If no courseId is provided, retrieve or create a general direct study room (course = null)
        if (courseIdObj == null) {
            if (peerIdObj == null) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("error", "Either courseId or peerId is required"));
            }
            Long peerId = ((Number) peerIdObj).longValue();
            Optional<User> peerOpt = userRepository.findById(peerId);
            if (peerOpt.isEmpty()) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "Peer user not found"));
            }
            User peerUser = peerOpt.get();

            // Check if general room already exists between these users
            List<ChatRoom> existingRooms = chatRoomRepository.findByMember(currentUser);
            for (ChatRoom room : existingRooms) {
                if (room.getCourse() == null && room.getMembers().contains(peerUser)) {
                    return ResponseEntity.ok(Map.of(
                        "room_id", room.getId().toString(),
                        "course_id", "",
                        "message", "Existing general chat room retrieved"
                    ));
                }
            }

            // Otherwise, create a new general study room
            ChatRoom room = new ChatRoom();
            room.setCourse(null);
            
            Set<User> members = new HashSet<>();
            members.add(currentUser);
            members.add(peerUser);
            room.setMembers(members);
            
            chatRoomRepository.save(room);

            return ResponseEntity.ok(Map.of(
                "room_id", room.getId().toString(),
                "course_id", "",
                "message", "General chat room created successfully"
            ));
        }

        Long courseId = ((Number) courseIdObj).longValue();
        Optional<Course> courseOpt = courseRepository.findById(courseId);

        if (courseOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "Course not found"));
        }

        ChatRoom room = new ChatRoom();
        room.setCourse(courseOpt.get());
        
        Set<User> members = new HashSet<>();
        members.add(currentUser);

        if (peerIdObj != null) {
            Long peerId = ((Number) peerIdObj).longValue();
            Optional<User> peerOpt = userRepository.findById(peerId);
            peerOpt.ifPresent(members::add);
        }

        room.setMembers(members);

        chatRoomRepository.save(room);

        // Check if there is a starting attachment URL to send as the initial message
        String attachmentUrl = (String) body.get("attachmentUrl");
        if (attachmentUrl != null && !attachmentUrl.trim().isEmpty()) {
            Message firstMessage = new Message(room, currentUser, "Conversation started.", attachmentUrl);
            messageRepository.save(firstMessage);
        }

        return ResponseEntity.ok(Map.of(
            "room_id", room.getId().toString(),
            "course_id", courseId.toString(),
            "message", "Chat room created successfully"
        ));
    }

    @GetMapping("/{roomId}/messages")
    public ResponseEntity<?> getRoomMessages(HttpServletRequest request, @PathVariable Long roomId) {
        Long userId = (Long) request.getAttribute("userId");
        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Unauthorized"));
        }

        Optional<ChatRoom> roomOpt = chatRoomRepository.findById(roomId);
        if (roomOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "Chat room not found"));
        }

        ChatRoom room = roomOpt.get();
        // Check if user is a member
        boolean isMember = false;
        for (User m : room.getMembers()) {
            if (m.getId().equals(userId)) {
                isMember = true;
                break;
            }
        }

        // Allow teachers to read messages too (teachers can be observers)
        String userRole = (String) request.getAttribute("role");
        if (!isMember && !"teacher".equalsIgnoreCase(userRole)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", "Not a member of this chat room"));
        }

        List<Message> messages = messageRepository.findByRoomOrderBySentAtAsc(room);
        List<Map<String, Object>> formattedList = new ArrayList<>();

        for (Message m : messages) {
            Map<String, Object> map = new HashMap<>();
            map.put("id", m.getId());
            map.put("room_id", m.getRoom().getId().toString());
            map.put("sender_id", m.getSender().getId().toString());
            map.put("peer_name", m.getSender().getName());
            map.put("message_text", m.getMessageText());
            map.put("attachment_url", m.getAttachmentUrl());
            map.put("sent_at", m.getSentAt().toString());
            formattedList.add(map);
        }

        return ResponseEntity.ok(formattedList);
    }

    @GetMapping("/{roomId}/members")
    public ResponseEntity<?> getRoomMembers(HttpServletRequest request, @PathVariable Long roomId) {
        Long userId = (Long) request.getAttribute("userId");
        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Unauthorized"));
        }

        Optional<ChatRoom> roomOpt = chatRoomRepository.findById(roomId);
        if (roomOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "Chat room not found"));
        }

        ChatRoom room = roomOpt.get();
        List<Map<String, Object>> formattedMembers = new ArrayList<>();

        for (User m : room.getMembers()) {
            Map<String, Object> map = new HashMap<>();
            map.put("id", m.getId());
            map.put("name", m.getName());
            map.put("email", m.getEmail());
            map.put("role", m.getRole());
            formattedMembers.add(map);
        }

        return ResponseEntity.ok(formattedMembers);
    }

    @PostMapping("/{roomId}/members")
    public ResponseEntity<?> inviteMember(HttpServletRequest request, @PathVariable Long roomId, @RequestBody Map<String, Object> body) {
        Long userId = (Long) request.getAttribute("userId");
        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Unauthorized"));
        }

        Object peerIdObj = body.get("peerId");
        if (peerIdObj == null) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("error", "peerId is required"));
        }

        Long peerId = ((Number) peerIdObj).longValue();

        Optional<ChatRoom> roomOpt = chatRoomRepository.findById(roomId);
        Optional<User> peerOpt = userRepository.findById(peerId);

        if (roomOpt.isEmpty() || peerOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "Room or Peer user not found"));
        }

        ChatRoom room = roomOpt.get();
        // Check if room has reached maximum members limit (4 members maximum)
        if (room.getMembers().size() >= 4) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("error", "Study room already has the maximum of 4 members"));
        }

        // Add member
        User peer = peerOpt.get();
        room.getMembers().add(peer);
        chatRoomRepository.save(room);

        return ResponseEntity.ok(Map.of("message", "User invited to room successfully"));
    }

    @PostMapping("/{roomId}/join-observer")
    public ResponseEntity<?> joinObserver(HttpServletRequest request, @PathVariable Long roomId) {
        Long userId = (Long) request.getAttribute("userId");
        String role = (String) request.getAttribute("role");

        if (userId == null || !"teacher".equalsIgnoreCase(role)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", "Only teachers can join as observers"));
        }

        Optional<ChatRoom> roomOpt = chatRoomRepository.findById(roomId);
        Optional<User> userOpt = userRepository.findById(userId);

        if (roomOpt.isEmpty() || userOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "Room or Teacher not found"));
        }

        ChatRoom room = roomOpt.get();
        User teacher = userOpt.get();

        // Add teacher as observer/member
        room.getMembers().add(teacher);
        chatRoomRepository.save(room);

        return ResponseEntity.ok(Map.of("message", "Joined room as observer successfully"));
    }
}
