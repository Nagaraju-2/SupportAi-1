
package com.tms.demo.feedback;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.tms.demo.audit.AuditLogService;
import com.tms.demo.feedback.dto.TicketFeedbackRequest;
import com.tms.demo.feedback.dto.TicketFeedbackResponse;
import com.tms.demo.ticket.Ticket;
import com.tms.demo.ticket.TicketRepository;

@Service
public class TicketFeedbackService {

    private final TicketFeedbackRepository feedbackRepository;
    private final TicketRepository ticketRepository;
    private final AuditLogService auditLogService;

    public TicketFeedbackService(
            TicketFeedbackRepository feedbackRepository,
            TicketRepository ticketRepository,
            AuditLogService auditLogService) {

        this.feedbackRepository = feedbackRepository;
        this.ticketRepository = ticketRepository;
        this.auditLogService = auditLogService;
    }

    // SUBMIT FEEDBACK
    @Transactional
    public TicketFeedbackResponse submitFeedback(
            Long ticketId,
            Long customerId,
            TicketFeedbackRequest request) {

        Ticket ticket = ticketRepository.findById(ticketId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Ticket not found"));

        if (!ticket.getCustomer().getId().equals(customerId)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You can only submit feedback for your own tickets");
        }

        if (!"RESOLVED".equalsIgnoreCase(ticket.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Feedback can only be submitted for resolved tickets");
        }

        if (feedbackRepository.existsByTicketId(ticketId)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Feedback has already been submitted for this ticket");
        }

        TicketFeedback feedback = new TicketFeedback();

        feedback.setTicketId(ticketId);
        feedback.setCustomerId(customerId);
        feedback.setRating(request.rating());
        feedback.setComment(request.comment());

        TicketFeedback savedFeedback =
                feedbackRepository.save(feedback);

        auditLogService.log(
                customerId,
                "FEEDBACK_SUBMITTED",
                "FEEDBACK",
                savedFeedback.getId(),
                "Customer submitted feedback for ticket ID "
                        + ticketId + " with rating " + request.rating(),
                null
        );

        return mapToResponse(savedFeedback);
    }

    // UPDATE FEEDBACK
    @Transactional
    public TicketFeedbackResponse updateFeedback(
            Long feedbackId,
            Long customerId,
            TicketFeedbackRequest request) {

        TicketFeedback feedback = feedbackRepository.findById(feedbackId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Feedback not found"));

        if (!feedback.getCustomerId().equals(customerId)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You can only update your own feedback");
        }

        feedback.setRating(request.rating());
        feedback.setComment(request.comment());

        TicketFeedback updatedFeedback =
                feedbackRepository.save(feedback);

        auditLogService.log(
                customerId,
                "FEEDBACK_UPDATED",
                "FEEDBACK",
                updatedFeedback.getId(),
                "Customer updated feedback for ticket ID "
                        + updatedFeedback.getTicketId(),
                null
        );

        return mapToResponse(updatedFeedback);
    }

    // GET CUSTOMER FEEDBACK
    @Transactional(readOnly = true)
    public List<TicketFeedbackResponse> getCustomerFeedback(
            Long customerId) {

        return feedbackRepository.findByCustomerId(customerId)
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    // GET ALL FEEDBACK
    @Transactional(readOnly = true)
    public List<TicketFeedbackResponse> getAllFeedback() {

        return feedbackRepository.findAllByOrderByCreatedAtDesc()
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    // DELETE FEEDBACK
    @Transactional
    public void deleteFeedback(
            Long feedbackId,
            Long adminId) {

        TicketFeedback feedback = feedbackRepository.findById(feedbackId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Feedback not found"));

        Long ticketId = feedback.getTicketId();

        feedbackRepository.delete(feedback);

        auditLogService.log(
                adminId,
                "FEEDBACK_DELETED",
                "FEEDBACK",
                feedbackId,
                "Admin deleted feedback for ticket ID " + ticketId,
                null
        );
    }

    // MAP ENTITY TO RESPONSE
    private TicketFeedbackResponse mapToResponse(
            TicketFeedback feedback) {

        return new TicketFeedbackResponse(
                feedback.getId(),
                feedback.getTicketId(),
                feedback.getCustomerId(),
                feedback.getRating(),
                feedback.getComment(),
                feedback.getCreatedAt(),
                feedback.getUpdatedAt()
        );
    }
}
