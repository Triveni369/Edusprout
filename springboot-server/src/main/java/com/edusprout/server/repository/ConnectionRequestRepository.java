package com.edusprout.server.repository;

import com.edusprout.server.model.ConnectionRequest;
import com.edusprout.server.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface ConnectionRequestRepository extends JpaRepository<ConnectionRequest, Long> {
    
    @Query("SELECT c FROM ConnectionRequest c WHERE (c.sender = :user1 AND c.receiver = :user2) OR (c.sender = :user2 AND c.receiver = :user1)")
    Optional<ConnectionRequest> findBetweenUsers(@Param("user1") User user1, @Param("user2") User user2);

    List<ConnectionRequest> findByReceiverAndStatus(User receiver, String status);

    @Query("SELECT c FROM ConnectionRequest c WHERE (c.sender = :user OR c.receiver = :user) AND c.status = 'accepted'")
    List<ConnectionRequest> findAcceptedConnections(@Param("user") User user);

    @Query("SELECT c FROM ConnectionRequest c WHERE c.sender = :user OR c.receiver = :user")
    List<ConnectionRequest> findAllConnectionsForUser(@Param("user") User user);
}
