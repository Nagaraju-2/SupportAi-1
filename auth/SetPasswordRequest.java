package com.tms.demo.auth;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record SetPasswordRequest(

        // Required only when the user already has a password
        String currentPassword,

        @NotBlank(message = "New password is required")
        @Size(min = 8, max = 72,
                message = "Password must contain between 8 and 72 characters")
        String newPassword

) {
}