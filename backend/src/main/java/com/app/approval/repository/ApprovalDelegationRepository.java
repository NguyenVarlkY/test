package com.app.approval.repository;

import com.app.approval.entity.ApprovalDelegation;
import com.app.approval.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

public interface ApprovalDelegationRepository extends JpaRepository<ApprovalDelegation, UUID> {

    List<ApprovalDelegation> findByDelegateAndStartAtLessThanEqualAndEndAtGreaterThanEqual(
        User delegate, LocalDateTime from, LocalDateTime to);

    List<ApprovalDelegation> findByDelegatorAndDelegate(User delegator, User delegate);

    List<ApprovalDelegation> findByDelegatorOrderByStartAtDesc(User delegator);

    List<ApprovalDelegation> findByDelegateOrderByStartAtDesc(User delegate);
}

