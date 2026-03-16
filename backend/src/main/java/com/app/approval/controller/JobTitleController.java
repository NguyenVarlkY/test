package com.app.approval.controller;

import com.app.approval.dto.request.CreateJobTitleDTO;
import com.app.approval.dto.response.ApiResponse;
import com.app.approval.entity.JobTitle;
import com.app.approval.exception.BadRequestException;
import com.app.approval.exception.ResourceNotFoundException;
import com.app.approval.repository.JobTitleRepository;
import jakarta.validation.Valid;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.Comparator;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/job-titles")
public class JobTitleController {

    private final JobTitleRepository jobTitleRepository;

    public JobTitleController(JobTitleRepository jobTitleRepository) {
        this.jobTitleRepository = jobTitleRepository;
    }

    @GetMapping
    public ApiResponse<List<JobTitle>> list() {
        List<JobTitle> list = jobTitleRepository.findAll().stream()
            .sorted(Comparator.comparing(j -> j.getCode() != null ? j.getCode() : ""))
            .toList();
        return ApiResponse.success(list);
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<JobTitle> create(@RequestBody @Valid CreateJobTitleDTO dto) {
        if (jobTitleRepository.findByCodeIgnoreCase(dto.getCode().trim()).isPresent()) {
            throw new BadRequestException("Job title code already exists");
        }
        JobTitle j = new JobTitle();
        j.setCode(dto.getCode().trim().toUpperCase());
        j.setName(dto.getName().trim());
        j.setActive(true);
        return ApiResponse.success(jobTitleRepository.save(j));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<JobTitle> update(@PathVariable UUID id, @RequestBody @Valid CreateJobTitleDTO dto) {
        JobTitle j = jobTitleRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Job title not found"));
        String code = dto.getCode().trim().toUpperCase();
        String name = dto.getName().trim();
        jobTitleRepository.findByCodeIgnoreCase(code)
            .filter(existing -> !existing.getId().equals(id))
            .ifPresent(dup -> { throw new BadRequestException("Job title code already exists"); });
        j.setCode(code);
        j.setName(name);
        return ApiResponse.success(jobTitleRepository.save(j));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<Void> delete(@PathVariable UUID id) {
        JobTitle j = jobTitleRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Job title not found"));
        try {
            jobTitleRepository.delete(j);
        } catch (DataIntegrityViolationException e) {
            throw new BadRequestException("Cannot delete job title: it is in use.");
        }
        return ApiResponse.success(null);
    }
}
