package tn.sage.store.services;

import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.sage.store.dtos.requests.LoginRequest;
import tn.sage.store.dtos.requests.RefreshRequest;
import tn.sage.store.dtos.responses.AuthResponse;
import tn.sage.store.entities.Token;
import tn.sage.store.entities.User;
import tn.sage.store.entities.enums.TokenType;
import tn.sage.store.exceptions.ApiException;
import tn.sage.store.repositories.TokenRepository;
import tn.sage.store.repositories.UserRepository;
import tn.sage.store.security.JwtService;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepo;
    private final TokenRepository tokenRepo;          // ✅ NEW
    private final PasswordEncoder encoder;
    private final JwtService jwt;
    private final PasswordEncoder passwordEncoder;

    /* ===================== TOKEN HELPERS ===================== */

    private void saveUserToken(User user, String jwtToken, TokenType type) {
        Token t = Token.builder()
                .user(user)
                .token(jwtToken)
                .tokenType(type)
                .expired(false)
                .revoked(false)
                .build();
        tokenRepo.save(t);
    }

    private void revokeAllUserTokens(User user) {
        var valid = tokenRepo.findAllValidTokensByUser(user.getId());
        if (valid.isEmpty()) return;

        valid.forEach(t -> {
            t.setExpired(true);
            t.setRevoked(true);
        });
        tokenRepo.saveAll(valid);
    }

    /* ===================== AUTH ===================== */

    public AuthResponse login(LoginRequest req) {
        User u = userRepo.findByMatricule(req.matricule().trim())
                .orElseThrow(() -> new ApiException("Invalid credentials"));

        if (!encoder.matches(req.password(), u.getPasswordHash())) {
            throw new ApiException("Invalid credentials");
        }

        // ✅ logout old sessions (optional but recommended)
        revokeAllUserTokens(u);

        String at = jwt.generateAccessToken(u);
        String rt = jwt.generateRefreshToken(u);

        // ✅ persist tokens in DB
        saveUserToken(u, at, TokenType.ACCESS);
        saveUserToken(u, rt, TokenType.REFRESH);

        return new AuthResponse(at, rt, u.getMatricule(), u.getFullName(), u.getRole().name(), u.isMustChangePassword());
    }

    public AuthResponse refresh(RefreshRequest req) {
        // 1) Validate signature/expiration + ensure typ=refresh
        var claims = jwt.parse(req.refreshToken()).getBody();
        if (!"refresh".equals(claims.get("typ", String.class))) {
            throw new ApiException("Invalid refresh token");
        }

        // 2) Check refresh token exists and not revoked in DB
        Token stored = tokenRepo.findByToken(req.refreshToken())
                .orElseThrow(() -> new ApiException("Refresh token not recognized"));

        if (stored.isExpired() || stored.isRevoked()) {
            throw new ApiException("Refresh token revoked or expired");
        }

        String matricule = claims.getSubject();
        User u = userRepo.findByMatricule(matricule)
                .orElseThrow(() -> new ApiException("User not found"));

        // ✅ Rotate refresh token: revoke the old one
        stored.setExpired(true);
        stored.setRevoked(true);
        tokenRepo.save(stored);

        String at = jwt.generateAccessToken(u);
        String rt = jwt.generateRefreshToken(u);

        saveUserToken(u, at, TokenType.ACCESS);
        saveUserToken(u, rt, TokenType.REFRESH);

        return new AuthResponse(at, rt, u.getMatricule(), u.getFullName(), u.getRole().name(), u.isMustChangePassword());
    }

    /* ===================== CHANGE PASSWORD ===================== */

    @Transactional
    public void changePassword(String matricule, String currentPassword, String newPassword) {

        if (newPassword == null || newPassword.trim().length() < 8) {
            throw new ApiException("New password must be at least 8 characters");
        }

        User u = userRepo.findByMatricule(matricule)
                .orElseThrow(() -> new ApiException("User not found"));

        if (!passwordEncoder.matches(currentPassword, u.getPasswordHash())) {
            throw new ApiException("Current password is incorrect");
        }

        u.setPasswordHash(passwordEncoder.encode(newPassword.trim()));

        if (u.isMustChangePassword()) {
            u.setMustChangePassword(false);
        }

        userRepo.save(u);

        // ✅ Optional hardening: revoke all tokens so user must login again
        revokeAllUserTokens(u);
    }

    @Transactional
    public void changePassword(String matricule, String currentPassword, String newPassword, String confirmPassword) {

        String np = newPassword == null ? "" : newPassword.trim();
        String cp = confirmPassword == null ? "" : confirmPassword.trim();

        if (np.length() < 8) {
            throw new ApiException("New password must be at least 8 characters");
        }

        if (!np.equals(cp)) {
            throw new ApiException("Confirm password does not match");
        }

        User u = userRepo.findByMatricule(matricule)
                .orElseThrow(() -> new ApiException("User not found"));

        if (!passwordEncoder.matches(currentPassword, u.getPasswordHash())) {
            throw new ApiException("Current password is incorrect");
        }

        u.setPasswordHash(passwordEncoder.encode(np));

        if (u.isMustChangePassword()) {
            u.setMustChangePassword(false);
        }

        userRepo.save(u);

        // ✅ Optional hardening: revoke all tokens so user must login again
        revokeAllUserTokens(u);
    }

    /* ===================== LOGOUT ===================== */

    @Transactional
    public void logout(String matricule) {
        User u = userRepo.findByMatricule(matricule)
                .orElseThrow(() -> new ApiException("User not found"));
        revokeAllUserTokens(u);
    }
}
