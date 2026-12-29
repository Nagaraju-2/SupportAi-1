
package com.tms.demo.ticket.dto;

import java.time.LocalDateTime;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class TicketMessageResponse {

    private Long id;
    private Long ticketId;
    private Long senderId;
    private String senderName;
    private String message;
    private LocalDateTime createdAt;
}
