
package com.tms.demo.attachment;

import org.springframework.core.io.Resource;

import lombok.AllArgsConstructor;
import lombok.Getter;

@Getter
@AllArgsConstructor
public class AttachmentDownloadResponse {

    private Resource resource;
    private String originalFileName;
    private String contentType;
    private Long fileSize;
}
