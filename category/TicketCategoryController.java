package com.tms.demo.category;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import jakarta.validation.Valid;

import com.tms.demo.category.dto.CategoryRequest;
import com.tms.demo.category.dto.CategoryResponse;

@RestController
@RequestMapping("/api/v1/categories")
public class TicketCategoryController {

    private final TicketCategoryService categoryService;

    public TicketCategoryController(TicketCategoryService categoryService) {
        this.categoryService = categoryService;
    }

    // Create category - ADMIN only
    @PostMapping
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ResponseEntity<CategoryResponse> createCategory(
            @Valid @RequestBody CategoryRequest request,
            @AuthenticationPrincipal Long userId) {

        CategoryResponse response =
                categoryService.createCategory(request, userId);

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    // Get active categories - all authenticated users
    @GetMapping
    public ResponseEntity<List<CategoryResponse>> getActiveCategories() {

        return ResponseEntity.ok(
                categoryService.getActiveCategories()
        );
    }

    // Get all categories, including inactive - ADMIN only
    @GetMapping("/all")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ResponseEntity<List<CategoryResponse>> getAllCategories() {

        return ResponseEntity.ok(
                categoryService.getAllCategories()
        );
    }

    // Update category - ADMIN only
    @PutMapping("/{categoryId}")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ResponseEntity<CategoryResponse> updateCategory(
            @PathVariable Long categoryId,
            @Valid @RequestBody CategoryRequest request) {

        return ResponseEntity.ok(
                categoryService.updateCategory(categoryId, request)
        );
    }

    // Deactivate category - ADMIN only
    @PatchMapping("/{categoryId}/deactivate")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ResponseEntity<Void> deactivateCategory(
            @PathVariable Long categoryId) {

        categoryService.deactivateCategory(categoryId);

        return ResponseEntity.noContent().build();
    }
}