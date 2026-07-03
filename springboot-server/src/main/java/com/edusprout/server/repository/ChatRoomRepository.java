package com.edusprout.server.repository;

import com.edusprout.server.model.ChatRoom;
import com.edusprout.server.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;

public interface ChatRoomRepository extends JpaRepository<ChatRoom, Long> {
    
    @Query("SELECT r FROM ChatRoom r JOIN r.members m WHERE m = :user")
    List<ChatRoom> findByMember(@Param("user") User user);
}
