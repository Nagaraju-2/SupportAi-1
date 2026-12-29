
package com.tms.demo.ticket.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class TicketMessageRequest {

    @NotBlank(message = "Message cannot be empty")
    private String message;
}
