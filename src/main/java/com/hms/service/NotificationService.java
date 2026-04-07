package com.hms.service;

import com.hms.dto.NotificationDTO;
import java.util.List;

public interface NotificationService {
    void sendReminder(Long studentUserId, String title, String message, Long adminUserId);
    List<NotificationDTO> getUnreadNotifications(Long userId);
    long getUnreadCount(Long userId);
    void markAsRead(Long notificationId);
}
