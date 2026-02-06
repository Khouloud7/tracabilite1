package tn.sage.store.controllers;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import tn.sage.store.dtos.requests.ChangePasswordRequest;
import tn.sage.store.dtos.requests.LoginRequest;
import tn.sage.store.dtos.requests.RefreshRequest;
import tn.sage.store.dtos.responses.AuthResponse;
import tn.sage.store.dtos.responses.MessageResponse;
import tn.sage.store.security.UserDetailsImpl;
import tn.sage.store.services.AuthService;

@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest req) {
        return authService.login(req);
    }

    @PostMapping("/refresh")
    public AuthResponse refresh(@Valid @RequestBody RefreshRequest req) {
        return authService.refresh(req);
    }

    @PostMapping("/change-password")
    public ResponseEntity<MessageResponse> changePassword(
            @Valid @RequestBody ChangePasswordRequest req,
            Authentication auth
    ) {
        String matricule = auth.getName();

        authService.changePassword(
                matricule,
                req.currentPassword(),
                req.newPassword(),
                req.confirmPassword()
        );

        return ResponseEntity.ok(new MessageResponse("Password changed successfully"));
    }

    @GetMapping("/me")
    public AuthResponse me(@AuthenticationPrincipal UserDetailsImpl principal) {
        var u = principal.getUser();
        return new AuthResponse(
                null,
                null,
                u.getMatricule(),
                u.getFullName(),
                u.getRole().name(),
                u.isMustChangePassword()
        );
    }

    @PostMapping("/logout")
    public ResponseEntity<MessageResponse> logout(Authentication auth) {
        authService.logout(auth.getName());
        return ResponseEntity.ok(new MessageResponse("Logged out"));
    }
}
