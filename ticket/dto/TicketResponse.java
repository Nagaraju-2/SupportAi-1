package com.tms.demo.ticket.dto;

import java.time.LocalDateTime;

public record TicketResponse(

        Long id,
        String ticketNumber,
        String subject,
        String description,
        String status,
        String priority,
        Long customerId,
        Long categoryId,
        Long assignedAgentId,
        LocalDateTime createdAt,
        LocalDateTime updatedAt,
        LocalDateTime resolvedAt,

        // SLA details
        LocalDateTime firstResponseDueAt,
        LocalDateTime resolutionDueAt,
        LocalDateTime firstRespondedAt,
        String slaStatus

) {
}