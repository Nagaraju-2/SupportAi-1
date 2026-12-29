
package com.tms.demo.ticket;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.tms.demo.audit.AuditLogService;
import com.tms.demo.notification.EmailNotificationService;
import com.tms.demo.notification.NotificationService;
import com.tms.demo.sla.SlaService;
import com.tms.demo.ticket.dto.TicketMessageRequest;
import com.tms.demo.ticket.dto.TicketMessageResponse;
import com.tms.demo.user.User;
import com.tms.demo.user.UserRepository;

import jakarta.persistence.EntityManager;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class TicketMessageService {

    private final TicketMessageRepository messageRepository;
    private final TicketRepository ticketRepository;
    private final UserRepository userRepository;
    private final TicketService ticketService;
    private final EntityManager entityManager;
    private final NotificationService notificationService;
    private final EmailNotificationService emailNotificationService;
    private final SlaService slaService;
    private final AuditLogService auditLogService;

    // SEND MESSAGE
    @Transactional
    public TicketMessageResponse sendMessage(
            Long ticketId,
            Long userId,
            TicketMessageRequest request) {

        // Check whether user can access this ticket
        ticketService.getTicketById(ticketId, userId);

        Ticket ticket = ticketRepository.findById(ticketId)
                .orElseThrow(() ->
                        new RuntimeException("Ticket not found"));

        User sender = userRepository.findById(userId)
                .orElseThrow(() ->
                        new RuntimeException("User not found"));

        TicketMessage message = new TicketMessage();

        message.setTicket(ticket);
        message.setSender(sender);
        message.setMessage(request.getMessage().trim());

        TicketMessage savedMessage =
                messageRepository.save(message);

        messageRepository.flush();

        entityManager.refresh(savedMessage);

        // AUDIT LOG
        auditLogService.log(
                userId,
                "TICKET_MESSAGE_SENT",
                "TICKET_MESSAGE",
                savedMessage.getId(),
                "User sent a message on ticket "
                        + ticket.getTicketNumber()
                        + " (Ticket ID: " + ticket.getId() + ")",
                null
        );

        Long customerId = ticket.getCustomer().getId();

        if (userId.equals(customerId)) {

            // Customer replied: notify assigned agent
            if (ticket.getAssignedAgent() != null) {

                User agent = ticket.getAssignedAgent();

                notificationService.createNotification(
                        agent.getId(),
                        ticket.getId(),
                        "New Ticket Reply",
                        sender.getName() + " replied to ticket "
                                + ticket.getTicketNumber() + ".",
                        "MESSAGE_RECEIVED"
                );

                // Email assigned agent
                emailNotificationService.queueEmail(
                        agent.getEmail(),
                        "New Reply on Assigned Ticket",
                        "Hello " + agent.getName() + ",\n\n"
                                + "The customer has replied to your ticket.\n\n"
                                + "Ticket Number: " + ticket.getTicketNumber()
                                + "\nCustomer: " + sender.getName()
                                + "\nMessage: " + savedMessage.getMessage()
                                + "\n\nPlease respond through the support portal."
                );

            }

        } else {

            // Admin or agent replied: record first response
            if (ticket.getFirstRespondedAt() == null) {

                slaService.markFirstResponse(ticket);

                ticketRepository.save(ticket);
            }

            // Notify customer
            notificationService.createNotification(
                    customerId,
                    ticket.getId(),
                    "New Ticket Reply",
                    sender.getName() + " replied to your ticket "
                            + ticket.getTicketNumber() + ".",
                    "MESSAGE_RECEIVED"
            );

            // Email customer
            emailNotificationService.queueEmail(
                    ticket.getCustomer().getEmail(),
                    "New Reply on Your Support Ticket",
                    "Hello " + ticket.getCustomer().getName() + ",\n\n"
                            + sender.getName()
                            + " has replied to your ticket.\n\n"
                            + "Ticket Number: " + ticket.getTicketNumber()
                            + "\nMessage: " + savedMessage.getMessage()
                            + "\n\nPlease visit the support portal to continue the conversation."
            );
        }

        return mapToResponse(savedMessage);
    }

    // GET ALL MESSAGES
    @Transactional(readOnly = true)
    public List<TicketMessageResponse> getMessages(
            Long ticketId,
            Long userId) {

        ticketService.getTicketById(ticketId, userId);

        return messageRepository
                .findByTicketIdOrderByCreatedAtAsc(ticketId)
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    // CONVERT ENTITY TO RESPONSE DTO
    private TicketMessageResponse mapToResponse(
            TicketMessage message) {

        TicketMessageResponse response =
                new TicketMessageResponse();

        response.setId(message.getId());
        response.setTicketId(message.getTicket().getId());
        response.setSenderId(message.getSender().getId());
        response.setSenderName(message.getSender().getName());
        response.setMessage(message.getMessage());
        response.setCreatedAt(message.getCreatedAt());

        return response;
    }
}
