
package com.tms.demo.feedback;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.tms.demo.feedback.dto.TicketFeedbackRequest;
import com.tms.demo.feedback.dto.TicketFeedbackResponse;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/v1/feedback")
public class TicketFeedbackController {

    private final TicketFeedbackService feedbackService;

    public TicketFeedbackController(
            TicketFeedbackService feedbackService) {
        this.feedbackService = feedbackService;
    }

    @PostMapping("/tickets/{ticketId}")
    @PreAuthorize("hasRole('CUSTOMER')")
    @ResponseStatus(HttpStatus.CREATED)
    public TicketFeedbackResponse submitFeedback(
            @PathVariable Long ticketId,
            @Valid @RequestBody TicketFeedbackRequest request,
            Authentication authentication) {

        Long customerId = getAuthenticatedUserId(authentication);

        return feedbackService.submitFeedback(
                ticketId, customerId, request);
    }

    @PutMapping("/{feedbackId}")
    @PreAuthorize("hasRole('CUSTOMER')")
    public TicketFeedbackResponse updateFeedback(
            @PathVariable Long feedbackId,
            @Valid @RequestBody TicketFeedbackRequest request,
            Authentication authentication) {

        Long customerId = getAuthenticatedUserId(authentication);

        return feedbackService.updateFeedback(
                feedbackId, customerId, request);
    }

    @GetMapping("/my")
    @PreAuthorize("hasRole('CUSTOMER')")
    public List<TicketFeedbackResponse> getMyFeedback(
            Authentication authentication) {

        Long customerId = getAuthenticatedUserId(authentication);

        return feedbackService.getCustomerFeedback(customerId);
    }

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/admin/all")
    public List<TicketFeedbackResponse> getAllFeedback() {
        return feedbackService.getAllFeedback();
    }

    @PreAuthorize("hasRole('ADMIN')")
    @DeleteMapping("/admin/{feedbackId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteFeedback(
            @PathVariable Long feedbackId,
            Authentication authentication) {

        Long adminId = getAuthenticatedUserId(authentication);

        feedbackService.deleteFeedback(feedbackId, adminId);
    }

    private Long getAuthenticatedUserId(
            Authentication authentication) {

        return ((Number) authentication.getPrincipal()).longValue();
    }
}
