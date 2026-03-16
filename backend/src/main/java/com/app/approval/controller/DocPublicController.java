package com.app.approval.controller;

import com.app.approval.dto.response.ApiResponse;
import com.app.approval.dto.response.DocArticleResponse;
import com.app.approval.entity.DocArticle;
import com.app.approval.repository.DocArticleRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/docs")
public class DocPublicController {

    private final DocArticleRepository docArticleRepository;

    public DocPublicController(DocArticleRepository docArticleRepository) {
        this.docArticleRepository = docArticleRepository;
    }

    /** List active doc articles. Optional ?locale=vi|en to filter by locale (null = all). */
    @GetMapping
    public ApiResponse<List<DocArticleResponse>> listActive(
            @RequestParam(required = false) String locale) {
        List<DocArticle> articles = (locale != null && !locale.isBlank())
            ? docArticleRepository.findByActiveTrueAndLocaleIsNullOrLocaleOrderBySortOrderAsc(locale.trim())
            : docArticleRepository.findByActiveTrueOrderBySortOrderAsc();
        List<DocArticleResponse> list = articles.stream()
            .map(this::toResponse)
            .collect(Collectors.toList());
        return ApiResponse.success(list);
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
