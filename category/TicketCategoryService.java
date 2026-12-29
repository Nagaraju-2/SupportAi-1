package com.tms.demo.category;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.tms.demo.category.dto.CategoryRequest;
import com.tms.demo.category.dto.CategoryResponse;
import com.tms.demo.user.User;
import com.tms.demo.user.UserRepository;

@Service
public class TicketCategoryService {

    private final TicketCategoryRepository categoryRepository;
    private final UserRepository userRepository;

    public TicketCategoryService(
            TicketCategoryRepository categoryRepository,
            UserRepository userRepository) {
        this.categoryRepository = categoryRepository;
        this.userRepository = userRepository;
    }

    // Create a new category
    @Transactional
    public CategoryResponse createCategory(
            CategoryRequest request, Long createdById) {

        String name = validateName(request.name());

        if (categoryRepository.existsByNameIgnoreCase(name)) {
            throw new RuntimeException("Category already exists");
        }

        User admin = userRepository.findById(createdById)
                .orElseThrow(() ->
                        new RuntimeException("User not found"));

        TicketCategory category = new TicketCategory();

        category.setName(name);
        category.setDescription(request.description());
        category.setActive(true);
        category.setCreatedBy(admin);

        TicketCategory saved = categoryRepository.save(category);

        return mapToResponse(saved);
    }

    // Get all active categories
    @Transactional(readOnly = true)
    public List<CategoryResponse> getActiveCategories() {

        return categoryRepository.findByActiveTrue()
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    // Get all categories, including inactive ones
    @Transactional(readOnly = true)
    public List<CategoryResponse> getAllCategories() {

        return categoryRepository.findAll()
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    // Update category details
    @Transactional
    public CategoryResponse updateCategory(
            Long categoryId, CategoryRequest request) {

        TicketCategory category = categoryRepository.findById(categoryId)
                .orElseThrow(() ->
                        new RuntimeException("Category not found"));

        String name = validateName(request.name());

        categoryRepository.findByNameIgnoreCase(name)
                .filter(existing -> !existing.getId().equals(categoryId))
                .ifPresent(existing -> {
                    throw new RuntimeException("Category name already exists");
                });

        category.setName(name);
        category.setDescription(request.description());

        TicketCategory updated = categoryRepository.save(category);

        return mapToResponse(updated);
    }

    // Deactivate category
    @Transactional
    public void deactivateCategory(Long categoryId) {

        TicketCategory category = categoryRepository.findById(categoryId)
                .orElseThrow(() ->
                        new RuntimeException("Category not found"));

        category.setActive(false);

        categoryRepository.save(category);
    }

    // Validate category name
    private String validateName(String name) {

        if (name == null || name.trim().isEmpty()) {
            throw new RuntimeException("Category name is required");
        }

        return name.trim();
    }

    // Convert entity into response DTO
    private CategoryResponse mapToResponse(TicketCategory category) {

        return new CategoryResponse(
                category.getId(),
                category.getName(),
                category.getDescription(),
                category.isActive(),
                category.getCreatedBy().getId(),
                category.getCreatedAt(),
                category.getUpdatedAt()
        );
    }
}