package com.tms.demo.notification;

import java.util.List;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/v1/notifications")
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationService notificationService;

    // Get logged-in user's notifications
    @GetMapping
    public List<NotificationResponse> getMyNotifications(
            @AuthenticationPrincipal Long userId) {

        return notificationService.getUserNotifications(userId);
    }

    // Mark notification as read
    @PutMapping("/{notificationId}/read")
    public NotificationResponse markAsRead(
            @PathVariable Long notificationId,
            @AuthenticationPrincipal Long userId) {

        return notificationService.markAsRead(notificationId, userId);
    }

    // Get unread notification count
    @GetMapping("/unread-count")
    public long getUnreadCount(
            @AuthenticationPrincipal Long userId) {

        return notificationService.getUnreadCount(userId);
    }
}