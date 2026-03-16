package com.app.approval.controller;

import com.app.approval.dto.request.WorkflowTemplateUpsertDTO;
import com.app.approval.dto.response.ApiResponse;
import com.app.approval.dto.response.WorkflowTemplateResponse;
import com.app.approval.service.WorkflowService;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.*;

import com.app.approval.entity.enums.WorkflowStatus;

import java.util.UUID;

@RestController
@RequestMapping("/api/admin/workflows")
@PreAuthorize("hasRole('ADMIN')")
public class WorkflowAdminController {
    private final WorkflowService workflowService;

    public WorkflowAdminController(WorkflowService workflowService) {
        this.workflowService = workflowService;
    }

    @GetMapping
    public ApiResponse<?> list(
        @RequestParam(required = false) String q,
        @RequestParam(required = false) WorkflowStatus status,
        @RequestParam(required = false) String department,
        @RequestParam(required = false) String requestType,
        @RequestParam(required = false) Integer page,
        @RequestParam(required = false) Integer size
    ) {
        boolean useSearch = (q != null && !q.isBlank()) || status != null
            || (department != null && !department.isBlank()) || requestType != null
            || (page != null && page >= 0) || (size != null && size > 0);
        if (useSearch && page != null && size != null && size > 0) {
            Pageable pageable = PageRequest.of(Math.max(0, page), size, Sort.by(Sort.Direction.DESC, "updatedAt"));
            return ApiResponse.success(workflowService.search(pageable, q, status, department, requestType));
        }
        return ApiResponse.success(workflowService.listAll());
    }

    @GetMapping("/{id}")
    public ApiResponse<WorkflowTemplateResponse> get(@PathVariable UUID id) {
        return ApiResponse.success(workflowService.get(id));
    }

    @PostMapping
    public ApiResponse<WorkflowTemplateResponse> create(
        @RequestBody @Valid WorkflowTemplateUpsertDTO dto,
        @AuthenticationPrincipal UserDetails userDetails
    ) {
        return ApiResponse.success(workflowService.create(dto, userDetails.getUsername()));
    }

    @PutMapping("/{id}")
    public ApiResponse<WorkflowTemplateResponse> update(
        @PathVariable UUID id,
        @RequestBody @Valid WorkflowTemplateUpsertDTO dto,
        @AuthenticationPrincipal UserDetails userDetails
    ) {
        return ApiResponse.success(workflowService.update(id, dto, userDetails.getUsername()));
    }

    @PostMapping("/{id}/submit")
    public ApiResponse<WorkflowTemplateResponse> submit(
        @PathVariable UUID id,
        @AuthenticationPrincipal UserDetails userDetails
    ) {
        return ApiResponse.success(workflowService.submitForApproval(id, userDetails.getUsername()));
    }

    @PostMapping("/{id}/deactivate")
    public ApiResponse<Void> deactivate(
            @PathVariable UUID id,
            @AuthenticationPrincipal UserDetails userDetails) {
        workflowService.deactivate(id, userDetails != null ? userDetails.getUsername() : null);
        return ApiResponse.success(null);
    }

    @PostMapping("/{id}/activate")
    public ApiResponse<Void> activate(
            @PathVariable UUID id,
            @AuthenticationPrincipal UserDetails userDetails) {
        workflowService.activate(id, userDetails != null ? userDetails.getUsername() : null);
        return ApiResponse.success(null);
    }

    @DeleteMapping("/{id}")
    public ApiResponse<Void> delete(
            @PathVariable UUID id,
            @AuthenticationPrincipal UserDetails userDetails) {
        workflowService.delete(id, userDetails != null ? userDetails.getUsername() : null);
        return ApiResponse.success(null);
    }
}

