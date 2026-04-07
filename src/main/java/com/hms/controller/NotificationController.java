package com.hms.controller;

import com.hms.dto.ApiResponse;
import com.hms.dto.NotificationDTO;
import com.hms.service.NotificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationService notificationService;

    // GET /api/notifications/{userId} — student fetches unread on login
    @GetMapping("/{userId}")
    public ResponseEntity<ApiResponse<List<NotificationDTO>>> getUnread(@PathVariable Long userId) {
        return ResponseEntity.ok(ApiResponse.success("Notifications fetched",
                notificationService.getUnreadNotifications(userId)));
    }

    // GET /api/notifications/count/{userId} — bell badge count
    @GetMapping("/count/{userId}")
    public ResponseEntity<ApiResponse<Map<String, Long>>> getUnreadCount(@PathVariable Long userId) {
        return ResponseEntity.ok(ApiResponse.success("Unread count fetched",
                Map.of("count", notificationService.getUnreadCount(userId))));
    }

    // PUT /api/notifications/read/{id} — mark as read
    @PutMapping("/read/{id}")
    public ResponseEntity<ApiResponse<Void>> markAsRead(@PathVariable Long id) {
        notificationService.markAsRead(id);
        return ResponseEntity.ok(ApiResponse.success("Notification marked as read", null));
    }

    // POST /api/notifications/send — admin sends reminder
    @PostMapping("/send")
    public ResponseEntity<ApiResponse<Void>> sendReminder(@RequestBody Map<String, Object> body) {
        Long studentUserId = Long.valueOf(body.get("studentUserId").toString());
        Long adminUserId = Long.valueOf(body.get("adminUserId").toString());
        String title = body.get("title").toString();
        String message = body.get("message").toString();
        notificationService.sendReminder(studentUserId, title, message, adminUserId);
        return ResponseEntity.ok(ApiResponse.success("Reminder sent successfully", null));
    }
}
