
package com.tms.demo.attachment.controller;

import java.nio.charset.StandardCharsets;
import java.util.List;

import org.springframework.core.io.Resource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.tms.demo.attachment.AttachmentDownloadResponse;
import com.tms.demo.attachment.AttachmentListResponse;
import com.tms.demo.attachment.dto.AttachmentResponse;
import com.tms.demo.attachment.service.AttachmentService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/v1/attachments")
@RequiredArgsConstructor
public class AttachmentController {

    private final AttachmentService attachmentService;

    // 13.1 - Upload attachment (CUSTOMER only)
    @PostMapping(
            value = "/tickets/{ticketId}/upload",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<AttachmentResponse> uploadAttachment(
            @PathVariable Long ticketId,
            @AuthenticationPrincipal Long userId,
            @RequestParam("file") MultipartFile file) {

        var attachment = attachmentService.uploadAttachment(
                ticketId, userId, file);

        AttachmentResponse response = new AttachmentResponse(
                attachment.getId(),
                attachment.getOriginalFileName(),
                attachment.getContentType(),
                attachment.getFileSize(),
                attachment.getCreatedAt());

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    // 13.2 - List attachments (CUSTOMER and ADMIN)
    @GetMapping("/tickets/{ticketId}")
    @PreAuthorize("hasAnyRole('CUSTOMER', 'ADMIN')")
    public ResponseEntity<List<AttachmentListResponse>> getTicketAttachments(
            @PathVariable Long ticketId,
            @AuthenticationPrincipal Long userId) {

        List<AttachmentListResponse> attachments =
                attachmentService.getTicketAttachments(ticketId, userId);

        return ResponseEntity.ok(attachments);
    }

    // 13.3 - Download attachment (CUSTOMER and ADMIN)
    @GetMapping("/tickets/{ticketId}/{attachmentId}/download")
    @PreAuthorize("hasAnyRole('CUSTOMER', 'ADMIN')")
    public ResponseEntity<Resource> downloadAttachment(
            @PathVariable Long ticketId,
            @PathVariable Long attachmentId,
            @AuthenticationPrincipal Long userId) {

        AttachmentDownloadResponse download =
                attachmentService.downloadAttachment(
                        ticketId, attachmentId, userId);

        ContentDisposition contentDisposition =
                ContentDisposition.attachment()
                        .filename(
                                download.getOriginalFileName(),
                                StandardCharsets.UTF_8)
                        .build();

        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(download.getContentType()))
                .contentLength(download.getFileSize())
                .header(
                        HttpHeaders.CONTENT_DISPOSITION,
                        contentDisposition.toString())
                .body(download.getResource());
    }

    // 13.4 - Delete attachment (CUSTOMER and ADMIN)
    @DeleteMapping("/tickets/{ticketId}/{attachmentId}")
    @PreAuthorize("hasAnyRole('CUSTOMER', 'ADMIN')")
    public ResponseEntity<Void> deleteAttachment(
            @PathVariable Long ticketId,
            @PathVariable Long attachmentId,
            @AuthenticationPrincipal Long userId) {

        attachmentService.deleteAttachment(
                ticketId, attachmentId, userId);

        return ResponseEntity.noContent().build();
    }
}
