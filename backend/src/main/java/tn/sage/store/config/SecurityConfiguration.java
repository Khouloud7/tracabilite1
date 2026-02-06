package tn.sage.store.config;

import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
import tn.sage.store.security.JwtAuthFilter;
import tn.sage.store.security.RestAuthHandlers;

import java.util.List;

@Configuration
@EnableWebSecurity
@RequiredArgsConstructor
@EnableMethodSecurity
public class SecurityConfiguration {

    private static final String[] WHITE_LIST_URL = {
            "/error",
            "/",
            "/api/v1/auth/**",
            "/v2/api-docs",
            "/v3/api-docs/**",
            "/swagger-resources/**",
            "/swagger-ui/**",
            "/webjars/**",
            "/swagger-ui.html",
            "/ws/**" // ✅ IMPORTANT pour SockJS

    };

    private final JwtAuthFilter jwtAuthFilter;
    private final RestAuthHandlers restAuthHandlers;

    @Bean
    public SecurityFilterChain securityFilterChain(org.springframework.security.config.annotation.web.builders.HttpSecurity http)
            throws Exception {

        http
                //.cors(Customizer.withDefaults())
                .cors(cors -> cors.configurationSource(corsConfigurationSource()))

                .csrf(AbstractHttpConfigurer::disable)
                .formLogin(AbstractHttpConfigurer::disable)
                .httpBasic(AbstractHttpConfigurer::disable)
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))

                .exceptionHandling(ex -> ex
                        .authenticationEntryPoint(restAuthHandlers) // 401 JSON
                        .accessDeniedHandler(restAuthHandlers)      // 403 JSON
                )

                .authorizeHttpRequests(req -> req
                                .requestMatchers(WHITE_LIST_URL).permitAll()
                                .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()

                                // Component Types: ADMIN + LOGISTICS + ENGINEERING
                                .requestMatchers("/api/component-types/**")
                                .hasAnyRole("ADMIN", "LOGISTICS", "ENGINEERING", "CUTTING")
                                // Receptions: ADMIN + LOGISTICS
                                .requestMatchers("/api/receptions/**")
                                .hasAnyRole("ADMIN", "LOGISTICS")
                                // Stock GET: ADMIN + LOGISTICS + ENGINEERING (+ CUTTING si tu veux lecture)
                                .requestMatchers(HttpMethod.GET, "/api/stock/**")
                                .hasAnyRole("ADMIN", "LOGISTICS", "ENGINEERING", "CUTTING")
                                // Consumption: ADMIN + CUTTING
                                .requestMatchers(HttpMethod.POST, "/api/stock/consume**")
                                .hasAnyRole("ADMIN", "CUTTING")
                                .requestMatchers(HttpMethod.GET, "/api/stock/lookup")
                                .hasAnyRole("ADMIN", "CUTTING")
                                // Admin only
                                .requestMatchers("/api/traceability/**")
                                .hasAnyRole("ADMIN", "LOGISTICS", "ENGINEERING", "CUTTING")
                                .requestMatchers("/api/users/**")
                                .hasRole("ADMIN")
                                .requestMatchers("/error").permitAll()
                                //  .requestMatchers("/api/corrections/report").authenticated()
                                //.requestMatchers("/api/corrections/**").hasRole("ADMIN")
                                // ✅ Consumption History
                                .requestMatchers(HttpMethod.GET, "/api/consumption-history/me/recent")
                                .hasAnyRole("ADMIN", "CUTTING")

// ✅ Consumption Issues (CUTTING + ADMIN)
                                .requestMatchers(HttpMethod.POST, "/api/consumption-issues")
                                .hasAnyRole("ADMIN", "CUTTING")
                                .requestMatchers(HttpMethod.GET, "/api/consumption-issues/me")
                                .hasAnyRole("ADMIN", "CUTTING")

// ✅ Admin Consumption Issues (ADMIN only)
                                .requestMatchers("/api/admin/consumption-issues/**")
                                .hasRole("ADMIN")

// ✅ Legacy v1 (si tu gardes ce controller)
                                .requestMatchers(HttpMethod.POST, "/api/v1/consumption-issues")
                                .hasAnyRole("ADMIN", "CUTTING")
                                .requestMatchers(HttpMethod.GET, "/api/v1/consumption-issues")
                                .hasRole("ADMIN")
                                .requestMatchers(HttpMethod.POST, "/api/v1/consumption-issues/*/resolve")
                                .hasRole("ADMIN")
                                .requestMatchers("/api/admin/projects/**")
                                .hasRole("ADMIN")

// Public list for dropdowns (ex: GET /api/projects/active or /api/projects)
                                .requestMatchers(HttpMethod.GET, "/api/projects/**")
                                .hasAnyRole("ADMIN", "LOGISTICS", "ENGINEERING", "CUTTING")
                                .anyRequest().authenticated()
                )

                .addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration config = new CorsConfiguration();

       // config.setAllowedOrigins(List.of("http://localhost:5173"));

        config.setAllowedOrigins(List.of(
               // "http://172.18.112.1:5173",
               // "http://192.168.2.102:5173",
                "http://192.168.1.117:5173"
              //  "http://localhost:5173"  // ✅ Ajoutez cette ligne
        ));
        config.setAllowedMethods(List.of("GET","POST","PUT","DELETE","PATCH","OPTIONS"));




        config.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"));

        config.setAllowedHeaders(List.of("*"));

        // ✅ si tu renvoies JWT dans Authorization
        //config.setExposedHeaders(List.of("Authorization", "X-Actor"));
        config.setExposedHeaders(List.of("Authorization", "X-Actor", "Content-Disposition"));

        config.setAllowCredentials(true);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return source;
    }
}

