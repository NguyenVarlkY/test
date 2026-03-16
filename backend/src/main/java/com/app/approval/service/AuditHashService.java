package com.app.approval.service;

import com.app.approval.entity.ApprovalAction;
import com.app.approval.repository.ApprovalActionRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.LocalDateTime;
import java.util.Optional;
import java.util.UUID;

/**
 * Blockchain-inspired hash chain for audit trail.
 * Mỗi action lưu prevHash (hash của action trước) và blockHash = SHA256(prevHash + data).
 * Cho phép phát hiện sửa đổi lịch sử duyệt.
 */
@Service
public class AuditHashService {

    private static final Logger log = LoggerFactory.getLogger(AuditHashService.class);
    private static final String GENESIS = "0";
    private final ApprovalActionRepository actionRepository;

    public AuditHashService(ApprovalActionRepository actionRepository) {
        this.actionRepository = actionRepository;
    }

    public void computeAndSetHashes(ApprovalAction action) {
        if (action == null || action.getStep() == null || action.getStep().getRequest() == null) {
            throw new IllegalArgumentException("Action must have step and request set");
        }
        LocalDateTime now = LocalDateTime.now();
        if (action.getCreatedAt() == null) action.setCreatedAt(now);
        String prevHash = getLastBlockHashForRequest(action.getStep().getRequest().getId());
        String payload = String.join("|",
            prevHash,
            action.getStep().getId().toString(),
            action.getUser().getId().toString(),
            action.getAction().name(),
            action.getCreatedAt().toString(),
            Optional.ofNullable(action.getComment()).orElse("")
        );
        String blockHash = sha256(payload);
        action.setPrevHash(prevHash);
        action.setBlockHash(blockHash);

        // Log ngắn gọn, tránh lỗi nếu hash quá ngắn (ví dụ GENESIS = "0")
        String prevShort = prevHash != null && prevHash.length() > 8 ? prevHash.substring(0, 8) : prevHash;
        String blockShort = blockHash != null && blockHash.length() > 8 ? blockHash.substring(0, 8) : blockHash;
        log.debug("Audit hash chain: prevHash={} blockHash={}", prevShort, blockShort);
    }

    private String getLastBlockHashForRequest(UUID requestId) {
        return actionRepository.findFirstByStep_RequestIdOrderByCreatedAtDesc(requestId)
            .map(ApprovalAction::getBlockHash)
            .filter(h -> h != null && !h.isBlank())
            .orElse(GENESIS);
    }

    private static String sha256(String input) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] hash = md.digest(input.getBytes(StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder();
            for (byte b : hash) sb.append(String.format("%02x", b));
            return sb.toString();
        } catch (NoSuchAlgorithmException e) {
            throw new RuntimeException("SHA-256 not available", e);
        }
    }

    /** Verify hash chain integrity for a request. Returns true if valid. */
    public boolean verifyChain(UUID requestId) {
        var actions = actionRepository.findByStep_RequestIdOrderByCreatedAtAsc(requestId);
        String expectedPrev = GENESIS;
        for (ApprovalAction a : actions) {
            if (a.getBlockHash() == null) return false;
            String payload = String.join("|",
                expectedPrev,
                a.getStep().getId().toString(),
                a.getUser().getId().toString(),
                a.getAction().name(),
                (a.getCreatedAt() != null ? a.getCreatedAt() : LocalDateTime.MIN).toString(),
                Optional.ofNullable(a.getComment()).orElse("")
            );
            if (!sha256(payload).equals(a.getBlockHash())) return false;
            expectedPrev = a.getBlockHash();
        }
        return true;
    }
}
