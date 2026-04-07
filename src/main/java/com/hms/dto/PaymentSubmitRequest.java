package com.hms.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDate;

@Data
public class PaymentSubmitRequest {

    @NotNull(message = "Amount is required")
    @Positive(message = "Amount must be greater than zero")
    private BigDecimal amount;

    @NotBlank(message = "Payment method is required")
    private String paymentMethod;   // UPI, BANK_TRANSFER, CASH

    @NotBlank(message = "UTR number is required")
    private String utrNumber;

    @NotNull(message = "Payment date is required")
    private LocalDate paymentDate;

    // Required only if amount < monthly fee (partial payment)
    private String partialReason;
}
