package tn.sage.store.entities;

import jakarta.persistence.*;
import lombok.*;
import tn.sage.store.entities.enums.TokenType;

@Entity
@Table(
        name = "tokens",
        indexes = {
                @Index(name = "ix_token_token", columnList = "token", unique = true),
                @Index(name = "ix_token_user", columnList = "user_id")
        }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Token {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // JWT can be long
    @Column(nullable = false, unique = true, length = 1000)
    private String token;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private TokenType tokenType;

    @Column(nullable = false)
    private boolean revoked;

    @Column(nullable = false)
    private boolean expired;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;
}
