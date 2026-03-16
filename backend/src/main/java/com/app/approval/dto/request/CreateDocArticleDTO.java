package com.app.approval.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class CreateDocArticleDTO {

    @NotBlank
    @Size(max = 300)
    private String title;

    @NotBlank
    @Size(max = 100)
    private String slug;

    private String content;

    private Integer sortOrder;

    @Size(max = 10)
    private String locale;

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getSlug() { return slug; }
    public void setSlug(String slug) { this.slug = slug; }
    public String getContent() { return content; }
    public void setContent(String content) { this.content = content; }
    public Integer getSortOrder() { return sortOrder; }
    public void setSortOrder(Integer sortOrder) { this.sortOrder = sortOrder; }
    public String getLocale() { return locale; }
    public void setLocale(String locale) { this.locale = locale; }
}
