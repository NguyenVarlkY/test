// repository/UserRepository.java
package com.app.approval.repository;

import com.app.approval.entity.User;
import com.app.approval.entity.enums.RoleType;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface UserRepository
    extends JpaRepository<User, UUID>,
            JpaSpecificationExecutor<User> {

    Optional<User> findByEmail(String email);

    List<User> findByRoleInAndActive(List<RoleType> roles, boolean active);

    List<User> findByRoleAndActive(RoleType role, boolean active);

    List<User> findByRoleInAndActiveAndFullNameContainingIgnoreCase(
        List<RoleType> roles, boolean active, String fullName);

    /** Approvers (APPROVER role) in a given department (for suggestion filter). */
    List<User> findByRoleInAndActiveAndDepartment_Id(
        List<RoleType> roles, boolean active, UUID departmentId);

    @Query("""
        SELECT u
        FROM User u
        LEFT JOIN FETCH u.department
        LEFT JOIN FETCH u.jobTitle
    """)
    Page<User> findAllWithRelations(Pageable pageable);

    boolean existsByEmail(String email);

    @Query("SELECT COUNT(u) FROM User u WHERE u.role = :role")
    long countByRole(@Param("role") RoleType role);

    /** Admin tổng (superAdmin = true), active, để fallback khi step không tìm được approver trong phòng. */
    @Query("SELECT u FROM User u WHERE u.role = :role AND (u.superAdmin = true) AND u.active = true")
    List<User> findActiveSuperAdmins(@Param("role") RoleType role);
}