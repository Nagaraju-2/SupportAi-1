package com.tms.demo.sla.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;

public record SlaPolicyRequest(
        @NotBlank(message = "Priority is required")
        @Pattern(regexp = "LOW|MEDIUM|HIGH|URGENT",
                message = "Priority must be LOW, MEDIUM, HIGH or URGENT")
        String priority,

        @NotNull(message = "First response minutes are required")
        @Positive(message = "First response minutes must be greater than zero")
        Integer firstResponseMinutes,

        @NotNull(message = "Resolution minutes are required")
        @Positive(message = "Resolution minutes must be greater than zero")
        Integer resolutionMinutes,

        @NotNull(message = "Warning minutes are required")
        @Min(value = 0, message = "Warning minutes cannot be negative")
        Integer warningBeforeMinutes,

        Boolean active
) {}
