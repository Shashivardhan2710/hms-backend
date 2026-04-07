package com.hms.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class PaymentResponseDTO {
    private Long paymentId;

    // Student info (for admin view)
    private Long studentId;
    private Long studentUserId;
    private String studentName;
    private String roomNumber;
    private String blockName;

    // Payment details
    private BigDecimal amount;
    private BigDecimal monthlyFeeSnapshot;
    private BigDecimal dailyFeeSnapshot;
    private Integer daysCovered;
    private Boolean isPartial;
    private String partialReason;
    private LocalDate periodFrom;
    private LocalDate periodTo;
    private Boolean isAdvance;
    private String paymentMethod;
    private String utrNumber;
    private LocalDate paymentDate;
    private String screenshotPath;

    // Status
    private String status;
    private String rejectionReason;
    private String reviewedBy;
    private LocalDateTime reviewedAt;
    private LocalDateTime createdAt;
}
