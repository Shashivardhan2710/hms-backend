package com.hms.controller;

import com.hms.dto.ApiResponse;
import com.hms.dto.NoticeDTO;
import com.hms.entity.Notice;
import com.hms.entity.User;
import com.hms.exception.BadRequestException;
import com.hms.exception.ResourceNotFoundException;
import com.hms.repository.NoticeRepository;
import com.hms.repository.UserRepository;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequiredArgsConstructor
public class NoticeController {

    private final NoticeRepository noticeRepository;
    private final UserRepository userRepository;

    // Public — home page reads active notices (no login needed)
    @GetMapping("/api/notices")
    public ResponseEntity<ApiResponse<List<NoticeDTO>>> getActiveNotices() {
        List<NoticeDTO> notices = noticeRepository.findByIsActiveTrueOrderByCreatedAtDesc()
                .stream().map(this::toDTO).collect(Collectors.toList());
        return ResponseEntity.ok(ApiResponse.success("Notices fetched", notices));
    }

    // Admin — get all notices including inactive
    @GetMapping("/api/admin/notices")
    public ResponseEntity<ApiResponse<List<NoticeDTO>>> getAllNotices() {
        List<NoticeDTO> notices = noticeRepository.findAllByOrderByCreatedAtDesc()
                .stream().map(this::toDTO).collect(Collectors.toList());
        return ResponseEntity.ok(ApiResponse.success("All notices fetched", notices));
    }

    // Admin — create notice
    @PostMapping("/api/admin/notices")
    public ResponseEntity<ApiResponse<NoticeDTO>> createNotice(
            @Valid @RequestBody NoticeDTO dto,
            @RequestParam Long adminUserId) {

        User admin = userRepository.findById(adminUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Admin not found"));
        if (admin.getRole() != User.Role.ADMIN) {
            throw new BadRequestException("Only admins can create notices.");
        }

        Notice.NoticeCategory category;
        try {
            category = Notice.NoticeCategory.valueOf(dto.getCategory().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new BadRequestException("Invalid category. Must be: GENERAL, FEES, MESS, MAINTENANCE, URGENT");
        }

        Notice notice = Notice.builder()
                .title(dto.getTitle().trim())
                .content(dto.getContent().trim())
                .category(category)
                .isActive(dto.getIsActive() != null ? dto.getIsActive() : true)
                .createdBy(admin)
                .build();

        return ResponseEntity.ok(ApiResponse.success("Notice created", toDTO(noticeRepository.save(notice))));
    }

    // Admin — update notice
    @PutMapping("/api/admin/notices/{id}")
    public ResponseEntity<ApiResponse<NoticeDTO>> updateNotice(
            @PathVariable Long id,
            @Valid @RequestBody NoticeDTO dto,
            @RequestParam Long adminUserId) {

        User admin = userRepository.findById(adminUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Admin not found"));
        if (admin.getRole() != User.Role.ADMIN) {
            throw new BadRequestException("Only admins can update notices.");
        }

        Notice notice = noticeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Notice not found"));

        Notice.NoticeCategory category;
        try {
            category = Notice.NoticeCategory.valueOf(dto.getCategory().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new BadRequestException("Invalid category.");
        }

        notice.setTitle(dto.getTitle().trim());
        notice.setContent(dto.getContent().trim());
        notice.setCategory(category);
        if (dto.getIsActive() != null) notice.setIsActive(dto.getIsActive());

        return ResponseEntity.ok(ApiResponse.success("Notice updated", toDTO(noticeRepository.save(notice))));
    }

    // Admin — toggle active/inactive
    @PutMapping("/api/admin/notices/{id}/toggle")
    public ResponseEntity<ApiResponse<NoticeDTO>> toggleNotice(
            @PathVariable Long id,
            @RequestParam Long adminUserId) {

        User admin = userRepository.findById(adminUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Admin not found"));
        if (admin.getRole() != User.Role.ADMIN) {
            throw new BadRequestException("Only admins can toggle notices.");
        }

        Notice notice = noticeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Notice not found"));
        notice.setIsActive(!notice.getIsActive());
        return ResponseEntity.ok(ApiResponse.success("Notice toggled", toDTO(noticeRepository.save(notice))));
    }

    // Admin — delete notice
    @DeleteMapping("/api/admin/notices/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteNotice(
            @PathVariable Long id,
            @RequestParam Long adminUserId) {

        User admin = userRepository.findById(adminUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Admin not found"));
        if (admin.getRole() != User.Role.ADMIN) {
            throw new BadRequestException("Only admins can delete notices.");
        }

        noticeRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Notice not found"));
        noticeRepository.deleteById(id);
        return ResponseEntity.ok(ApiResponse.success("Notice deleted", null));
    }

    private NoticeDTO toDTO(Notice n) {
        return NoticeDTO.builder()
                .noticeId(n.getNoticeId())
                .title(n.getTitle())
                .content(n.getContent())
                .category(n.getCategory().name())
                .isActive(n.getIsActive())
                .createdBy(n.getCreatedBy().getUsername())
                .createdAt(n.getCreatedAt())
                .updatedAt(n.getUpdatedAt())
                .build();
    }
}
