package com.tms.demo.ticket;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.tms.demo.audit.AuditLogService;
import com.tms.demo.category.TicketCategory;
import com.tms.demo.category.TicketCategoryRepository;
import com.tms.demo.notification.EmailNotificationService;
import com.tms.demo.notification.NotificationService;
import com.tms.demo.sla.SlaService;
import com.tms.demo.ticket.dto.TicketHistoryResponse;
import com.tms.demo.ticket.dto.TicketRequest;
import com.tms.demo.ticket.dto.TicketResponse;
import com.tms.demo.user.User;
import com.tms.demo.user.UserRepository;

import jakarta.persistence.EntityManager;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class TicketService {

    private final TicketRepository ticketRepository;
    private final UserRepository userRepository;
    private final TicketCategoryRepository categoryRepository;
    private final EntityManager entityManager;
    private final TicketHistoryRepository ticketHistoryRepository;
    private final NotificationService notificationService;
    private final EmailNotificationService emailNotificationService;
    private final SlaService slaService;
    private final AuditLogService auditLogService;

    private TicketResponse mapToResponse(Ticket ticket) {

        return new TicketResponse(
                ticket.getId(),
                ticket.getTicketNumber(),
                ticket.getSubject(),
                ticket.getDescription(),
                ticket.getStatus(),
                ticket.getPriority(),
                ticket.getCustomer().getId(),
                ticket.getCategory().getId(),
                ticket.getAssignedAgent() != null
                        ? ticket.getAssignedAgent().getId()
                        : null,
                ticket.getCreatedAt(),
                ticket.getUpdatedAt(),
                ticket.getResolvedAt(),
                ticket.getFirstResponseDueAt(),
                ticket.getResolutionDueAt(),
                ticket.getFirstRespondedAt(),
                ticket.getSlaStatus()
        );
    }

    // CREATE TICKET
    @Transactional
    public TicketResponse createTicket(
            TicketRequest request,
            Long customerId) {

        User customer = userRepository.findById(customerId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Customer not found"));

        TicketCategory category = categoryRepository
                .findById(request.categoryId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Category not found"));

        if (!category.isActive()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Category is inactive");
        }

        Ticket ticket = new Ticket();

        ticket.setTicketNumber(
                "TKT-" + UUID.randomUUID()
                        .toString().substring(0, 8).toUpperCase());

        ticket.setSubject(request.subject());
        ticket.setDescription(request.description());
        ticket.setStatus("OPEN");
        ticket.setPriority("MEDIUM");
        ticket.setCustomer(customer);
        ticket.setCategory(category);

        slaService.initializeTicketSla(ticket);

        Ticket savedTicket = ticketRepository.saveAndFlush(ticket);

        entityManager.refresh(savedTicket);

        // AUDIT LOG
        auditLogService.log(
                customerId,
                "TICKET_CREATED",
                "TICKET",
                savedTicket.getId(),
                "Customer created ticket "
                        + savedTicket.getTicketNumber(),
                null
        );

        // In-app notification to customer
        notificationService.createNotification(
                customerId,
                savedTicket.getId(),
                "Ticket Created",
                "Your ticket " + savedTicket.getTicketNumber()
                        + " has been created successfully.",
                "TICKET_CREATED"
        );

        // Email to customer
        emailNotificationService.queueEmail(
                customer.getEmail(),
                "Your Support Ticket Has Been Created",
                "Hello " + customer.getName() + ",\n\n"
                        + "Your ticket has been created successfully.\n\n"
                        + "Ticket Number: " + savedTicket.getTicketNumber()
                        + "\nSubject: " + savedTicket.getSubject()
                        + "\nStatus: OPEN\n\n"
                        + "Our support team will review your request.\n\n"
                        + "Support Team"
        );

        // Notify active admins
        List<User> admins = userRepository.findActiveAdmins();

        for (User admin : admins) {

            notificationService.createNotification(
                    admin.getId(),
                    savedTicket.getId(),
                    "New Ticket Created",
                    "A new ticket " + savedTicket.getTicketNumber()
                            + " has been created by "
                            + customer.getName() + ".",
                    "NEW_TICKET"
            );

            // Email to admin
            emailNotificationService.queueEmail(
                    admin.getEmail(),
                    "New Support Ticket Created",
                    "Hello " + admin.getName() + ",\n\n"
                            + "A new ticket has been created.\n\n"
                            + "Ticket Number: "
                            + savedTicket.getTicketNumber()
                            + "\nCustomer: " + customer.getName()
                            + "\nSubject: " + savedTicket.getSubject()
                            + "\n\nPlease review the ticket in the admin dashboard."
            );
        }

        return mapToResponse(savedTicket);
    }

    // GET CUSTOMER TICKETS
    @Transactional(readOnly = true)
    public List<TicketResponse> getMyTickets(Long customerId) {

        return ticketRepository.findByCustomerId(customerId)
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    // GET TICKET BY ID
    @Transactional(readOnly = true)
    public TicketResponse getTicketById(
            Long ticketId,
            Long userId) {

        Ticket ticket = ticketRepository.findById(ticketId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Ticket not found"));

        User user = userRepository.findByIdWithRoles(userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "User not found"));

        boolean isAdmin = user.getRoles().stream()
                .anyMatch(role ->
                        "ROLE_ADMIN".equals(role.getName()));

        boolean isCustomer =
                ticket.getCustomer().getId().equals(userId);

        boolean isAssignedAgent =
                ticket.getAssignedAgent() != null
                        && ticket.getAssignedAgent().getId().equals(userId);

        if (!isAdmin && !isCustomer && !isAssignedAgent) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You are not allowed to view this ticket");
        }

        return mapToResponse(ticket);
    }

    // GET TICKETS BASED ON USER ROLE
    @Transactional(readOnly = true)
    public List<TicketResponse> getTickets(Long userId) {

        User user = userRepository.findByIdWithRoles(userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "User not found"));

        boolean isAdmin = user.getRoles().stream()
                .anyMatch(role ->
                        "ROLE_ADMIN".equals(role.getName()));

        boolean isAgent = user.getRoles().stream()
                .anyMatch(role ->
                        "ROLE_AGENT".equals(role.getName()));

        if (isAdmin) {
            return ticketRepository.findAll()
                    .stream()
                    .map(this::mapToResponse)
                    .toList();
        }

        if (isAgent) {
            return ticketRepository.findByAssignedAgentId(userId)
                    .stream()
                    .map(this::mapToResponse)
                    .toList();
        }

        throw new ResponseStatusException(
                HttpStatus.FORBIDDEN,
                "You are not allowed to view all tickets");
    }

    // UPDATE TICKET STATUS
    @Transactional
    public TicketResponse updateTicketStatus(
            Long ticketId,
            Long userId,
            String newStatus) {

        Ticket ticket = ticketRepository.findById(ticketId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Ticket not found"));

        User user = userRepository.findByIdWithRoles(userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "User not found"));

        boolean isAdmin = user.getRoles().stream()
                .anyMatch(role ->
                        "ROLE_ADMIN".equals(role.getName()));

        boolean isAssignedAgent =
                ticket.getAssignedAgent() != null
                        && ticket.getAssignedAgent().getId().equals(userId);

        if (!isAdmin && !isAssignedAgent) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You are not allowed to update this ticket");
        }

        if (newStatus == null ||
                !List.of("OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED")
                        .contains(newStatus)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid ticket status");
        }

        String oldStatus = ticket.getStatus();

        if (oldStatus.equals(newStatus)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Ticket already has this status");
        }

        ticket.setStatus(newStatus);

        if ("RESOLVED".equals(newStatus)) {
            ticket.setResolvedAt(LocalDateTime.now());
        } else {
            ticket.setResolvedAt(null);
        }

        slaService.updateTicketSlaStatus(ticket);

        Ticket savedTicket = ticketRepository.save(ticket);

        // Save ticket history
        TicketHistory history = new TicketHistory();

        history.setTicket(savedTicket);
        history.setChangedBy(user);
        history.setAction("STATUS_CHANGED");
        history.setOldValue(oldStatus);
        history.setNewValue(newStatus);

        ticketHistoryRepository.save(history);

        // AUDIT LOG
        auditLogService.log(
                userId,
                "TICKET_STATUS_CHANGED",
                "TICKET",
                savedTicket.getId(),
                "Ticket status changed from " + oldStatus
                        + " to " + newStatus,
                null
        );

        // In-app notification
        notificationService.createNotification(
                savedTicket.getCustomer().getId(),
                savedTicket.getId(),
                "Ticket Status Updated",
                "Your ticket " + savedTicket.getTicketNumber()
                        + " status changed from " + oldStatus
                        + " to " + newStatus + ".",
                "STATUS_CHANGED"
        );

        // Email to customer
        emailNotificationService.queueEmail(
                savedTicket.getCustomer().getEmail(),
                "Ticket Status Updated",
                "Hello " + savedTicket.getCustomer().getName() + ",\n\n"
                        + "Your ticket status has been updated.\n\n"
                        + "Ticket Number: " + savedTicket.getTicketNumber()
                        + "\nPrevious Status: " + oldStatus
                        + "\nNew Status: " + newStatus
                        + "\n\nPlease visit the support portal for more details."
        );

        return mapToResponse(savedTicket);
    }

    // GET TICKET HISTORY
    @Transactional(readOnly = true)
    public List<TicketHistoryResponse> getTicketHistory(
            Long ticketId,
            Long userId) {

        getTicketById(ticketId, userId);

        return ticketHistoryRepository
                .findByTicketIdOrderByCreatedAtDesc(ticketId)
                .stream()
                .map(history -> new TicketHistoryResponse(
                        history.getId(),
                        history.getTicket().getId(),
                        history.getChangedBy().getId(),
                        history.getAction(),
                        history.getOldValue(),
                        history.getNewValue(),
                        history.getCreatedAt()
                ))
                .toList();
    }
}