package tn.sage.store.repositories;

import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import tn.sage.store.entities.Token;

import java.util.List;
import java.util.Optional;

public interface TokenRepository extends JpaRepository<Token, Long> {

    @Query("""
        select t from Token t
        where t.user.id = :userId
          and t.expired = false
          and t.revoked = false
    """)
    List<Token> findAllValidTokensByUser(@Param("userId") Long userId);

    Optional<Token> findByToken(String token);
}
