package com.tms.demo.ticket.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record TicketStatusRequest(
        @NotBlank(message = "Status is required")
        @Pattern(regexp = "OPEN|IN_PROGRESS|RESOLVED|CLOSED",
                message = "Status must be OPEN, IN_PROGRESS, RESOLVED or CLOSED")
        String status
) {}
