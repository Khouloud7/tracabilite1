package tn.sage.store.bootstrap;

import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.io.ClassPathResource;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import tn.sage.store.entities.User;
import tn.sage.store.entities.enums.Role;
import tn.sage.store.repositories.UserRepository;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.regex.Pattern;

@Component
@RequiredArgsConstructor
public class UserSeeder implements CommandLineRunner {

    private final UserRepository userRepo;
    private final PasswordEncoder encoder;

    private static final Pattern CSV_SPLIT = Pattern.compile(",(?=(?:[^\"]*\"[^\"]*\")*[^\"]*$)");

    @Override
    public void run(String... args) throws Exception {
        // seed depuis resources/seed/users_seed.csv
        var res = new ClassPathResource("seed/users_seed.csv");
        if (!res.exists()) return;

        try (BufferedReader br = new BufferedReader(
                new InputStreamReader(res.getInputStream(), StandardCharsets.UTF_8))) {

            String header = br.readLine(); // skip header
            if (header == null) return;

            String line;
            while ((line = br.readLine()) != null) {
                if (line.isBlank()) continue;

                String[] parts = CSV_SPLIT.split(line, -1);
                // matricule,fullName,department,role
                String matricule = unquote(parts[0]).trim();
                String fullName = unquote(parts[1]).trim();
                String department = unquote(parts[2]).trim();
                String roleStr = unquote(parts[3]).trim();

                // force admin matricule 1560
                if ("1560".equals(matricule)) {
                    roleStr = "ADMIN";
                    department = "ADMIN";
                }

                if (userRepo.existsByMatricule(matricule)) continue;

                User u = User.builder()
                        .matricule(matricule)
                        .fullName(fullName)
                        .department(department)
                        .role(Role.valueOf(roleStr))
                        .passwordHash(encoder.encode(matricule)) // mdp = matricule
                        .mustChangePassword(true)
                        .createdAt(Instant.now())
                        .build();

                userRepo.save(u);
            }
        }
    }

    private String unquote(String s) {
        if (s == null) return "";
        s = s.trim();
        if (s.startsWith("\"") && s.endsWith("\"") && s.length() >= 2) {
            s = s.substring(1, s.length() - 1);
        }
        return s.replace("\"\"", "\"");
    }
}
