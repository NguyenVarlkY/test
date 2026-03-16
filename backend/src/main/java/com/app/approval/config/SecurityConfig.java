package com.app.approval.config;

import com.app.approval.filter.JwtFilter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.List;

import static org.springframework.security.config.Customizer.withDefaults;


@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class SecurityConfig {

    private final JwtFilter jwtFilter;

    SecurityConfig(JwtFilter jwtFilter) {
        this.jwtFilter = jwtFilter;
    }

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http)
        throws Exception {
        http
            .cors(withDefaults())
            .csrf(csrf -> csrf.disable())
            .sessionManagement(session -> session
                .sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(auth -> auth
            .requestMatchers("/api/auth/**").permitAll()
            .requestMatchers("/ws").permitAll()
            .requestMatchers("/docs", "/docs/**", "/swagger-ui/**", "/v3/api-docs/**").permitAll()
            .requestMatchers(HttpMethod.GET, "/api/docs").permitAll()


            .requestMatchers("/api/admin/**").hasRole("SUPER_ADMIN")
            // Cho phép tất cả user đã đăng nhập lấy danh sách request type có workflow
            .requestMatchers(HttpMethod.GET, "/api/workflows/request-types").authenticated()
            .requestMatchers("/api/workflows/**").hasAnyRole("APPROVER", "ADMIN")
.requestMatchers("/files/**").permitAll()
            // ADMIN hoặc REQUESTER (creator) có thể gán approver cho request
            .requestMatchers(HttpMethod.PUT, "/api/requests/*/assign").hasAnyRole("ADMIN", "REQUESTER")

            .requestMatchers(HttpMethod.POST,
                "/api/requests/*/approve",
                "/api/requests/*/reject")
                .hasAnyRole("APPROVER", "ADMIN")

            // Cho phép bất kỳ user đã đăng nhập thêm/điều chỉnh bước duyệt
            .requestMatchers(HttpMethod.POST, "/api/requests/*/steps").authenticated()
            .requestMatchers(HttpMethod.POST, "/api/requests/*/steps/*/action").hasAnyRole("APPROVER", "ADMIN")
            .requestMatchers(HttpMethod.POST, "/api/departments", "/api/departments/**").hasRole("ADMIN")
            .requestMatchers(HttpMethod.PUT, "/api/departments/**").hasRole("ADMIN")
            .requestMatchers(HttpMethod.DELETE, "/api/departments/**").hasRole("ADMIN")
            .requestMatchers(HttpMethod.GET, "/api/approvals/pending").authenticated()
            .requestMatchers("/api/approvals/**").hasAnyRole("APPROVER", "ADMIN")
            .requestMatchers("/api/search/**").authenticated()
            // Allow anyone to send bug reports; controller will tag as "anonymous" if not logged in.
            .requestMatchers("/api/report/**").permitAll()

            .anyRequest().authenticated()
            )
            .addFilterBefore(jwtFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }
    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public AuthenticationManager authenticationManager(
            AuthenticationConfiguration config) throws Exception {
        return config.getAuthenticationManager();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        // Allow origins from env; if empty, do not restrict (review mode behind proxy)
        String origins = System.getenv().getOrDefault("CORS_ALLOWED_ORIGINS", "");
        if (origins.isBlank()) {
            configuration.addAllowedOriginPattern("*");
        } else {
            configuration.setAllowedOrigins(List.of(origins.split(",")));
        }
        configuration.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "OPTIONS"));
        configuration.setAllowedHeaders(List.of("Authorization", "Content-Type", "X-Requested-With", "Accept", "Origin"));
        configuration.setAllowCredentials(true);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }


}