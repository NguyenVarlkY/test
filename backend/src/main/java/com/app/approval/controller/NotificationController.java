package com.app.approval.controller;

import com.app.approval.dto.response.ApiResponse;
import com.app.approval.dto.response.NotificationResponse;
import com.app.approval.entity.Notification;
import com.app.approval.service.NotificationService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationService notificationService;

    public NotificationController(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @GetMapping
    public ApiResponse<Page<NotificationResponse>> getMy(
            @AuthenticationPrincipal UserDetails userDetails,
            Pageable pageable) {
        Page<Notification> page = notificationService.getMyNotifications(
            userDetails.getUsername(), pageable);
        Page<NotificationResponse> mapped = page.map(n -> new NotificationResponse(
            n.getId(),
            n.getMessage(),
            Boolean.TRUE.equals(n.getIsRead()),
            n.getCreatedAt()
        ));
        return ApiResponse.success(mapped);
    }

    @GetMapping("/unread-count")
    public ApiResponse<Long> getUnreadCount(
            @AuthenticationPrincipal UserDetails userDetails) {
        return ApiResponse.success(
            notificationService.getUnreadCount(userDetails.getUsername()));
    }

    @PatchMapping("/{id}/read")
    public ApiResponse<Void> markRead(
            @PathVariable UUID id,
            @AuthenticationPrincipal UserDetails userDetails) {
        notificationService.markAsRead(userDetails.getUsername(), id);
        return ApiResponse.success(null);
    }
}
