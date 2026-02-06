package tn.sage.store.services;

import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.sage.store.dtos.requests.CreateUserRequest;
import tn.sage.store.dtos.responses.UserRowResponse;
import tn.sage.store.entities.User;
import tn.sage.store.exceptions.ApiException;
import tn.sage.store.repositories.UserRepository;
import tn.sage.store.security.UserDetailsImpl;

import java.time.Instant;
import java.util.List;

@Service
@RequiredArgsConstructor
public class UsersService {

    private final UserRepository userRepo;
    private final PasswordEncoder encoder;

    public List<UserRowResponse> listUsers() {
        return userRepo.findAll().stream()
                .map(this::toRow)
                .toList();
    }

    private UserRowResponse toRow(User u) {
        return new UserRowResponse(
                u.getId(),
                u.getMatricule(),
                u.getFullName(),
                u.getRole() != null ? u.getRole().name() : null,
                true
        );
    }

        public User getOrThrowByMatricule(String matricule) {
            if (matricule == null || matricule.trim().isEmpty()) {
                throw new ApiException("Matricule is required");
            }
            return userRepo.findByMatricule(matricule.trim())
                    .orElseThrow(() -> new ApiException("User not found"));
        }

        public String getCurrentMatriculeOrThrow() {
            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            if (auth == null || !auth.isAuthenticated()) {
                throw new ApiException("Unauthenticated");
            }
            // dans ton projet: auth.getName() = matricule
            return auth.getName();
        }

        public User getCurrentUserOrThrow() {
            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            if (auth == null || !auth.isAuthenticated()) {
                throw new ApiException("Unauthenticated");
            }

            Object principal = auth.getPrincipal();

            if (principal instanceof UserDetailsImpl udi) {
                return udi.getUser();
            }

            String matricule = auth.getName();
            return getOrThrowByMatricule(matricule);
        }

        public Long getCurrentUserIdOrThrow() {
            return getCurrentUserOrThrow().getId();
        }

    @Transactional
    public UserRowResponse createUser(CreateUserRequest req) {

        String matricule = req.matricule().trim();
        String fullName = req.fullName().trim();
        String department = req.department().trim();

        if (userRepo.existsByMatricule(matricule)) {
            throw new ApiException("Matricule already exists");
        }

        User u = User.builder()
                .matricule(matricule)
                .fullName(fullName)
                .department(department)
                .role(req.role())
                .passwordHash(encoder.encode(matricule)) // ✅ mdp = matricule
                .mustChangePassword(true)
                .createdAt(Instant.now())
                .build();

        userRepo.save(u);

        return toRow(u);
    }

}
