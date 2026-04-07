package com.hms.service.impl;

import com.hms.dto.ComplaintRequestDTO;
import com.hms.dto.ComplaintResponseDTO;
import com.hms.dto.ComplaintStatusUpdateDTO;
import com.hms.entity.*;
import com.hms.exception.BadRequestException;
import com.hms.exception.ResourceNotFoundException;
import com.hms.repository.*;
import com.hms.service.ComplaintService;
import com.hms.service.NotificationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class ComplaintServiceImpl implements ComplaintService {

    private final ComplaintRepository complaintRepository;
    private final ComplaintHistoryRepository historyRepository;
    private final StudentRepository studentRepository;
    private final WardenRepository wardenRepository;
    private final UserRepository userRepository;
    private final RoomRepository roomRepository;
    private final BlockWardenRepository blockWardenRepository;
    private final RoomAllocationRepository roomAllocationRepository;
    private final NotificationService notificationService;

    @Value("${file.upload-dir:uploads/complaints}")
    private String uploadDir;

    @Override
    @Transactional
    public ComplaintResponseDTO createComplaint(Long studentId, ComplaintRequestDTO request, MultipartFile attachment) {
        log.info("Student {} creating complaint for room {}", studentId, request.getRoomId());

        Student student = studentRepository.findByUser_UserId(studentId)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found"));

        RoomAllocation activeAllocation = roomAllocationRepository.findActiveAllocationByStudentId(student.getStudentId())
                .orElseThrow(() -> new BadRequestException("Student has no active room allocation to report from."));
        
        Room activeRoom = activeAllocation.getRoom();
        Block studentBlock = activeRoom.getBlock();

        // 1. Rate Limiting: Max 3 active complaints
        List<Complaint.ComplaintStatus> activeStatuses = Arrays.asList(
                Complaint.ComplaintStatus.PENDING, 
                Complaint.ComplaintStatus.UNDER_REVIEW, 
                Complaint.ComplaintStatus.ESCALATED);
                
        long activeCount = complaintRepository.countByStudent_User_UserIdAndStatusIn(studentId, activeStatuses);
        if (activeCount >= 3) {
            throw new BadRequestException("Maximum active complaints reached (3). Wait for resolution.");
        }

        // 2. Duplicate Check: Block if identical category already reported for same room or block (common area)
        if (request.getRoomId() != null) {
            List<Complaint> duplicates = complaintRepository.findByRoom_RoomIdAndStatusIn(request.getRoomId(), activeStatuses);
            boolean isDuplicate = duplicates.stream().anyMatch(c -> c.getCategory().name().equals(request.getCategory().toUpperCase()));
            if (isDuplicate) {
                throw new BadRequestException("This category of issue is already actively reported for this room.");
            }
        } else {
            // Common area complaint — check block-level duplicates
            List<Complaint> blockDuplicates = complaintRepository.findByBlock_BlockIdAndRoomIsNullAndStatusIn(
                    studentBlock.getBlockId(), activeStatuses);
            boolean isBlockDuplicate = blockDuplicates.stream()
                    .anyMatch(c -> c.getCategory().name().equals(request.getCategory().toUpperCase()));
            if (isBlockDuplicate) {
                throw new BadRequestException("This category of issue is already actively reported for a common area in your block.");
            }
        }

        Room reportedRoom = null;
        if (request.getRoomId() != null) {
            reportedRoom = roomRepository.findById(request.getRoomId())
                    .orElseThrow(() -> new ResourceNotFoundException("Room not found"));
        }

        // Validate category enum safely
        Complaint.ComplaintCategory category;
        try {
            category = Complaint.ComplaintCategory.valueOf(request.getCategory().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new BadRequestException("Invalid category. Must be one of: FURNITURE, ELECTRICAL, PLUMBING, CLEANING, INTERNET, OTHER");
        }

        String filePath = processAttachment(attachment);

        Complaint complaint = Complaint.builder()
                .student(student)
                .block(studentBlock)
                .room(reportedRoom)
                .category(category)
                .description(request.getDescription())
                .status(Complaint.ComplaintStatus.PENDING)
                .isEmergency(request.getIsEmergency() != null ? request.getIsEmergency() : false)
                .reopenCount(0)
                .version(0)
                .attachmentPath(filePath)
                .build();

        Complaint savedComplaint = complaintRepository.save(complaint);
        logHistory(savedComplaint, "NEW", "PENDING", student.getUser(), "Complaint created");

        return mapToDTO(savedComplaint);
    }

    @Override
    public List<ComplaintResponseDTO> getStudentComplaints(Long studentId) {
        return complaintRepository.findByStudent_User_UserIdOrderByCreatedAtDesc(studentId)
                .stream().map(this::mapToDTO).collect(Collectors.toList());
    }

    @Override
    public List<ComplaintResponseDTO> getWardenComplaints(Long wardenId) {
        Warden warden = wardenRepository.findByUser_UserId(wardenId)
                .orElseThrow(() -> new ResourceNotFoundException("Warden not found"));
                
        List<BlockWarden> assignments = blockWardenRepository.findByWardenId(warden.getWardenId());
        if (assignments.isEmpty()) {
            return java.util.Collections.emptyList();
        }
        
        List<Long> blockIds = assignments.stream()
                .map(a -> a.getBlock().getBlockId())
                .collect(Collectors.toList());
                
        return complaintRepository.findByBlock_BlockIdInOrderByCreatedAtDesc(blockIds)
                .stream().map(this::mapToDTO).collect(Collectors.toList());
    }

    @Override
    public List<ComplaintResponseDTO> getAdminComplaints() {
        return complaintRepository.findByStatusOrderByCreatedAtDesc(Complaint.ComplaintStatus.ESCALATED)
                .stream().map(this::mapToDTO).collect(Collectors.toList());
    }

    @Override
    @Transactional
    public ComplaintResponseDTO updateComplaintStatus(Long complaintId, Long userId, ComplaintStatusUpdateDTO update) {
        Complaint complaint = complaintRepository.findById(complaintId)
                .orElseThrow(() -> new ResourceNotFoundException("Complaint not found"));

        // 1. Optimistic Locking Enforcement
        if (!complaint.getVersion().equals(update.getVersion())) {
            throw new BadRequestException("This complaint was already updated by another warden. Please refresh and try again.");
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        String oldStatus = complaint.getStatus().name();
        Complaint.ComplaintStatus targetStatus;
        try {
            targetStatus = Complaint.ComplaintStatus.valueOf(update.getStatus().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new BadRequestException("Invalid status value: " + update.getStatus());
        }

        // 2. Role Based Execution
        if (user.getRole() == User.Role.STUDENT) {
            handleStudentAction(complaint, targetStatus, update, user);
        } else if (user.getRole() == User.Role.WARDEN) {
            handleWardenAction(complaint, targetStatus, user, update);
        } else if (user.getRole() == User.Role.ADMIN) {
            handleAdminAction(complaint, targetStatus, user, update);
        } else {
            throw new BadRequestException("Unauthorized role for complaint updates.");
        }
        
        if (update.getExpectedResolutionDate() != null) {
            if (update.getExpectedResolutionDate().isBefore(java.time.LocalDate.now())) {
                throw new BadRequestException("Expected resolution date cannot be in the past.");
            }
            complaint.setExpectedResolutionDate(update.getExpectedResolutionDate());
        }

        Complaint savedComplaint = complaintRepository.save(complaint);
        logHistory(savedComplaint, oldStatus, savedComplaint.getStatus().name(), user, update.getNote());
        
        return mapToDTO(savedComplaint);
    }

    private void handleStudentAction(Complaint complaint, Complaint.ComplaintStatus targetStatus, ComplaintStatusUpdateDTO update, User studentUser) {
        if (complaint.getStudent() == null || !complaint.getStudent().getUser().getUserId().equals(studentUser.getUserId())) {
            throw new BadRequestException("Unauthorized: You can only update your own complaints.");
        }
        if (complaint.getStatus() == Complaint.ComplaintStatus.CLOSED) {
            throw new BadRequestException("This complaint is closed and cannot be reopened.");
        }
        // Block reopen if resolved by admin (adminNote is set only by admin)
        if (complaint.getStatus() == Complaint.ComplaintStatus.RESOLVED && complaint.getAdminNote() != null) {
            throw new BadRequestException("This complaint was resolved by the Admin and cannot be reopened. Please contact admin directly if the issue persists.");
        }
        if (complaint.getStatus() != Complaint.ComplaintStatus.RESOLVED) {
            throw new BadRequestException("Student can only verify RESOLVED complaints.");
        }
        
        if (targetStatus == Complaint.ComplaintStatus.PENDING) { // Reopen
            if (complaint.getReopenCount() >= 3) {
                throw new BadRequestException("Maximum reopen limit (3) reached. This issue has been handled by the Admin. Please contact them directly.");
            }
            
            complaint.setReopenCount(complaint.getReopenCount() + 1);
            if (complaint.getReopenCount() >= 3) {
                // Thrice Recomplained — auto-escalate to admin
                complaint.setStatus(Complaint.ComplaintStatus.ESCALATED);
                complaint.setEscalationNote("SYSTEM-AUTO: Thrice recomplained.");
                complaint.setEscalatedAt(LocalDateTime.now());
            } else {
                complaint.setStatus(Complaint.ComplaintStatus.PENDING);
            }
        } else {
            throw new BadRequestException("Invalid status jump for student.");
        }
    }

    private void handleWardenAction(Complaint complaint, Complaint.ComplaintStatus targetStatus, User wardenUser, ComplaintStatusUpdateDTO update) {
        // IDOR Isolation Scope
        Warden warden = wardenRepository.findByUser_UserId(wardenUser.getUserId())
                .orElseThrow(() -> new ResourceNotFoundException("Warden mapping not found"));
        
        List<Long> wardenBlockIds = blockWardenRepository.findByWardenId(warden.getWardenId()).stream()
                .map(a -> a.getBlock().getBlockId())
                .collect(Collectors.toList());
        
        if (!wardenBlockIds.contains(complaint.getBlock().getBlockId())) {
            throw new BadRequestException("Unauthorized: Complaint operates outside your assigned block.");
        }
        
        // Permanent Lockout after Escalation
        if (complaint.getStatus() == Complaint.ComplaintStatus.ESCALATED || complaint.getStatus() == Complaint.ComplaintStatus.CLOSED) {
            throw new BadRequestException("Complaint is locked. You no longer have editing privileges.");
        }

        if (targetStatus == Complaint.ComplaintStatus.RESOLVED) {
            if (update.getNote() == null || update.getNote().trim().isEmpty()) {
                throw new BadRequestException("Action taken note is required when resolving a complaint.");
            }
            complaint.setStatus(Complaint.ComplaintStatus.RESOLVED);
            complaint.setActionTaken(update.getNote());
            complaint.setResolvedBy(wardenUser);
            complaint.setResolvedAt(LocalDateTime.now());
            complaint.setStudentNoteRead(false);
            sendComplaintNotification(complaint, wardenUser,
                "Complaint #C" + String.format("%03d", complaint.getComplaintId()) + " Resolved",
                "Your complaint has been resolved by the warden. Action taken: " + update.getNote());
        } else if (targetStatus == Complaint.ComplaintStatus.ESCALATED) {
            if (update.getNote() == null || update.getNote().trim().isEmpty()) {
                throw new BadRequestException("Escalation note is required when escalating a complaint.");
            }
            complaint.setStatus(Complaint.ComplaintStatus.ESCALATED);
            complaint.setEscalationNote(update.getNote());
            complaint.setEscalatedBy(wardenUser);
            complaint.setEscalatedAt(LocalDateTime.now());
            complaint.setStudentNoteRead(false);
            sendComplaintNotification(complaint, wardenUser,
                "Complaint #C" + String.format("%03d", complaint.getComplaintId()) + " Escalated",
                "Your complaint has been escalated to admin for further action. Reason: " + update.getNote());
        } else if (targetStatus == Complaint.ComplaintStatus.UNDER_REVIEW) {
            complaint.setStatus(Complaint.ComplaintStatus.UNDER_REVIEW);
            complaint.setDelayReason(update.getNote());
            if (update.getNote() != null && !update.getNote().isBlank()) {
                complaint.setStudentNoteRead(false);
                sendComplaintNotification(complaint, wardenUser,
                    "Complaint #C" + String.format("%03d", complaint.getComplaintId()) + " Under Review",
                    "Your complaint is under review. Note from warden: " + update.getNote());
            }
        } else if (targetStatus == Complaint.ComplaintStatus.PENDING) {
            // Allows warden to retain pending status but update category/ETA
        } else {
            throw new BadRequestException("Invalid warden transition.");
        }
        
        if (update.getCategory() != null && !update.getCategory().trim().isEmpty()) {
            try {
                Complaint.ComplaintCategory newCat = Complaint.ComplaintCategory.valueOf(update.getCategory());
                if (complaint.getCategory() != newCat) {
                    complaint.setCategory(newCat);
                    update.setNote(update.getNote() != null ? update.getNote() + " [Category updated to " + newCat.name() + "]" : "[Category updated to " + newCat.name() + "]");
                }
            } catch (IllegalArgumentException e) {
                throw new BadRequestException("Invalid category for update.");
            }
        }
    }

    private void handleAdminAction(Complaint complaint, Complaint.ComplaintStatus targetStatus, User adminUser, ComplaintStatusUpdateDTO update) {
        if (complaint.getStatus() != Complaint.ComplaintStatus.ESCALATED) {
            throw new BadRequestException("Admin can only operate on ESCALATED tickets.");
        }

        if (targetStatus == Complaint.ComplaintStatus.RESOLVED) {
            if (update.getNote() == null || update.getNote().trim().isEmpty()) {
                throw new BadRequestException("Admin note is required to resolve a complaint.");
            }
            complaint.setStatus(Complaint.ComplaintStatus.RESOLVED);
            complaint.setAdminNote(update.getNote());
            complaint.setResolvedBy(adminUser);
            complaint.setResolvedAt(LocalDateTime.now());
            complaint.setStudentNoteRead(false);
            sendComplaintNotification(complaint, adminUser,
                "Complaint #C" + String.format("%03d", complaint.getComplaintId()) + " Resolved by Admin",
                "Your complaint has been resolved by the admin. Note: " + update.getNote());
        } else if (targetStatus == Complaint.ComplaintStatus.PENDING) {
            if (update.getNote() == null || update.getNote().trim().isEmpty()) {
                throw new BadRequestException("De-escalation note is required when returning a complaint to the warden.");
            }
            complaint.setStatus(Complaint.ComplaintStatus.PENDING);
            complaint.setAdminNote("DE-ESCALATED: " + update.getNote());
            complaint.setStudentNoteRead(false);
            sendComplaintNotification(complaint, adminUser,
                "Complaint #C" + String.format("%03d", complaint.getComplaintId()) + " Update",
                "Your complaint has been reviewed by admin and returned to the warden for action.");
        } else if (targetStatus == Complaint.ComplaintStatus.CLOSED) {
            if (update.getNote() == null || update.getNote().trim().isEmpty()) {
                throw new BadRequestException("Admin note is required to close a complaint and finish the repair.");
            }
            complaint.setStatus(Complaint.ComplaintStatus.CLOSED);
            complaint.setAdminNote(update.getNote());
            complaint.setClosedBy(adminUser);
            complaint.setClosedAt(LocalDateTime.now());
            complaint.setStudentNoteRead(false);
            sendComplaintNotification(complaint, adminUser,
                "Complaint #C" + String.format("%03d", complaint.getComplaintId()) + " Closed",
                "Your complaint has been closed. Admin note: " + update.getNote());
        } else {
            throw new BadRequestException("Invalid admin transition.");
        }
    }

    @Scheduled(cron = "0 0 * * * *") // Runs every hour
    @Transactional
    public void escalateOldComplaints() {
        LocalDateTime slaDeadline = LocalDateTime.now().minusHours(48);
        List<Complaint> neglected = complaintRepository.findPendingOlderThan(slaDeadline);
        
        for (Complaint c : neglected) {
            c.setStatus(Complaint.ComplaintStatus.ESCALATED);
            c.setEscalationNote("SYSTEM-AUTO: 48-Hour SLA Violated.");
            c.setEscalatedAt(LocalDateTime.now());
            complaintRepository.save(c);
            
            // Log history safely as system
            logHistory(c, "PENDING", "ESCALATED", null, "SLA Timeout");
        }
    }

    @Scheduled(cron = "0 0 2 * * SUN") // Sunday 2AM
    public void cleanupOldAttachments() {
        LocalDateTime expiration = LocalDateTime.now().minusYears(1);
        List<Complaint> ancientComplaints = complaintRepository.findClosedOlderThan(expiration);
        
        for (Complaint c : ancientComplaints) {
            if (c.getAttachmentPath() != null) {
                try {
                    Files.deleteIfExists(Paths.get(c.getAttachmentPath()));
                    log.info("Purged orphaned complaint file: {}", c.getAttachmentPath());
                } catch (IOException e) {
                    log.error("Failed to delete orphaned file: {}", c.getAttachmentPath());
                }
            }
        }
    }

    private String processAttachment(MultipartFile file) {
        if (file == null || file.isEmpty()) return null;
        
        if (file.getSize() > 2 * 1024 * 1024) {
            throw new BadRequestException("File size must strictly not exceed 2MB to prevent DoS.");
        }
        
        String mimeType = file.getContentType();
        if (mimeType == null || (!mimeType.equals("image/jpeg") && !mimeType.equals("image/png"))) {
            throw new BadRequestException("Only JPEG and PNG attachments are permitted.");
        }

        try {
            File uploadFolder = new File(uploadDir);
            if (!uploadFolder.exists()) uploadFolder.mkdirs();
            
            String filename = UUID.randomUUID() + ".jpg";  // sanitized — ignore original filename to prevent path traversal
            Path targetPath = Paths.get(uploadDir, filename);
            Files.copy(file.getInputStream(), targetPath);
            return targetPath.toString();
        } catch (IOException e) {
            log.error("File write failed", e);
            throw new RuntimeException("Image processing pipeline failure.");
        }
    }

    private void sendComplaintNotification(Complaint complaint, User actor, String title, String message) {
        if (complaint.getStudent() == null) return;
        try {
            notificationService.sendReminder(
                complaint.getStudent().getUser().getUserId(),
                title, message,
                actor.getUserId()
            );
        } catch (Exception e) {
            log.warn("Failed to send complaint notification: {}", e.getMessage());
        }
    }

    @Override
    @Transactional
    public void markComplaintNoteRead(Long complaintId, Long userId) {
        Complaint complaint = complaintRepository.findById(complaintId)
                .orElseThrow(() -> new ResourceNotFoundException("Complaint not found"));
        if (complaint.getStudent() != null &&
                complaint.getStudent().getUser().getUserId().equals(userId)) {
            complaint.setStudentNoteRead(true);
            complaintRepository.save(complaint);
        }
    }

    private void logHistory(Complaint complaint, String oldStatus, String newStatus, User user, String note) {
        if (user == null) return; // skip history for system-automated actions to avoid null FK violation
        ComplaintHistory history = ComplaintHistory.builder()
                .complaint(complaint)
                .oldStatus(oldStatus)
                .newStatus(newStatus)
                .changedBy(user)
                .changeNote(note)
                .build();
        historyRepository.save(history);
    }
    
    private ComplaintResponseDTO mapToDTO(Complaint c) {
        return ComplaintResponseDTO.builder()
                .complaintId(c.getComplaintId())
                .studentId(c.getStudent() != null ? c.getStudent().getUser().getUserId() : null)
                .studentName(c.getStudent() != null ? c.getStudent().getFullName() : "Deleted Student")
                .studentPhone(c.getStudent() != null ? c.getStudent().getPhone() : null)
                .blockId(c.getBlock().getBlockId())
                .blockName(c.getBlock().getBlockName())
                .roomId(c.getRoom() != null ? c.getRoom().getRoomId() : null)
                .roomNumber(c.getRoom() != null ? c.getRoom().getRoomNumber() : "Common Area")
                .category(c.getCategory().name())
                .description(c.getDescription())
                .status(c.getStatus().name())
                .isEmergency(c.getIsEmergency())
                .attachmentPath(c.getAttachmentPath())
                .expectedResolutionDate(c.getExpectedResolutionDate())
                .delayReason(c.getDelayReason())
                .reopenCount(c.getReopenCount())
                .version(c.getVersion())
                .actionTaken(c.getActionTaken())
                .escalationNote(c.getEscalationNote())
                .adminNote(c.getAdminNote())
                .createdAt(c.getCreatedAt())
                .resolvedAt(c.getResolvedAt())
                .resolvedBy(c.getResolvedBy() != null ? c.getResolvedBy().getUsername() : null)
                .escalatedAt(c.getEscalatedAt())
                .closedAt(c.getClosedAt())
                .studentNoteRead(c.getStudentNoteRead() != null ? c.getStudentNoteRead() : true)
                .build();
    }
}
