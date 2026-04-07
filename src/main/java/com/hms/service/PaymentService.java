package com.hms.service;

import com.hms.dto.PaymentResponseDTO;
import com.hms.dto.PaymentReviewRequest;
import com.hms.dto.PaymentSubmitRequest;
import com.hms.dto.RoomFeeConfigDTO;
import org.springframework.web.multipart.MultipartFile;
import java.util.List;

public interface PaymentService {
    RoomFeeConfigDTO getFeeConfigByCapacity(Integer capacity);
    PaymentResponseDTO submitPayment(Long userId, PaymentSubmitRequest request, MultipartFile screenshot);
    List<PaymentResponseDTO> getStudentPaymentHistory(Long userId);
    List<PaymentResponseDTO> getAllPendingPayments();
    List<PaymentResponseDTO> getAllPayments();
    PaymentResponseDTO reviewPayment(Long paymentId, Long adminUserId, PaymentReviewRequest request);
}
