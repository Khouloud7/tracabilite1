package tn.sage.store.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.sage.store.entities.User;

import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByMatricule(String matricule);
    boolean existsByMatricule(String matricule);
}
