// controller/AuthController.java
package com.app.approval.controller;

import com.app.approval.dto.request.ForgotPasswordRequest;
import com.app.approval.dto.request.LoginRequest;
import com.app.approval.dto.request.RegisterRequest;
import com.app.approval.dto.request.ResetPasswordRequest;
import com.app.approval.dto.response.ApiResponse;
import com.app.approval.dto.response.AuthResponse;
import com.app.approval.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    public ResponseEntity<ApiResponse<AuthResponse>> register(
            @RequestBody @Valid RegisterRequest dto) {
        return ResponseEntity
            .status(HttpStatus.CREATED)
            .body(ApiResponse.success(authService.register(dto)));
    }

    @GetMapping("/has-admin")
    public ResponseEntity<ApiResponse<Boolean>> hasAdmin() {
        return ResponseEntity.ok(ApiResponse.success(authService.hasAdmin()));
    }

    @PostMapping("/login")
    public ResponseEntity<ApiResponse<AuthResponse>> login(
            @RequestBody @Valid LoginRequest dto) {
        return ResponseEntity.ok(
            ApiResponse.success(authService.login(dto)));
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<ApiResponse<Void>> forgotPassword(
            @RequestBody @Valid ForgotPasswordRequest dto) {
        authService.forgotPassword(dto);
        return ResponseEntity.ok(ApiResponse.success(null));
    }

    @PostMapping("/reset-password")
    public ResponseEntity<ApiResponse<Void>> resetPassword(
            @RequestBody @Valid ResetPasswordRequest dto) {
        authService.resetPassword(dto);
        return ResponseEntity.ok(ApiResponse.success(null));
    }
}