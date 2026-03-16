// controller/RequestController.java
package com.app.approval.controller;

import com.app.approval.dto.request.AssignApproverDTO;
import com.app.approval.dto.request.CreateRequestDTO;
import com.app.approval.dto.request.RejectRequestDTO;
import com.app.approval.dto.response.ApiResponse;
import com.app.approval.dto.response.AuditLogResponse;
import com.app.approval.dto.response.RequestResponse;
import com.app.approval.dto.response.RequestStatsResponse;
import com.app.approval.dto.response.RequestStatsByRangeResponse;
import com.app.approval.exception.ForbiddenException;
import com.app.approval.service.AuditLogService;
import com.app.approval.service.RequestService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;



@RestController
@RequestMapping("/api/requests")
public class RequestController {

    private final RequestService requestService;

    private final AuditLogService auditLogService;

    public RequestController(RequestService requestService, AuditLogService auditLogService) {
        this.requestService = requestService;
        this.auditLogService = auditLogService;
    }


    @PostMapping
    public ResponseEntity<ApiResponse<RequestResponse>> create(
            @RequestBody @Valid CreateRequestDTO dto,
            @AuthenticationPrincipal UserDetails userDetails) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(ApiResponse.success(
                requestService.create(dto,
                    userDetails.getUsername())));
    }

    @GetMapping
    public ApiResponse<Page<RequestResponse>> getAll(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ApiResponse.success(
            requestService.findAll(page, size));
    }

    /** ?q=keyword&mine=true&status=PENDING&requestType=LEAVE&createdFrom=2025-01-01&createdTo=2025-01-31&approvedFrom=...&approvedTo=...&page=0&size=10&sort=createdAt,desc */
    @GetMapping("/search")
    public ApiResponse<Page<RequestResponse>> search(
            @RequestParam(required = false) String q,
            @RequestParam(required = false, defaultValue = "false") boolean mine,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String requestType,
            @RequestParam(required = false) String createdFrom,
            @RequestParam(required = false) String createdTo,
            @RequestParam(required = false) String approvedFrom,
            @RequestParam(required = false) String approvedTo,
            Pageable pageable,
            @AuthenticationPrincipal UserDetails userDetails) {
        String createdBy = (mine && userDetails != null) ? userDetails.getUsername() : null;
        String currentUser = userDetails != null ? userDetails.getUsername() : null;
        return ApiResponse.success(
            requestService.search(q, createdBy, status, requestType, createdFrom, createdTo, approvedFrom, approvedTo, pageable, currentUser));
    }

    @GetMapping("/stats")
    public ApiResponse<RequestStatsResponse> getStats() {
        return ApiResponse.success(requestService.getStats());
    }

    @GetMapping("/stats/range")
    public ApiResponse<RequestStatsByRangeResponse> getStatsByRange() {
        return ApiResponse.success(requestService.getStatsByRange());
    }

    /** PENDING requests with deadline in next N days (default 3) */
    @GetMapping("/near-deadline")
    public ApiResponse<java.util.List<RequestResponse>> getNearDeadline(
            @RequestParam(defaultValue = "3") int days,
            @RequestParam(defaultValue = "true") boolean mine,
            @AuthenticationPrincipal UserDetails userDetails) {
        if (userDetails == null) {
            throw new ForbiddenException("Authentication required to view near-deadline requests");
        }
        String createdBy = mine ? userDetails.getUsername() : null;
        return ApiResponse.success(
            requestService.findNearDeadline(Math.min(days, 30), createdBy, userDetails.getUsername()));
    }

    @GetMapping("/my")
    public ApiResponse<Page<RequestResponse>> getMyRequests(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @AuthenticationPrincipal UserDetails userDetails) {
        return ApiResponse.success(
            requestService.findMyRequests(
                userDetails.getUsername(), page, size));
    }

    @GetMapping("/my/pending-count")
    public ApiResponse<Long> getMyPendingCount(@AuthenticationPrincipal UserDetails userDetails) {
        return ApiResponse.success(requestService.countMyPending(userDetails.getUsername()));
    }

    @GetMapping("/{id}")
    public ApiResponse<RequestResponse> getById(
            @PathVariable UUID id,
            @AuthenticationPrincipal UserDetails userDetails) {
        return ApiResponse.success(
            requestService.findById(id, userDetails != null ? userDetails.getUsername() : null));
    }

    @GetMapping("/{id}/audit-logs")
    public ApiResponse<java.util.List<AuditLogResponse>> getAuditLogs(
            @PathVariable UUID id,
            @RequestParam(defaultValue = "50") int limit,
            @AuthenticationPrincipal UserDetails userDetails) {
        requestService.findById(id, userDetails != null ? userDetails.getUsername() : null);
        return ApiResponse.success(
            auditLogService.getAuditLogsForRequest(id.toString(), Math.min(limit, 100)));
    }

    /**
     * Audit log với pagination: page/size.
     * GET /api/requests/{id}/audit-logs/page?page=0&size=20
     */
    @GetMapping("/{id}/audit-logs/page")
    public ApiResponse<org.springframework.data.domain.Page<AuditLogResponse>> getAuditLogsPage(
            @PathVariable UUID id,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @AuthenticationPrincipal UserDetails userDetails) {
        requestService.findById(id, userDetails != null ? userDetails.getUsername() : null);
        return ApiResponse.success(
            auditLogService.getAuditLogsForRequestPage(id.toString(), page, size));
    }

    @PutMapping("/{id}")
    public ApiResponse<RequestResponse> update(
            @PathVariable UUID id,
            @RequestBody @Valid CreateRequestDTO dto,
            @AuthenticationPrincipal UserDetails userDetails) {
        return ApiResponse.success(
            requestService.update(id, dto,
                userDetails.getUsername()));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(
            @PathVariable UUID id,
            @AuthenticationPrincipal UserDetails userDetails) {
        requestService.delete(id, userDetails.getUsername());
    }

    @PutMapping("/{id}/assign")
    public ApiResponse<RequestResponse> assign(
            @PathVariable UUID id,
            @RequestBody @Valid AssignApproverDTO dto,
            @AuthenticationPrincipal UserDetails userDetails) {
        return ApiResponse.success(
            requestService.assignApprover(id, dto, userDetails != null ? userDetails.getUsername() : null));
    }
    /**
     * Submit request: DRAFT -> PENDING.
     * Chi creator moi duoc submit request cua minh.
     */
    @PostMapping("/{id}/submit")
    public ApiResponse<RequestResponse> submit(
            @PathVariable UUID id,
            @AuthenticationPrincipal UserDetails userDetails) {
        return ApiResponse.success(
            requestService.submit(id, userDetails.getUsername()));
    }

    @PostMapping("/{id}/approve")
    public ApiResponse<RequestResponse> approve(
            @PathVariable UUID id,
            @AuthenticationPrincipal UserDetails userDetails) {
        return ApiResponse.success(
            requestService.approveRequest(id, userDetails.getUsername()));
    }
@PostMapping("/{id}/reject")
public ResponseEntity<ApiResponse<RequestResponse>> reject(
        @PathVariable UUID id,
        @RequestBody @Valid RejectRequestDTO dto,
        @AuthenticationPrincipal UserDetails userDetails) {
    
    RequestResponse response = requestService
        .rejectRequest(id, dto, userDetails.getUsername());
    return ResponseEntity.ok(ApiResponse.success(response));
}

}