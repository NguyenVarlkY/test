package com.app.approval.util;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.SignatureAlgorithm;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.security.Key;
import java.util.Date;

@Component
public class JwtUtil {

    @Value("${jwt.secret}")
    private String secret;

    @Value("${jwt.expiration}")
    private long expiration;

    // Tạo token từ email (và optional role, superAdmin cho frontend middleware)
    public String generateToken(String email) {
        return generateToken(email, null, null);
    }

    public String generateToken(String email, String role, Boolean superAdmin) {
        var builder = Jwts.builder()
            .setSubject(email)
            .setIssuedAt(new Date())
            .setExpiration(new Date(System.currentTimeMillis() + expiration));
        if (role != null && !role.isBlank()) {
            builder.claim("role", role);
        }
        if (superAdmin != null) {
            builder.claim("superAdmin", superAdmin);
        }
        return builder.signWith(getSignKey(), SignatureAlgorithm.HS256).compact();
    }

    // Lấy email từ token
    public String extractEmail(String token) {
        return getClaims(token).getSubject();
    }

    // Kiểm tra token hợp lệ không
    public boolean isValid(String token) {
        try {
            getClaims(token);
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    // Parse token → lấy Claims
    private Claims getClaims(String token) {
        return Jwts.parserBuilder()
            .setSigningKey(getSignKey())
            .build()
            .parseClaimsJws(token)
            .getBody();
    }

    // Tạo key từ secret
    private Key getSignKey() {
        byte[] keyBytes = secret.getBytes();
        return Keys.hmacShaKeyFor(keyBytes);
    }

    public long getExpiration() {
        return expiration;
    }
    public void setExpiration(long expiration) {
        this.expiration = expiration;
    }
public boolean isExpired (String token){
    try{
        Date expirationDate = getClaims(token).getExpiration();
        return expirationDate.before(new Date());}
    catch (ExpiredJwtException e) {
        return true;
    }
    
}
    
}