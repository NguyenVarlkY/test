package com.app.approval.repository;

import com.app.approval.entity.DocArticle;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface DocArticleRepository extends JpaRepository<DocArticle, UUID> {

    List<DocArticle> findAllByOrderBySortOrderAsc();

    List<DocArticle> findByActiveTrueOrderBySortOrderAsc();

    /** Active articles for locale: locale IS NULL (all) or locale = ? */
    List<DocArticle> findByActiveTrueAndLocaleIsNullOrLocaleOrderBySortOrderAsc(String locale);

    Optional<DocArticle> findBySlug(String slug);
}
