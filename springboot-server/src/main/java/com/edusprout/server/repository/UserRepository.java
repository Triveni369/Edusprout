package com.edusprout.server.repository;

import com.edusprout.server.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmail(String email);
    Optional<User> findByResetToken(String resetToken);
    List<User> findByRole(String role);

    @Query("SELECT u FROM User u WHERE u.role = 'student' AND u.id <> :userId")
    List<User> findOtherStudents(@Param("userId") Long userId);
}
