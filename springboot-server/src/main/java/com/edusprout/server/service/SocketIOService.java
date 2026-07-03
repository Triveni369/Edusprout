package com.edusprout.server.service;

import com.corundumstudio.socketio.Configuration;
import com.corundumstudio.socketio.SocketIOClient;
import com.corundumstudio.socketio.SocketIOServer;
import com.edusprout.server.model.ChatRoom;
import com.edusprout.server.model.Message;
import com.edusprout.server.model.User;
import com.edusprout.server.repository.ChatRoomRepository;
import com.edusprout.server.repository.MessageRepository;
import com.edusprout.server.repository.UserRepository;
import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class SocketIOService {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ChatRoomRepository chatRoomRepository;

    @Autowired
    private MessageRepository messageRepository;

    @Autowired
    private DoubtSolverService doubtSolverService;

    private SocketIOServer server;

    // Active voice users cache: roomId -> list of VoiceUser objects
    private final Map<String, List<VoiceUser>> activeVoiceUsers = new ConcurrentHashMap<>();

    public static class VoiceUser {
        public String userId;
        public String name;
        public boolean isMuted;
        public String socketId;

        public VoiceUser(String userId, String name, boolean isMuted, String socketId) {
            this.userId = userId;
            this.name = name;
            this.isMuted = isMuted;
            this.socketId = socketId;
        }
    }

    public static class SendMessagePayload {
        public String roomId;
        public String senderId;
        public String text;
        public String attachmentUrl;
    }

    public static class JoinVoicePayload {
        public String roomId;
        public VoiceUserDetail user;
    }

    public static class VoiceUserDetail {
        public String id;
        public String name;
    }

    public static class LeaveVoicePayload {
        public String roomId;
        public String userId;
    }

    public static class ToggleMutePayload {
        public String roomId;
        public String userId;
        public boolean isMuted;
    }

    public static class AiRequestSpeechPayload {
        public String roomId;
        public String questionText;
    }

    @PostConstruct
    public void startServer() {
        Configuration config = new Configuration();
        // Bind to all interfaces to allow external access (useful for testing on different hosts)
        config.setHostname("0.0.0.0");
        config.setPort(5000);
        
        // Allow connections from client domains
        config.setOrigin(null); // Setting to null disables origin checking in netty-socketio, similar to '*' in Node.js

        server = new SocketIOServer(config);

        // Connection
        server.addConnectListener(client -> {
            System.out.println("Socket.io client connected: " + client.getSessionId());
        });

        // Disconnection
        server.addDisconnectListener(client -> {
            System.out.println("Socket.io client disconnected: " + client.getSessionId());
            handleClientDisconnect(client);
        });

        // Event: join_room
        server.addEventListener("join_room", String.class, (client, roomId, ackSender) -> {
            client.joinRoom(roomId);
            System.out.println("Client " + client.getSessionId() + " joined room " + roomId);
        });

        // Event: send_message
        server.addEventListener("send_message", SendMessagePayload.class, (client, data, ackSender) -> {
            if (data.roomId == null || data.senderId == null) return;
            if (data.text == null && data.attachmentUrl == null) return;

            try {
                Long roomId = Long.parseLong(data.roomId);
                Long senderId = Long.parseLong(data.senderId);

                Optional<ChatRoom> roomOpt = chatRoomRepository.findById(roomId);
                Optional<User> senderOpt = userRepository.findById(senderId);

                if (roomOpt.isPresent() && senderOpt.isPresent()) {
                    ChatRoom room = roomOpt.get();
                    User sender = senderOpt.get();

                    Message message = new Message(room, sender, data.text != null ? data.text : "", data.attachmentUrl);
                    message = messageRepository.save(message);

                    // Broadcast message to room
                    Map<String, Object> broadcastData = new HashMap<>();
                    broadcastData.put("id", message.getId());
                    broadcastData.put("room_id", room.getId().toString());
                    broadcastData.put("sender_id", sender.getId().toString());
                    broadcastData.put("peer_name", sender.getName()); 
                    broadcastData.put("message_text", message.getMessageText());
                    broadcastData.put("attachment_url", message.getAttachmentUrl());
                    broadcastData.put("sent_at", message.getSentAt().toString());

                    server.getRoomOperations(data.roomId).sendEvent("receive_message", broadcastData);
                }
            } catch (Exception e) {
                System.err.println("Error saving/sending chat message: " + e.getMessage());
            }
        });

        // Event: get_voice_users
        server.addEventListener("get_voice_users", String.class, (client, roomId, ackSender) -> {
            List<VoiceUser> users = activeVoiceUsers.getOrDefault(roomId, new ArrayList<>());
            client.sendEvent("voice_users_updated", Map.of("roomId", roomId, "users", users));
        });

        // Event: join_voice
        server.addEventListener("join_voice", JoinVoicePayload.class, (client, data, ackSender) -> {
            if (data.roomId == null || data.user == null) return;

            List<VoiceUser> users = activeVoiceUsers.computeIfAbsent(data.roomId, k -> new ArrayList<>());
            // Avoid duplicates
            users.removeIf(u -> u.userId.equals(data.user.id));
            users.add(new VoiceUser(data.user.id, data.user.name, false, client.getSessionId().toString()));

            server.getRoomOperations(data.roomId).sendEvent("voice_users_updated", Map.of("roomId", data.roomId, "users", users));
        });

        // Event: leave_voice
        server.addEventListener("leave_voice", LeaveVoicePayload.class, (client, data, ackSender) -> {
            if (data.roomId == null || data.userId == null) return;

            List<VoiceUser> users = activeVoiceUsers.get(data.roomId);
            if (users != null) {
                users.removeIf(u -> u.userId.equals(data.userId));
                server.getRoomOperations(data.roomId).sendEvent("voice_users_updated", Map.of("roomId", data.roomId, "users", users));
            }
        });

        // Event: toggle_mute
        server.addEventListener("toggle_mute", ToggleMutePayload.class, (client, data, ackSender) -> {
            if (data.roomId == null || data.userId == null) return;

            List<VoiceUser> users = activeVoiceUsers.get(data.roomId);
            if (users != null) {
                for (VoiceUser u : users) {
                    if (u.userId.equals(data.userId)) {
                        u.isMuted = data.isMuted;
                        break;
                    }
                }
                server.getRoomOperations(data.roomId).sendEvent("voice_users_updated", Map.of("roomId", data.roomId, "users", users));
            }
        });

        // Event: join_voice_ai
        server.addEventListener("join_voice_ai", Map.class, (client, data, ackSender) -> {
            String roomId = (String) data.get("roomId");
            if (roomId == null) return;

            List<VoiceUser> users = activeVoiceUsers.computeIfAbsent(roomId, k -> new ArrayList<>());
            users.removeIf(u -> u.userId.equals("ai_tutor"));
            users.add(new VoiceUser("ai_tutor", "AI Voice Tutor", false, "ai_system"));

            server.getRoomOperations(roomId).sendEvent("voice_users_updated", Map.of("roomId", roomId, "users", users));
        });

        // Event: leave_voice_ai
        server.addEventListener("leave_voice_ai", Map.class, (client, data, ackSender) -> {
            String roomId = (String) data.get("roomId");
            if (roomId == null) return;

            List<VoiceUser> users = activeVoiceUsers.get(roomId);
            if (users != null) {
                users.removeIf(u -> u.userId.equals("ai_tutor"));
                server.getRoomOperations(roomId).sendEvent("voice_users_updated", Map.of("roomId", roomId, "users", users));
                server.getRoomOperations(roomId).sendEvent("ai_speak_transcript", Map.of("roomId", roomId, "text", ""));
            }
        });

        // Event: ai_request_speech
        server.addEventListener("ai_request_speech", AiRequestSpeechPayload.class, (client, data, ackSender) -> {
            if (data.roomId == null || data.questionText == null) return;

            try {
                DoubtSolverService.DoubtResult result = doubtSolverService.getDoubtAnswer(data.questionText, null, null);
                // Construct speech transcript
                StringBuilder sb = new StringBuilder();
                sb.append("Regarding your doubt \"").append(result.title).append("\". ");
                for (String exp : result.explanation) {
                    sb.append(exp).append(" ");
                }
                if (!result.importantQuestions.isEmpty()) {
                    sb.append("Let's look at a practice question: ").append(result.importantQuestions.get(0).question)
                      .append(". The answer is: ").append(result.importantQuestions.get(0).answer);
                }

                String text = sb.toString();
                server.getRoomOperations(data.roomId).sendEvent("ai_speak_transcript", Map.of("roomId", data.roomId, "text", text));
            } catch (Exception e) {
                System.err.println("Error in AI speech handler: " + e.getMessage());
            }
        });

        server.start();
        System.out.println("Netty-Socket.io Server running on port 5000.");
    }

    public void broadcastMessageToRoom(String roomId, Message message) {
        if (server != null) {
            Map<String, Object> broadcastData = new HashMap<>();
            broadcastData.put("id", message.getId());
            broadcastData.put("room_id", roomId);
            broadcastData.put("sender_id", message.getSender().getId().toString());
            broadcastData.put("peer_name", message.getSender().getName());
            broadcastData.put("message_text", message.getMessageText());
            broadcastData.put("attachment_url", message.getAttachmentUrl());
            broadcastData.put("sent_at", message.getSentAt().toString());

            server.getRoomOperations(roomId).sendEvent("receive_message", broadcastData);
        }
    }

    private void handleClientDisconnect(SocketIOClient client) {
        String clientSessionId = client.getSessionId().toString();
        
        for (Map.Entry<String, List<VoiceUser>> entry : activeVoiceUsers.entrySet()) {
            String roomId = entry.getKey();
            List<VoiceUser> users = entry.getValue();
            
            boolean removed = users.removeIf(u -> clientSessionId.equals(u.socketId));
            if (removed) {
                server.getRoomOperations(roomId).sendEvent("voice_users_updated", Map.of("roomId", roomId, "users", users));
            }
        }
    }

    @PreDestroy
    public void stopServer() {
        if (server != null) {
            server.stop();
            System.out.println("Netty-Socket.io Server stopped.");
        }
    }
}
