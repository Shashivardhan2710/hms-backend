package com.hms.service.impl;

import com.hms.dto.NotificationDTO;
import com.hms.entity.Notification;
import com.hms.entity.User;
import com.hms.exception.ResourceNotFoundException;
import com.hms.repository.NotificationRepository;
import com.hms.repository.UserRepository;
import com.hms.service.NotificationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class NotificationServiceImpl implements NotificationService {

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;

    @Override
    @Transactional
    public void sendReminder(Long studentUserId, String title, String message, Long adminUserId) {
        log.info("Admin {} sending reminder to student user {}", adminUserId, studentUserId);

        // Enforce 1 reminder per student per day
        LocalDateTime startOfToday = LocalDate.now().atStartOfDay();
        long sentToday = notificationRepository.countRemindersForStudentSince(studentUserId, startOfToday);
        if (sentToday > 0) {
            throw new IllegalStateException("A reminder has already been sent to this student today. Please try again tomorrow.");
        }

        User student = userRepository.findById(studentUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Student user not found"));
        User admin = userRepository.findById(adminUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Admin user not found"));

        Notification notification = new Notification();
        notification.setUser(student);
        notification.setTitle(title);
        notification.setMessage(message);
        notification.setIsRead(false);
        notification.setCreatedBy(admin);

        notificationRepository.save(notification);
        log.info("Reminder sent to user {}", studentUserId);
    }

    @Override
    public List<NotificationDTO> getUnreadNotifications(Long userId) {
        return notificationRepository
                .findByUser_UserIdAndIsReadFalseOrderByCreatedAtDesc(userId)
                .stream().map(this::toDTO).collect(Collectors.toList());
    }

    @Override
    public long getUnreadCount(Long userId) {
        return notificationRepository.countByUser_UserIdAndIsReadFalse(userId);
    }

    @Override
    @Transactional
    public void markAsRead(Long notificationId) {
        Notification notification = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found"));
        notification.setIsRead(true);
        notificationRepository.save(notification);
    }

    private NotificationDTO toDTO(Notification n) {
        return new NotificationDTO(n.getNotificationId(), n.getTitle(),
                n.getMessage(), n.getIsRead(), n.getCreatedAt());
    }
}
