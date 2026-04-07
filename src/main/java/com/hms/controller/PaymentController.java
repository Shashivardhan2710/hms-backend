package com.hms.controller;

import com.hms.dto.ApiResponse;
import com.hms.dto.PaymentResponseDTO;
import com.hms.dto.PaymentReviewRequest;
import com.hms.dto.PaymentSubmitRequest;
import com.hms.dto.RoomFeeConfigDTO;
import com.hms.service.PaymentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import java.util.List;

@RestController
@RequiredArgsConstructor
public class PaymentController {

    private final PaymentService paymentService;

    // ── Fee Config ────────────────────────────────────────────────────────────

    // GET /api/fee-config/{capacity} — Add Room form auto-fill
    @GetMapping("/api/fee-config/{capacity}")
    public ResponseEntity<ApiResponse<RoomFeeConfigDTO>> getFeeConfig(@PathVariable Integer capacity) {
        return ResponseEntity.ok(ApiResponse.success("Fee config fetched", paymentService.getFeeConfigByCapacity(capacity)));
    }

    // ── Student Endpoints ─────────────────────────────────────────────────────

    // POST /api/payments/submit/{userId}
    @PostMapping("/api/payments/submit/{userId}")
    public ResponseEntity<ApiResponse<PaymentResponseDTO>> submitPayment(
            @PathVariable Long userId,
            @Valid @ModelAttribute PaymentSubmitRequest request,
            @RequestParam(value = "screenshot", required = false) MultipartFile screenshot) {
        return ResponseEntity.ok(ApiResponse.success("Payment submitted successfully",
                paymentService.submitPayment(userId, request, screenshot)));
    }

    // GET /api/payments/history/{userId}
    @GetMapping("/api/payments/history/{userId}")
    public ResponseEntity<ApiResponse<List<PaymentResponseDTO>>> getPaymentHistory(@PathVariable Long userId) {
        return ResponseEntity.ok(ApiResponse.success("Payment history fetched",
                paymentService.getStudentPaymentHistory(userId)));
    }

    // ── Admin Endpoints ───────────────────────────────────────────────────────

    // GET /api/admin/payments/pending
    @GetMapping("/api/admin/payments/pending")
    public ResponseEntity<ApiResponse<List<PaymentResponseDTO>>> getPendingPayments() {
        return ResponseEntity.ok(ApiResponse.success("Pending payments fetched",
                paymentService.getAllPendingPayments()));
    }

    // GET /api/admin/payments/all
    @GetMapping("/api/admin/payments/all")
    public ResponseEntity<ApiResponse<List<PaymentResponseDTO>>> getAllPayments() {
        return ResponseEntity.ok(ApiResponse.success("All payments fetched",
                paymentService.getAllPayments()));
    }

    // PUT /api/admin/payments/review/{paymentId}?adminUserId=1
    @PutMapping("/api/admin/payments/review/{paymentId}")
    public ResponseEntity<ApiResponse<PaymentResponseDTO>> reviewPayment(
            @PathVariable Long paymentId,
            @RequestParam Long adminUserId,
            @Valid @RequestBody PaymentReviewRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Payment reviewed",
                paymentService.reviewPayment(paymentId, adminUserId, request)));
    }
}
