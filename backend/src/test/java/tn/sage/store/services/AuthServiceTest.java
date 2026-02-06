package tn.sage.store.services;


import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.*;
import org.springframework.security.crypto.password.PasswordEncoder;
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

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;

class AuthServiceTest {

   /* @Mock
    private UserRepository userRepo;

    @Mock
    private TokenRepository tokenRepo;

    @Mock
    private JwtService jwtService;

    @Mock
    private PasswordEncoder encoder;

    @Mock
    private PasswordEncoder passwordEncoder;

    @InjectMocks
    private AuthService authService;

    @BeforeEach
    void setUp() {
        MockitoAnnotations.openMocks(this);
    }

    /* ===================== LOGIN ===================== */
/*
    @Test
    void login_shouldReturnTokens_whenCredentialsAreValid() {
        // GIVEN
        LoginRequest req = new LoginRequest("EMP001", "password");

        User user = new User();
        user.setId(1L);
        user.setMatricule("EMP001");
        user.setPasswordHash("hashed");
        user.setFullName("Test User");
        user.setMustChangePassword(false);
        user.setRole(User.Role.ADMIN);

        when(userRepo.findByMatricule("EMP001")).thenReturn(Optional.of(user));
        when(encoder.matches("password", "hashed")).thenReturn(true);
        when(jwtService.generateAccessToken(user)).thenReturn("access-token");
        when(jwtService.generateRefreshToken(user)).thenReturn("refresh-token");

        when(tokenRepo.findAllValidTokensByUser(1L)).thenReturn(List.of());

        // WHEN
        AuthResponse res = authService.login(req);

        // THEN
        assertThat(res.accessToken()).isEqualTo("access-token");
        assertThat(res.refreshToken()).isEqualTo("refresh-token");
        assertThat(res.matricule()).isEqualTo("EMP001");

        verify(tokenRepo, times(2)).save(any(Token.class));
    }*/
/*
    @Test
    void login_shouldThrowException_whenPasswordIsInvalid() {
        LoginRequest req = new LoginRequest("EMP001", "bad");

        User user = new User();
        user.setPasswordHash("hashed");

        when(userRepo.findByMatricule("EMP001")).thenReturn(Optional.of(user));
        when(encoder.matches("bad", "hashed")).thenReturn(false);

        assertThatThrownBy(() -> authService.login(req))
                .isInstanceOf(ApiException.class)
                .hasMessage("Invalid credentials");
    }*/

    /* ===================== REFRESH ===================== */
/*
    @Test
    void refresh_shouldGenerateNewTokens_whenRefreshTokenIsValid() {
        RefreshRequest req = new RefreshRequest("refresh-token");

        User user = new User();
        user.setId(2L);
        user.setMatricule("EMP002");
        user.setPasswordHash("hash");
        user.setRole(User.Role.USER);

        Token stored = Token.builder()
                .token("refresh-token")
                .expired(false)
                .revoked(false)
                .user(user)
                .build();

        var claims = mock(io.jsonwebtoken.Claims.class);

        when(jwtService.parse("refresh-token")).thenReturn(
                io.jsonwebtoken.Jwts.claims().setSubject("EMP002")
        );
        when(jwtService.parse("refresh-token").getBody().get("typ", String.class))
                .thenReturn("refresh");

        when(tokenRepo.findByToken("refresh-token")).thenReturn(Optional.of(stored));
        when(userRepo.findByMatricule("EMP002")).thenReturn(Optional.of(user));
        when(jwtService.generateAccessToken(user)).thenReturn("new-access");
        when(jwtService.generateRefreshToken(user)).thenReturn("new-refresh");

        // WHEN
        AuthResponse res = authService.refresh(req);

        // THEN
        assertThat(res.accessToken()).isEqualTo("new-access");
        assertThat(res.refreshToken()).isEqualTo("new-refresh");

        verify(tokenRepo).save(stored);          // old revoked
        verify(tokenRepo, times(3)).save(any()); // old + 2 new
    }*/

    /* ===================== CHANGE PASSWORD ===================== */
/*
    @Test
    void changePassword_shouldUpdatePassword_andRevokeTokens() {
        User user = new User();
        user.setId(3L);
        user.setMatricule("EMP003");
        user.setPasswordHash("oldHash");
        user.setMustChangePassword(true);

        when(userRepo.findByMatricule("EMP003")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("old", "oldHash")).thenReturn(true);
        when(passwordEncoder.encode("newPassword")).thenReturn("newHash");
        when(tokenRepo.findAllValidTokensByUser(3L)).thenReturn(List.of());

        // WHEN
        authService.changePassword("EMP003", "old", "newPassword");

        // THEN
        assertThat(user.getPasswordHash()).isEqualTo("newHash");
        assertThat(user.isMustChangePassword()).isFalse();

        verify(userRepo).save(user);
    }*/
/*
    @Test
    void changePassword_shouldThrowException_whenPasswordTooShort() {
        assertThatThrownBy(() ->
                authService.changePassword("EMP", "old", "123"))
                .isInstanceOf(ApiException.class)
                .hasMessage("New password must be at least 8 characters");
    }*/

    /* ===================== LOGOUT ===================== */
/*
    @Test
    void logout_shouldRevokeAllTokens() {
        User user = new User();
        user.setId(4L);
        user.setMatricule("EMP004");

        when(userRepo.findByMatricule("EMP004")).thenReturn(Optional.of(user));
        when(tokenRepo.findAllValidTokensByUser(4L)).thenReturn(List.of());

        // WHEN
        authService.logout("EMP004");

        // THEN
        verify(tokenRepo).findAllValidTokensByUser(4L);
    }*/
}