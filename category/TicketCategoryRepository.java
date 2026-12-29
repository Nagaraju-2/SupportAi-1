
package com.tms.demo.category;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface TicketCategoryRepository
        extends JpaRepository<TicketCategory, Long> {

    Optional<TicketCategory> findByNameIgnoreCase(String name);

    boolean existsByNameIgnoreCase(String name);

    List<TicketCategory> findByActiveTrue();
}
