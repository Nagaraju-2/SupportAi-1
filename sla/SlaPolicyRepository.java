package com.tms.demo.sla;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface SlaPolicyRepository
        extends JpaRepository<SlaPolicy, Long> {

    Optional<SlaPolicy> findByPriorityAndActiveTrue(String priority);

    Optional<SlaPolicy> findByPriority(String priority);

    List<SlaPolicy> findByActiveTrue();
}
