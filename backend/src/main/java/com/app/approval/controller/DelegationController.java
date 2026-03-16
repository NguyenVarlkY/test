package com.app.approval.controller;

import com.app.approval.dto.request.CreateDelegationDTO;
import com.app.approval.dto.request.UpdateDelegationDTO;
import com.app.approval.dto.response.ApiResponse;
import com.app.approval.dto.response.AuditLogResponse;
import com.app.approval.dto.response.DelegationResponse;
import com.app.approval.service.AuditLogService;
import com.app.approval.service.DelegationService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/delegations")
public class DelegationController {

    private final DelegationService delegationService;
    private final AuditLogService auditLogService;

    public DelegationController(DelegationService delegationService, AuditLogService auditLogService) {
        this.delegationService = delegationService;
        this.auditLogService = auditLogService;
    }

    @GetMapping
    public ApiResponse<List<DelegationResponse>> list(
        @AuthenticationPrincipal UserDetails userDetails,
        @RequestParam(defaultValue = "delegator") String role
    ) {
        String email = userDetails != null ? userDetails.getUsername() : null;
        List<DelegationResponse> list = "delegate".equalsIgnoreCase(role)
            ? delegationService.listByDelegate(email)
            : delegationService.listByDelegator(email);
        return ApiResponse.success(list);
    }

    @GetMapping("/{id}")
    public ApiResponse<DelegationResponse> getById(
        @PathVariable UUID id,
        @AuthenticationPrincipal UserDetails userDetails
    ) {
        DelegationResponse d = delegationService.getById(id, userDetails.getUsername());
        return ApiResponse.success(d);
    }

    @PostMapping
    public ResponseEntity<ApiResponse<DelegationResponse>> create(
        @AuthenticationPrincipal UserDetails userDetails,
        @RequestBody @Valid CreateDelegationDTO dto
    ) {
        DelegationResponse d = delegationService.create(userDetails.getUsername(), dto);
        return ResponseEntity.ok(ApiResponse.success(d));
    }

    @PutMapping("/{id}")
    public ApiResponse<DelegationResponse> update(
        @PathVariable UUID id,
        @AuthenticationPrincipal UserDetails userDetails,
        @RequestBody @Valid UpdateDelegationDTO dto
    ) {
        DelegationResponse d = delegationService.update(id, dto, userDetails.getUsername());
        return ApiResponse.success(d);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> delete(
        @PathVariable UUID id,
        @AuthenticationPrincipal UserDetails userDetails
    ) {
        delegationService.delete(id, userDetails.getUsername());
        return ResponseEntity.ok(ApiResponse.success(null));
    }

    /** Audit log ủy quyền của chính user hiện tại (create/update/delete do mình thực hiện). */
    @GetMapping("/audit-logs")
    public ApiResponse<Page<AuditLogResponse>> getMyDelegationAuditLogs(Pageable pageable) {
        return ApiResponse.success(auditLogService.getDelegationAuditLogsForCurrentUser(pageable));
    }
}

