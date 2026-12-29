
package com.tms.demo.feedback.dto;

import java.time.LocalDateTime;

public record TicketFeedbackResponse(
        Long id,
        Long ticketId,
        Long customerId,
        Integer rating,
        String comment,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
}
