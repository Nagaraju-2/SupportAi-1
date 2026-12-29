package com.tms.demo.notification;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.tms.demo.ticket.Ticket;
import com.tms.demo.ticket.TicketRepository;
import com.tms.demo.user.User;
import com.tms.demo.user.UserRepository;

import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;
    private final TicketRepository ticketRepository;

    // Create notification
    @Transactional
    public NotificationResponse createNotification(
            Long userId,
            Long ticketId,
            String title,
            String message,
            String type) {

        User user = userRepository.findById(userId)
                .orElseThrow(() ->
                        new EntityNotFoundException("User not found"));

        Ticket ticket = null;

        if (ticketId != null) {
            ticket = ticketRepository.findById(ticketId)
                    .orElseThrow(() ->
                            new EntityNotFoundException("Ticket not found"));
        }

        Notification notification = new Notification();

        notification.setUser(user);
        notification.setTicket(ticket);
        notification.setTitle(title);
        notification.setMessage(message);
        notification.setType(type);
        notification.setIsRead(false);

        Notification savedNotification =
                notificationRepository.save(notification);

        return convertToResponse(savedNotification);
    }

    // Get all notifications of a user
    @Transactional(readOnly = true)
    public List<NotificationResponse> getUserNotifications(Long userId) {

        return notificationRepository
                .findAllByUser_IdOrderByCreatedAtDesc(userId)
                .stream()
                .map(this::convertToResponse)
                .toList();
    }

    // Mark notification as read
    @Transactional
    public NotificationResponse markAsRead(
            Long notificationId,
            Long userId) {

        Notification notification = notificationRepository
                .findByIdAndUser_Id(notificationId, userId)
                .orElseThrow(() ->
                        new EntityNotFoundException("Notification not found"));

        notification.setIsRead(true);

        Notification updatedNotification =
                notificationRepository.save(notification);

        return convertToResponse(updatedNotification);
    }

    // Get unread notification count
    @Transactional(readOnly = true)
    public long getUnreadCount(Long userId) {

        return notificationRepository
                .countByUser_IdAndIsReadFalse(userId);
    }

    // Convert entity into response DTO
    private NotificationResponse convertToResponse(
            Notification notification) {

        Long ticketId = notification.getTicket() != null
                ? notification.getTicket().getId()
                : null;

        return new NotificationResponse(
                notification.getId(),
                ticketId,
                notification.getTitle(),
                notification.getMessage(),
                notification.getType(),
                notification.getIsRead(),
                notification.getCreatedAt()
        );
    }
}