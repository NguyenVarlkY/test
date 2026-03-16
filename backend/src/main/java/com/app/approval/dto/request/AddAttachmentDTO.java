package com.app.approval.dto.request;

import jakarta.validation.constraints.NotBlank;

public class AddAttachmentDTO {

    @NotBlank
    private String type; // "FILE" or "LINK"

    private String name;

    @NotBlank
    private String urlOrPath;

    public AddAttachmentDTO() {}

    public String getType() { return type; }
    public void setType(String type) { this.type = type; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getUrlOrPath() { return urlOrPath; }
    public void setUrlOrPath(String urlOrPath) { this.urlOrPath = urlOrPath; }
}
