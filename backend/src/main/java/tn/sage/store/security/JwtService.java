package tn.sage.store.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jws;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.stereotype.Service;
import tn.sage.store.config.JwtProperties;
import tn.sage.store.entities.User;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.Map;

@Service
public class JwtService {

    private final JwtProperties props;
    private final SecretKey key;

    public JwtService(JwtProperties props) {
        this.props = props;

        this.key = Keys.hmacShaKeyFor(props.getSecretKey().getBytes(StandardCharsets.UTF_8));
    }

    public String generateAccessToken(User u) {
        long now = System.currentTimeMillis();

        return Jwts.builder()
                .subject(u.getMatricule())
                .claims(Map.of(
                        "role", u.getRole().name(),
                        "fullName", u.getFullName(),
                        "mustChangePassword", u.isMustChangePassword(),
                        "typ", "access"
                ))
                .issuedAt(new Date(now))
                .expiration(new Date(now + props.getExpiration()))
                .signWith(key)
                .compact();
    }

    public String generateRefreshToken(User u) {
        long now = System.currentTimeMillis();

        return Jwts.builder()
                .subject(u.getMatricule())
                .claims(Map.of(
                        "typ", "refresh"
                ))
                .issuedAt(new Date(now))
                .expiration(new Date(now + props.getRefreshToken().getExpiration()))
                .signWith(key)
                .compact();
    }

    public Jws<Claims> parse(String token) {
        // JJWT 0.12.x
        return Jwts.parser()
                .verifyWith(key)
                .build()
                .parseSignedClaims(token);
    }

    public Claims claims(String token) {
        return parse(token).getPayload();
    }

    public String extractMatricule(String token) {
        return claims(token).getSubject();
    }

    public String extractRole(String token) {
        Object role = claims(token).get("role");
        return role == null ? null : String.valueOf(role);
    }

    public String extractFullName(String token) {
        Object n = claims(token).get("fullName");
        return n == null ? null : String.valueOf(n);
    }

    public String extractTyp(String token) {
        Object t = claims(token).get("typ");
        return t == null ? null : String.valueOf(t);
    }

    public boolean isExpired(String token) {
        Date exp = claims(token).getExpiration();
        return exp == null || exp.before(new Date());
    }

    public boolean isTokenValid(String token) {
        try {
            Claims c = claims(token);

            Date exp = c.getExpiration();
            if (exp == null || exp.before(new Date())) return false;

            String typ = extractTyp(token);
            if (typ != null && !"access".equalsIgnoreCase(typ)) return false; // ✅

            String sub = c.getSubject();
            return sub != null && !sub.isBlank();
        } catch (ExpiredJwtException e) {
            return false;
        } catch (JwtException | IllegalArgumentException e) {
            return false;
        }
    }
}
