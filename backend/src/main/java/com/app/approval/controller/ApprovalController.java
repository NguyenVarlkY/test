package com.app.approval.controller;

import com.app.approval.dto.request.AddStepDTO;
import com.app.approval.dto.request.ApprovalActionDTO;
import com.app.approval.dto.response.ApiResponse;
import com.app.approval.dto.response.ApprovalStepResponse;
import com.app.approval.service.ApprovalActionService;
import com.app.approval.service.ApprovalStepService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;


@RestController
@RequestMapping("/api/requests/{requestId}/steps")
public class ApprovalController {

    private final ApprovalStepService stepService;
    private final ApprovalActionService actionService;

    public ApprovalController(ApprovalStepService stepService, ApprovalActionService actionService) {
        this.stepService = stepService;
        this.actionService = actionService;
    }

    // Thêm step vào request
    @PostMapping
    public ResponseEntity<ApiResponse<ApprovalStepResponse>> addStep(
            @PathVariable UUID requestId,
            @RequestBody @Valid AddStepDTO dto,
            @AuthenticationPrincipal UserDetails userDetails) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success(
                        stepService.addStep(requestId, dto,
                                userDetails.getUsername())));
    }

    // Lấy danh sách steps
    @GetMapping
    public ApiResponse<List<ApprovalStepResponse>> getSteps(
            @PathVariable UUID requestId) {
        return ApiResponse.success(
                stepService.getSteps(requestId));
    }

    // Approve hoặc Reject step
    @PostMapping("/{stepId}/action")
    public ApiResponse<ApprovalStepResponse> action(
            @PathVariable UUID requestId,
            @PathVariable UUID stepId,
            @RequestBody @Valid ApprovalActionDTO dto,
            @AuthenticationPrincipal UserDetails userDetails) {
        return ApiResponse.success(
                actionService.approve(stepId, dto,
                        userDetails.getUsername()));
    }

}
