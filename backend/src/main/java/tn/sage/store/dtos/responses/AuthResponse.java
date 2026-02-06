package tn.sage.store.dtos.responses;

public record AuthResponse(
        String accessToken,
        String refreshToken,
        String matricule,
        String fullName,
        String role,
        boolean mustChangePassword
) {}
