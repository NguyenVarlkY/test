package com.app.approval.controller;

import com.app.approval.dto.request.CreateDepartmentDTO;
import com.app.approval.dto.response.ApiResponse;
import com.app.approval.entity.Department;
import com.app.approval.exception.BadRequestException;
import com.app.approval.exception.ResourceNotFoundException;
import com.app.approval.repository.DepartmentRepository;
import jakarta.validation.Valid;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.Comparator;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/departments")
public class DepartmentController {

    private final DepartmentRepository departmentRepository;

    public DepartmentController(DepartmentRepository departmentRepository) {
        this.departmentRepository = departmentRepository;
    }

    @GetMapping
    public ApiResponse<List<Department>> list() {
        List<Department> depts = departmentRepository.findAll().stream()
            .sorted(Comparator.comparing(d -> d.getCode() != null ? d.getCode() : ""))
            .toList();
        return ApiResponse.success(depts);
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<Department> create(@RequestBody @Valid CreateDepartmentDTO dto) {
        if (departmentRepository.findByCodeIgnoreCase(dto.getCode()).isPresent()) {
            throw new BadRequestException("Department code already exists");
        }
        Department dept = new Department();
        dept.setCode(dto.getCode().trim().toUpperCase());
        dept.setName(dto.getName().trim());
        dept.setActive(true);
        return ApiResponse.success(departmentRepository.save(dept));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<Department> update(@PathVariable UUID id, @RequestBody CreateDepartmentDTO dto) {
        try {
            if (dto == null) {
                throw new BadRequestException("Request body is required");
            }
            if (dto.getCode() == null || dto.getCode().isBlank()) {
                throw new BadRequestException("Department code is required");
            }
            if (dto.getName() == null || dto.getName().isBlank()) {
                throw new BadRequestException("Department name is required");
            }
            String code = dto.getCode().trim().toUpperCase();
            String name = dto.getName().trim();
            Department dept = departmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Department not found"));
            departmentRepository.findByCodeIgnoreCase(code)
                .filter(existing -> !existing.getId().equals(id))
                .ifPresent(dup -> { throw new BadRequestException("Department code already exists"); });
            dept.setCode(code);
            dept.setName(name);
            return ApiResponse.success(departmentRepository.save(dept));
        } catch (BadRequestException | ResourceNotFoundException e) {
            throw e;
        } catch (Exception e) {
            org.slf4j.LoggerFactory.getLogger(DepartmentController.class)
                .warn("Department update error: {}", e.getMessage());
            throw new BadRequestException("Cannot update department. Check data or try again.");
        }
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<Void> delete(@PathVariable UUID id) {
        Department dept = departmentRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Department not found"));
        try {
            departmentRepository.delete(dept);
        } catch (DataIntegrityViolationException e) {
            throw new BadRequestException("Cannot delete department: it is in use by users or workflows.");
        }
        return ApiResponse.success(null);
    }
}


