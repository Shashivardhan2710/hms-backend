package com.hms.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "COMPLAINT")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Complaint {

    public enum ComplaintCategory {
        FURNITURE, ELECTRICAL, PLUMBING, CLEANING, INTERNET, OTHER
    }

    public enum ComplaintStatus {
        PENDING, UNDER_REVIEW, RESOLVED, ESCALATED, CLOSED
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "complaint_id")
    private Long complaintId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "student_id")
    private Student student;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "block_id", nullable = false)
    private Block block;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "room_id")
    private Room room;

    @Enumerated(EnumType.STRING)
    @Column(name = "category", nullable = false)
    private ComplaintCategory category;

    @Column(name = "description", columnDefinition = "TEXT", nullable = false)
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false)
    private ComplaintStatus status;

    @Column(name = "is_emergency")
    private Boolean isEmergency;

    @Column(name = "expected_resolution_date")
    private LocalDate expectedResolutionDate;

    @Column(name = "delay_reason", length = 500)
    private String delayReason;

    @Column(name = "reopen_count")
    private Integer reopenCount;

    @Version
    @Column(name = "version")
    private Integer version;

    @Column(name = "attachment_path")
    private String attachmentPath;

    @Column(name = "action_taken", length = 500)
    private String actionTaken;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "resolved_by")
    private User resolvedBy;

    @Column(name = "resolved_at")
    private LocalDateTime resolvedAt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "escalated_by")
    private User escalatedBy;

    @Column(name = "escalated_at")
    private LocalDateTime escalatedAt;

    @Column(name = "escalation_note", length = 500)
    private String escalationNote;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "closed_by")
    private User closedBy;

    @Column(name = "closed_at")
    private LocalDateTime closedAt;

    @Column(name = "admin_note", length = 500)
    private String adminNote;

    @Builder.Default
    @Column(name = "student_note_read")
    private Boolean studentNoteRead = true;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;
}
