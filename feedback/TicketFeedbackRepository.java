
package com.tms.demo.feedback;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface TicketFeedbackRepository
        extends JpaRepository<TicketFeedback, Long> {

    Optional<TicketFeedback> findByTicketId(Long ticketId);

    List<TicketFeedback> findByCustomerId(Long customerId);

    boolean existsByTicketId(Long ticketId);

    List<TicketFeedback> findAllByOrderByCreatedAtDesc();
}
