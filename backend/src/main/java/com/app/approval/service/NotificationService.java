package com.app.approval.service;

import com.app.approval.entity.Notification;
import com.app.approval.entity.User;
import com.app.approval.exception.ResourceNotFoundException;
import com.app.approval.repository.NotificationRepository;
import com.app.approval.repository.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;
    private final NotificationDeliveryService deliveryService;

    public NotificationService(
            NotificationRepository notificationRepository,
            UserRepository userRepository,
            NotificationDeliveryService deliveryService
    ) {
        this.notificationRepository = notificationRepository;
        this.userRepository = userRepository;
        this.deliveryService = deliveryService;
    }

    @Transactional(readOnly = true)
    public Page<Notification> getMyNotifications(String email, Pageable pageable) {
        User user = userRepository.findByEmail(email)
            .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        return notificationRepository.findByUserOrderByCreatedAtDesc(user, pageable);
    }

    @Transactional(readOnly = true)
    public long getUnreadCount(String email) {
        User user = userRepository.findByEmail(email)
            .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        return notificationRepository.countByUserAndIsReadFalse(user);
    }

    @Transactional
    public void markAsRead(String email, UUID notificationId) {
        User user = userRepository.findByEmail(email)
            .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        Notification n = notificationRepository.findById(notificationId)
            .orElseThrow(() -> new ResourceNotFoundException("Notification not found"));
        if (!n.getUser().getId().equals(user.getId())) {
            return;
        }
        n.setIsRead(true);
        notificationRepository.save(n);
    }

    @Transactional
    public void createForUser(User user, String message) {
        createForUser(user, message, null, null);
    }

    @Transactional
    public void createForUser(User user, String message, String refType, String refId) {
        Notification n = new Notification();
        n.setUser(user);
        n.setMessage(message);
        n.setType("IN_APP");
        n.setRefType(refType);
        n.setRefId(refId);
        n.setIsRead(false);
        notificationRepository.save(n);

        deliveryService.sendEmailAsync(user, "Approval notification", message);
        deliveryService.sendSlackAsync("[Approval] " + message);
    }
}
