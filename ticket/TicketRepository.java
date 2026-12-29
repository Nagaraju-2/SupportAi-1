package com.tms.demo.ticket;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface TicketRepository extends JpaRepository<Ticket, Long> {

    List<Ticket> findByCustomerId(Long customerId);

    List<Ticket> findByAssignedAgentId(Long agentId);

    List<Ticket> findByStatus(String status);

    Optional<Ticket> findByTicketNumber(String ticketNumber);

    List<Ticket> findByCustomerIdAndStatus(Long customerId, String status);

    List<Ticket> findByAssignedAgentIdAndStatus(Long agentId, String status);

    List<Ticket> findByStatusIn(List<String> statuses);
}