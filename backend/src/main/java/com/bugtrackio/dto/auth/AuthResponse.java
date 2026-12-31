package com.bugtrackio.dto.auth;

import com.bugtrackio.model.Role;

//Response returned after a successful registration or login.
public record AuthResponse(
        String token,
        String tokenType,
        long expiresInMs,
        Long userId,
        String name,
        String email,
        Role role
) {
    public static AuthResponse bearer(
            String token,
            long expiresInMs,
            Long userId,
            String name,
            String email,
            Role role
    ) {
        return new AuthResponse(token, "Bearer", expiresInMs, userId, name, email, role);
    }
}