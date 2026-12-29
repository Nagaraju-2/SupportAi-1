package com.tms.demo.category.dto;

import java.time.LocalDateTime;

public record CategoryResponse(
        Long id,
        String name,
        String description,
        boolean active,
        Long createdBy,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
}