
package com.tms.demo.security;

import java.util.ArrayList;
import java.util.Date;
import java.util.List;

import javax.crypto.SecretKey;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;

@Service
public class JwtService {

    private final SecretKey secretKey;
    private final long expirationTime;

    public JwtService(
            @Value("${app.jwt.secret}") String secret,
            @Value("${app.jwt.access-token-expiration-ms}") long expirationTime) {

        this.secretKey = Keys.hmacShaKeyFor(
                Decoders.BASE64.decode(secret));

        this.expirationTime = expirationTime;
    }

    // Generate access token
    public String generateAccessToken(Long userId, List<String> roles) {

        Date issuedAt = new Date();

        Date expiration = new Date(
                issuedAt.getTime() + expirationTime);

        return Jwts.builder()
                .subject(userId.toString())
                .claim("roles", roles)
                .issuedAt(issuedAt)
                .expiration(expiration)
                .signWith(secretKey)
                .compact();
    }

    // Extract and verify JWT claims
    public Claims extractClaims(String token) {

        return Jwts.parser()
                .verifyWith(secretKey)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    // Validate access token with debugging
    public boolean isTokenValid(String token) {

        try {

            Claims claims = extractClaims(token);

            if (claims.getExpiration() == null) {
                System.out.println("JWT ERROR: Expiration claim is missing");
                return false;
            }

            boolean valid = claims.getExpiration().after(new Date());

            if (!valid) {
                System.out.println("JWT ERROR: Token has expired");
            }

            return valid;

        } catch (JwtException | IllegalArgumentException ex) {

            System.out.println("JWT VALIDATION ERROR: "
                    + ex.getClass().getSimpleName());

            System.out.println("JWT ERROR DETAILS: "
                    + ex.getMessage());

            return false;
        }
    }

    // Extract user ID
    public Long extractUserId(String token) {

        return Long.parseLong(
                extractClaims(token).getSubject());
    }

    // Extract user roles
    public List<String> extractRoles(String token) {

        List<?> roles = extractClaims(token).get("roles", List.class);

        List<String> result = new ArrayList<>();

        if (roles != null) {

            for (Object role : roles) {

                if (role instanceof String) {
                    result.add((String) role);
                }
            }
        }

        return result;
    }
}
