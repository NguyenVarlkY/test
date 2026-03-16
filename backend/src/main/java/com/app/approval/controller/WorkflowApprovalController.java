package com.app.approval.controller;

import com.app.approval.dto.response.ApiResponse;
import com.app.approval.dto.response.WorkflowTemplateResponse;
import com.app.approval.service.WorkflowService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/workflows")
public class WorkflowApprovalController {
    private final WorkflowService workflowService;

    public WorkflowApprovalController(WorkflowService workflowService) {
        this.workflowService = workflowService;
    }

    /** List workflows waiting for approval (ADMIN only) */
    @GetMapping("/pending")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<List<WorkflowTemplateResponse>> pending() {
        return ApiResponse.success(workflowService.listPending());
    }

    /** Approve or reject a workflow template (ADMIN only) */
    @PostMapping("/{id}/approve")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<WorkflowTemplateResponse> approve(
        @PathVariable UUID id,
        @RequestParam(defaultValue = "true") boolean approved,
        @AuthenticationPrincipal UserDetails userDetails
    ) {
        return ApiResponse.success(workflowService.approve(id, approved, userDetails.getUsername()));
    }

    /** Lookup the approved workflow for a given department + requestType (authenticated users). Với OTHER trả về null, dùng /for-request để lấy danh sách. */
    @GetMapping("/lookup")
    public ApiResponse<WorkflowTemplateResponse> lookup(
        @RequestParam String department,
        @RequestParam String requestType
    ) {
        return ApiResponse.success(
            workflowService.findApprovedTemplate(department, requestType)
                .map(tpl -> workflowService.get(tpl.getId()))
                .orElse(null)
        );
    }

    /** Danh sách workflow APPROVED theo department + requestType (cho dropdown OTHER). */
    @GetMapping("/for-request")
    public ApiResponse<List<WorkflowTemplateResponse>> forRequest(
        @RequestParam String department,
        @RequestParam String requestType
    ) {
        List<WorkflowTemplateResponse> list = workflowService.findApprovedTemplatesByDepartmentAndRequestType(department, requestType)
            .stream()
            .map(tpl -> workflowService.get(tpl.getId()))
            .toList();
        return ApiResponse.success(list);
    }

    /** List distinct request types from approved workflows (for request form dropdown). */
    @GetMapping("/request-types")
    public ApiResponse<List<String>> requestTypes() {
        return ApiResponse.success(workflowService.getDistinctRequestTypes());
    }
}

