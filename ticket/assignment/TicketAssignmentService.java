
package com.tms.demo.ticket.assignment;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.tms.demo.audit.AuditLogService;
import com.tms.demo.notification.EmailNotificationService;
import com.tms.demo.notification.NotificationService;
import com.tms.demo.ticket.Ticket;
import com.tms.demo.ticket.TicketHistory;
import com.tms.demo.ticket.TicketHistoryRepository;
import com.tms.demo.ticket.TicketRepository;
import com.tms.demo.user.User;
import com.tms.demo.user.UserRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class TicketAssignmentService {

    private final TicketRepository ticketRepository;
    private final UserRepository userRepository;
    private final TicketHistoryRepository ticketHistoryRepository;
    private final NotificationService notificationService;
    private final EmailNotificationService emailNotificationService;
    private final AuditLogService auditLogService;

    @Transactional
    public TicketAssignmentResponse updateAssignment(
            Long ticketId,
            Long agentId,
            Long adminId) {

        User admin = userRepository.findByIdWithRoles(adminId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Admin account not found"));

        boolean isAdmin = admin.getRoles().stream()
                .anyMatch(role ->
                        "ROLE_ADMIN".equals(role.getName()));

        if (!isAdmin || !admin.isActive()) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only an active admin can assign tickets");
        }

        Ticket ticket = ticketRepository.findById(ticketId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Ticket not found"));

        User previousAgent = ticket.getAssignedAgent();
        User newAgent = null;

        if (agentId != null) {

            newAgent = userRepository.findByIdWithRoles(agentId)
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND,
                            "Agent not found"));

            boolean hasAgentRole = newAgent.getRoles().stream()
                    .anyMatch(role ->
                            "ROLE_AGENT".equals(role.getName()));

            if (!newAgent.isActive() || !hasAgentRole) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Selected user is not an active agent");
            }

            if (previousAgent != null
                    && previousAgent.getId().equals(newAgent.getId())) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Ticket is already assigned to this agent");
            }

        } else if (previousAgent == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Ticket is not currently assigned");
        }

        ticket.setAssignedAgent(newAgent);

        Ticket savedTicket = ticketRepository.saveAndFlush(ticket);

        String action;

        if (previousAgent == null) {
            action = "ASSIGNED";
        } else if (newAgent == null) {
            action = "UNASSIGNED";
        } else {
            action = "REASSIGNED";
        }

        // Save ticket history
        TicketHistory history = new TicketHistory();

        history.setTicket(savedTicket);
        history.setChangedBy(admin);
        history.setAction(action);

        history.setOldValue(
                previousAgent == null
                        ? null
                        : previousAgent.getName()
                                + " (#" + previousAgent.getId() + ")");

        history.setNewValue(
                newAgent == null
                        ? null
                        : newAgent.getName()
                                + " (#" + newAgent.getId() + ")");

        ticketHistoryRepository.save(history);

        // AUDIT LOG
        String auditAction;

        if (previousAgent == null) {
            auditAction = "TICKET_ASSIGNED";
        } else if (newAgent == null) {
            auditAction = "TICKET_UNASSIGNED";
        } else {
            auditAction = "TICKET_REASSIGNED";
        }

        String previousAgentDetails = previousAgent == null
                ? "None"
                : previousAgent.getName()
                        + " (#" + previousAgent.getId() + ")";

        String newAgentDetails = newAgent == null
                ? "None"
                : newAgent.getName()
                        + " (#" + newAgent.getId() + ")";

        auditLogService.log(
                adminId,
                auditAction,
                "TICKET",
                savedTicket.getId(),
                "Ticket " + savedTicket.getTicketNumber()
                        + " assignment changed from "
                        + previousAgentDetails
                        + " to " + newAgentDetails,
                null
        );

        // Notify previous agent
        if (previousAgent != null
                && (newAgent == null
                        || !previousAgent.getId().equals(newAgent.getId()))) {

            notificationService.createNotification(
                    previousAgent.getId(),
                    savedTicket.getId(),
                    "Ticket Assignment Updated",
                    "You are no longer assigned to ticket "
                            + savedTicket.getTicketNumber() + ".",
                    "TICKET_UNASSIGNED"
            );

            emailNotificationService.queueEmail(
                    previousAgent.getEmail(),
                    "Ticket Assignment Updated",
                    "Hello " + previousAgent.getName() + ",\n\n"
                            + "You are no longer assigned to ticket "
                            + savedTicket.getTicketNumber() + "."
            );
        }

        // Notify new agent
        if (newAgent != null) {

            notificationService.createNotification(
                    newAgent.getId(),
                    savedTicket.getId(),
                    "New Ticket Assigned",
                    "Ticket " + savedTicket.getTicketNumber()
                            + " has been assigned to you.",
                    "TICKET_ASSIGNED"
            );

            emailNotificationService.queueEmail(
                    newAgent.getEmail(),
                    "New Ticket Assigned",
                    "Hello " + newAgent.getName() + ",\n\n"
                            + "A new ticket has been assigned to you.\n\n"
                            + "Ticket Number: "
                            + savedTicket.getTicketNumber()
                            + "\nSubject: " + savedTicket.getSubject()
                            + "\n\nPlease visit your agent dashboard."
            );
        }

        // Notify customer
        String customerMessage = newAgent == null
                ? "Your ticket " + savedTicket.getTicketNumber()
                        + " is no longer assigned to an agent."
                : "Your ticket " + savedTicket.getTicketNumber()
                        + " has been assigned to " + newAgent.getName() + ".";

        notificationService.createNotification(
                savedTicket.getCustomer().getId(),
                savedTicket.getId(),
                "Ticket Assignment Updated",
                customerMessage,
                "TICKET_ASSIGNMENT_UPDATED"
        );

        // Email customer
        emailNotificationService.queueEmail(
                savedTicket.getCustomer().getEmail(),
                "Ticket Assignment Updated",
                "Hello " + savedTicket.getCustomer().getName() + ",\n\n"
                        + customerMessage
                        + "\n\nTicket Number: "
                        + savedTicket.getTicketNumber()
        );

        return new TicketAssignmentResponse(
                savedTicket.getId(),
                savedTicket.getTicketNumber(),
                newAgent == null ? null : newAgent.getId(),
                newAgent == null ? null : newAgent.getName(),
                action
        );
    }
}
