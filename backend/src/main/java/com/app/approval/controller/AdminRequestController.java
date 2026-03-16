package com.app.approval.controller;

import com.app.approval.dto.response.ApiResponse;
import com.app.approval.service.RequestService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/**
 * API admin cho request: dọn request rác (type không thuộc LEAVE, OVERTIME, EXPENSE, OTHER).
 */
@RestController
@RequestMapping("/api/admin/requests")
public class AdminRequestController {

    private final RequestService requestService;

    public AdminRequestController(RequestService requestService) {
        this.requestService = requestService;
    }

    /**
     * Soft-delete tất cả request có request_type không thuộc LEAVE, OVERTIME, EXPENSE, OTHER.
     * Chỉ ADMIN. Trả về số bản ghi đã đánh dấu xóa.
     */
    @PostMapping("/cleanup-invalid-types")
    public ApiResponse<Map<String, Integer>> cleanupInvalidRequestTypes(
            @AuthenticationPrincipal UserDetails userDetails) {
        String email = userDetails != null ? userDetails.getUsername() : null;
        int deletedCount = requestService.deleteRequestsWithInvalidRequestType(email);
        return ApiResponse.success(Map.of("deletedCount", deletedCount));
    }
}
