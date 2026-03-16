package com.app.approval.controller;

import com.app.approval.dto.request.CreateDocArticleDTO;
import com.app.approval.dto.response.ApiResponse;
import com.app.approval.dto.response.DocArticleResponse;
import com.app.approval.entity.DocArticle;
import com.app.approval.exception.BadRequestException;
import com.app.approval.exception.ResourceNotFoundException;
import com.app.approval.repository.DocArticleRepository;
import com.app.approval.service.AuditLogService;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/admin/docs")
@PreAuthorize("hasRole('ADMIN')")
public class DocArticleController {

    private final DocArticleRepository docArticleRepository;
    private final AuditLogService auditLogService;

    public DocArticleController(DocArticleRepository docArticleRepository, AuditLogService auditLogService) {
        this.docArticleRepository = docArticleRepository;
        this.auditLogService = auditLogService;
    }

    @GetMapping
    public ApiResponse<List<DocArticleResponse>> list() {
        List<DocArticleResponse> list = docArticleRepository.findAllByOrderBySortOrderAsc().stream()
            .map(this::toResponse)
            .toList();
        return ApiResponse.success(list);
    }

    @GetMapping("/{id}")
    public ApiResponse<DocArticleResponse> getById(@PathVariable UUID id) {
        DocArticle doc = docArticleRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Doc not found"));
        return ApiResponse.success(toResponse(doc));
    }

    @PostMapping
    public ApiResponse<DocArticleResponse> create(
            @RequestBody @Valid CreateDocArticleDTO dto,
            @AuthenticationPrincipal UserDetails userDetails) {
        String slug = dto.getSlug().trim().toLowerCase().replaceAll("\\s+", "-");
        if (docArticleRepository.findBySlug(slug).isPresent()) {
            throw new BadRequestException("Slug already exists");
        }
        DocArticle doc = new DocArticle();
        doc.setTitle(dto.getTitle().trim());
        doc.setSlug(slug);
        doc.setContent(dto.getContent() != null ? dto.getContent().trim() : "");
        doc.setSortOrder(dto.getSortOrder() != null ? dto.getSortOrder() : 0);
        doc.setActive(true);
        doc.setLocale(dto.getLocale() != null && !dto.getLocale().isBlank() ? dto.getLocale().trim() : null);
        DocArticle saved = docArticleRepository.save(doc);
        String actor = userDetails != null ? userDetails.getUsername() : null;
        if (actor != null) auditLogService.logDocCreate(actor, saved.getId().toString(), saved.getTitle());
        return ApiResponse.success(toResponse(saved));
    }

    @PutMapping("/{id}")
    public ApiResponse<DocArticleResponse> update(
            @PathVariable UUID id,
            @RequestBody @Valid CreateDocArticleDTO dto,
            @AuthenticationPrincipal UserDetails userDetails) {
        DocArticle doc = docArticleRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Doc not found"));
        String slug = dto.getSlug().trim().toLowerCase().replaceAll("\\s+", "-");
        docArticleRepository.findBySlug(slug)
            .filter(existing -> !existing.getId().equals(id))
            .ifPresent(dup -> { throw new BadRequestException("Slug already exists"); });
        doc.setTitle(dto.getTitle().trim());
        doc.setSlug(slug);
        doc.setContent(dto.getContent() != null ? dto.getContent().trim() : "");
        if (dto.getSortOrder() != null) doc.setSortOrder(dto.getSortOrder());
        DocArticle saved = docArticleRepository.save(doc);
        String actor = userDetails != null ? userDetails.getUsername() : null;
        if (actor != null) auditLogService.logDocUpdate(actor, id.toString(), "title=" + saved.getTitle());
        return ApiResponse.success(toResponse(saved));
    }

    /** Bật/tắt hiển thị (active). Chỉ khi active=false mới được gọi DELETE. */
    @PutMapping("/{id}/active")
    public ApiResponse<DocArticleResponse> setActive(
            @PathVariable UUID id,
            @RequestBody java.util.Map<String, Boolean> body,
            @AuthenticationPrincipal UserDetails userDetails) {
        DocArticle doc = docArticleRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Doc not found"));
        Boolean active = body != null ? body.get("active") : null;
        if (active == null) throw new BadRequestException("active is required (true/false)");
        doc.setActive(active);
        DocArticle saved = docArticleRepository.save(doc);
        String actor = userDetails != null ? userDetails.getUsername() : null;
        if (actor != null) auditLogService.logDocSetActive(actor, id.toString(), saved.getTitle(), active);
        return ApiResponse.success(toResponse(saved));
    }

    @DeleteMapping("/{id}")
    public ApiResponse<Void> delete(
            @PathVariable UUID id,
            @AuthenticationPrincipal UserDetails userDetails) {
        DocArticle doc = docArticleRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Doc not found"));
        if (Boolean.TRUE.equals(doc.getActive())) {
            throw new BadRequestException("Deactivate the doc first before deleting");
        }
        String title = doc.getTitle();
        docArticleRepository.delete(doc);
        String actor = userDetails != null ? userDetails.getUsername() : null;
        if (actor != null) auditLogService.logDocDelete(actor, id.toString(), title);
        return ApiResponse.success(null);
    }

    private DocArticleResponse toResponse(DocArticle doc) {
        DocArticleResponse res = new DocArticleResponse();
        res.setId(doc.getId());
        res.setTitle(doc.getTitle());
        res.setSlug(doc.getSlug());
        res.setContent(doc.getContent());
        res.setSortOrder(doc.getSortOrder());
        res.setActive(doc.getActive());
        res.setLocale(doc.getLocale());
        res.setCreatedAt(doc.getCreatedAt());
        return res;
    }
}
