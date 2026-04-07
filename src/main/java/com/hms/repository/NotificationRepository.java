package com.hms.repository;

import com.hms.entity.Notification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface NotificationRepository extends JpaRepository<Notification, Long> {

    // Fetch unread notifications for a student on login
    List<Notification> findByUser_UserIdAndIsReadFalseOrderByCreatedAtDesc(Long userId);

    // Count unread for bell badge
    long countByUser_UserIdAndIsReadFalse(Long userId);

    // Check if a reminder was already sent to this student today (from any admin)
    @Query("SELECT COUNT(n) FROM Notification n WHERE n.user.userId = :studentUserId AND n.createdAt >= :startOfDay")
    long countRemindersForStudentSince(@Param("studentUserId") Long studentUserId,
                                       @Param("startOfDay") LocalDateTime startOfDay);
}
