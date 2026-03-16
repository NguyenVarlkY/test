package com.app.approval.controller;

import com.app.approval.dto.request.BulkApprovalRequest;
import com.app.approval.dto.response.ApiResponse;
import com.app.approval.dto.response.ApprovalStepResponse;
import com.app.approval.service.ApprovalActionService;
import com.app.approval.service.ApprovalStepService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/approvals")
public class ApprovalPendingController {

    private static final Logger log = LoggerFactory.getLogger(ApprovalPendingController.class);

    private final ApprovalStepService stepService;
    private final ApprovalActionService actionService;

    public ApprovalPendingController(ApprovalStepService stepService, ApprovalActionService actionService) {
        this.stepService = stepService;
        this.actionService = actionService;
    }

    @GetMapping("/pending")
    public ResponseEntity<ApiResponse<List<ApprovalStepResponse>>> getPending(
            @AuthenticationPrincipal UserDetails userDetails) {
        if (userDetails == null || userDetails.getUsername() == null || userDetails.getUsername().isBlank()) {
            return ResponseEntity.ok(ApiResponse.success(List.of()));
        }
        List<ApprovalStepResponse> response = stepService.getPendingSteps(userDetails.getUsername());
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @PostMapping("/bulk")
    public ResponseEntity<ApiResponse<List<ApprovalStepResponse>>> bulkApprove(
            @AuthenticationPrincipal UserDetails userDetails,
            @RequestBody @jakarta.validation.Valid BulkApprovalRequest request) {
        List<ApprovalStepResponse> result =
            actionService.bulkApprove(request.getStepIds(), userDetails.getUsername());
        return ResponseEntity.ok(ApiResponse.success(result));
    }
}

