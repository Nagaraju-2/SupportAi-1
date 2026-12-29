package com.tms.demo.notification;

public record EmailNotificationEvent(
        String to,
        String subject,
        String body
) {
}