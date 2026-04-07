package com.hms.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class PaymentReviewRequest {

    @NotBlank(message = "Status is required")
    private String status;          // APPROVED or REJECTED

    // Required only when status = REJECTED
    private String rejectionReason;
}
