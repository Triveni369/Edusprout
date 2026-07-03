package com.edusprout.server.repository;

import com.edusprout.server.model.Message;
import com.edusprout.server.model.ChatRoom;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface MessageRepository extends JpaRepository<Message, Long> {
    List<Message> findByRoomOrderBySentAtAsc(ChatRoom room);
}
