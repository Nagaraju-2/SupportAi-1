package com.tms.demo.auth;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.tms.demo.audit.AuditLogService;
import com.tms.demo.user.User;
import com.tms.demo.user.UserRepository;

import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class PasswordService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuditLogService auditLogService;

    // ==========================================
    // EMAIL + PASSWORD LOGIN
    // ==========================================

    @Transactional(readOnly = true)
    public User authenticate(String email, String rawPassword) {

        User user = userRepository.findByEmail(email.trim())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Invalid email or password"
                ));

        if (!user.isActive()) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "This account is deactivated"
            );
        }

        if (user.getPassword() == null
                || !passwordEncoder.matches(
                        rawPassword,
                        user.getPassword())) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Invalid email or password"
            );
        }

        // Load roles before leaving the transaction
        user.getRoles().size();

        return user;
    }

    // ==========================================
    // SET OR CHANGE PASSWORD
    // ==========================================

    @Transactional
    public void setPassword(
            Long userId,
            SetPasswordRequest request,
            HttpServletRequest httpRequest) {

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "User not found"
                ));

        if (!user.isActive()) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "This account is deactivated"
            );
        }

        String existingPassword = user.getPassword();

        // If a password already exists, verify it before changing.
        if (existingPassword != null) {

            if (request.currentPassword() == null
                    || request.currentPassword().isBlank()
                    || !passwordEncoder.matches(
                            request.currentPassword(),
                            existingPassword)) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Current password is incorrect"
                );
            }

            // Prevent setting the same password again.
            if (passwordEncoder.matches(
                    request.newPassword(),
                    existingPassword)) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "New password must be different from current password"
                );
            }
        }

        user.setPassword(
                passwordEncoder.encode(request.newPassword())
        );

        userRepository.save(user);

        String action = existingPassword == null
                ? "PASSWORD_SET"
                : "PASSWORD_CHANGED";

        String description = existingPassword == null
                ? "User configured an email and password login"
                : "User changed their account password";

        auditLogService.log(
                userId,
                action,
                "AUTHENTICATION",
                userId,
                description,
                httpRequest
        );
    }
}