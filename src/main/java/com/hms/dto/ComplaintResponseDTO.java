package com.hms.dto;

import lombok.Builder;
import lombok.Data;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@Builder
public class ComplaintResponseDTO {
    private Long complaintId;
    
    // User/Location Context
    private Long studentId;
    private String studentName;
    private String studentPhone;
    private Long blockId;
    private String blockName;
    private Long roomId;
    private String roomNumber;
    
    // Core details
    private String category;
    private String description;
    private String status;
    private Boolean isEmergency;
    private String attachmentPath;
    
    // Workflow tracking
    private LocalDate expectedResolutionDate;
    private String delayReason;
    private Integer reopenCount;
    private Integer version;
    
    // Resolution Audit
    private String actionTaken;
    private LocalDateTime resolvedAt;
    private String resolvedBy; // Name of Warden
    
    private LocalDateTime escalatedAt;
    private String escalatedBy;
    private String escalationNote;
    
    private LocalDateTime closedAt;
    private String closedBy;
    private String adminNote;
    
    private LocalDateTime createdAt;
    private Boolean studentNoteRead;
}
