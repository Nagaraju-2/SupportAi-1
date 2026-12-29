package com.tms.demo.sla.dto;

import java.time.LocalDateTime;

public record SlaPolicyResponse(
        Long id,
        String priority,
        Integer firstResponseMinutes,
        Integer resolutionMinutes,
        Integer warningBeforeMinutes,
        Boolean active,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
}