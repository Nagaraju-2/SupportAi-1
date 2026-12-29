package com.tms.demo.notification;

import java.time.LocalDateTime;

public record NotificationResponse(
        Long id,
        Long ticketId,
        String title,
        String message,
        String type,
        Boolean isRead,
        LocalDateTime createdAt
) {
}