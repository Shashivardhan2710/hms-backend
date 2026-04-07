package com.hms.service.impl;

import com.hms.dto.PaymentResponseDTO;
import com.hms.dto.PaymentReviewRequest;
import com.hms.dto.PaymentSubmitRequest;
import com.hms.dto.RoomFeeConfigDTO;
import com.hms.entity.*;
import com.hms.exception.BadRequestException;
import com.hms.exception.ResourceNotFoundException;
import com.hms.repository.*;
import com.hms.service.PaymentService;
import com.hms.util.FileStorageUtil;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class PaymentServiceImpl implements PaymentService {

    private final PaymentRepository paymentRepository;
    private final RoomFeeConfigRepository feeConfigRepository;
    private final StudentRepository studentRepository;
    private final UserRepository userRepository;
    private final RoomAllocationRepository roomAllocationRepository;
    private final FileStorageUtil fileStorageUtil;

    @Override
    public RoomFeeConfigDTO getFeeConfigByCapacity(Integer capacity) {
        RoomFeeConfig config = feeConfigRepository.findByCapacity(capacity)
                .orElseThrow(() -> new ResourceNotFoundException("Fee config not found for capacity: " + capacity));
        return toFeeConfigDTO(config);
    }

    @Override
    @Transactional
    public PaymentResponseDTO submitPayment(Long userId, PaymentSubmitRequest request, MultipartFile screenshot) {
        log.info("Submitting payment for user ID: {}", userId);

        // 1. Get student
        Student student = studentRepository.findByUser_UserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found"));

        // 2. Student must have active room allocation
        RoomAllocation allocation = roomAllocationRepository
                .findActiveAllocationByStudentId(student.getStudentId())
                .orElseThrow(() -> new BadRequestException("You must be allocated a room before making payments"));

        Room room = allocation.getRoom();

        // 3. Block if student already has a PENDING payment
        if (paymentRepository.existsByStudent_StudentIdAndStatus(student.getStudentId(), Payment.PaymentStatus.PENDING)) {
            throw new BadRequestException("You already have a pending payment awaiting review. Please wait for admin approval before submitting a new payment.");
        }

        // 4. Check UTR usage limits (max 3 attempts including rejected)
        String utrNumber = request.getUtrNumber().trim();
        if (utrNumber.isEmpty()) {
            throw new BadRequestException("UTR number cannot be empty.");
        }

        long rejectedCount = paymentRepository.findByStudent_StudentIdOrderByCreatedAtDesc(student.getStudentId())
                 .stream()
                 .filter(p -> p.getUtrNumber().startsWith(utrNumber + "-REJECTED-"))
                 .count();

        if (rejectedCount >= 3) {
            throw new BadRequestException("This UTR number has reached the maximum allowed submission limit (3 attempts).");
        }

        if (paymentRepository.existsByUtrNumber(utrNumber)) {
            throw new BadRequestException("This UTR number is currently under review or has already been approved.");
        }

        // 5. Validate payment date (not more than 7 days in the past, and not in the future)
        if (request.getPaymentDate().isAfter(LocalDate.now())) {
            throw new BadRequestException("Payment date cannot be in the future.");
        }
        if (request.getPaymentDate().isBefore(LocalDate.now().minusDays(7))) {
            throw new BadRequestException("Payment date cannot be more than 7 days in the past.");
        }

        // 6. Get fee config from room
        RoomFeeConfig feeConfig = room.getFeeConfig();
        if (feeConfig == null) {
            throw new BadRequestException("Fee configuration not found for your room. Please contact admin.");
        }

        BigDecimal monthlyFee = feeConfig.getMonthlyFee();
        BigDecimal dailyFee = feeConfig.getDailyFee(); // already ceiling-rounded integer from DB

        // 7. Determine if partial
        boolean isPartial = request.getAmount().compareTo(monthlyFee) < 0;
        if (request.getAmount().compareTo(BigDecimal.valueOf(500)) < 0) {
            throw new BadRequestException("Minimum payment amount must be at least ₹500 to prevent system spam.");
        }
        if (isPartial && (request.getPartialReason() == null || request.getPartialReason().isBlank())) {
            throw new BadRequestException(
                "Please provide a reason for partial payment. (Note: The monthly fee for your room type is currently strictly evaluated at ₹" 
                + monthlyFee.toPlainString() + 
                ". If your dashboard shows a lower amount, the Hostel Administration has updated the rent structure since you logged in)."
            );
        }

        // 8. Calculate days covered using the "Month + Extra Days" Clock Logic
        BigDecimal amount = request.getAmount();
        
        // Calculate full months
        BigDecimal[] monthDivAndRem = amount.divideAndRemainder(monthlyFee);
        int monthsCovered = monthDivAndRem[0].intValue();
        BigDecimal remainingAmount = monthDivAndRem[1];
        
        // Calculate remaining days from the leftover amount effortlessly absorbing fractions
        int extraDays = 0;
        if (remainingAmount.compareTo(BigDecimal.ZERO) > 0) {
            extraDays = remainingAmount.divide(dailyFee, 0, RoundingMode.HALF_UP).intValue();
        }
        
        // Total timeline expansion
        int daysCovered = (monthsCovered * 30) + extraDays;

        // 10. Calculate period_from from last APPROVED payment
        LocalDate periodFrom;
        List<Payment> approvedPayments = paymentRepository
                .findApprovedPaymentsByStudentOrderByPeriodToDesc(student.getStudentId());

        if (approvedPayments.isEmpty()) {
            // First payment — starts exactly from physical allocation date
            periodFrom = allocation.getStartDate();
        } else {
            periodFrom = approvedPayments.get(0).getPeriodTo().plusDays(1);
        }

        LocalDate periodTo = periodFrom.plusDays(daysCovered - 1);
        boolean isAdvance = periodFrom.isAfter(LocalDate.now());

        // 11. Validate payment method enum safely
        Payment.PaymentMethod paymentMethod;
        try {
            paymentMethod = Payment.PaymentMethod.valueOf(request.getPaymentMethod().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new BadRequestException("Invalid payment method. Must be UPI, BANK_TRANSFER, or CASH.");
        }

        // 12. Store screenshot
        String screenshotPath = null;
        if (screenshot != null && !screenshot.isEmpty()) {
            if (screenshot.getSize() > 2 * 1024 * 1024) {
                throw new BadRequestException("Screenshot file size must be strictly less than 2MB.");
            }
            String contentType = screenshot.getContentType();
            if (contentType == null || !contentType.startsWith("image/")) {
                throw new BadRequestException("Screenshot must be an image file (JPG, PNG, etc.).");
            }
            screenshotPath = fileStorageUtil.storeFile(screenshot, "payments");
        }

        // 13. Build and save payment
        Payment payment = new Payment();
        payment.setStudent(student);
        payment.setRoom(room);
        payment.setAmount(request.getAmount());
        payment.setMonthlyFeeSnapshot(monthlyFee);
        payment.setDailyFeeSnapshot(dailyFee);
        payment.setDaysCovered(daysCovered);
        payment.setIsPartial(isPartial);
        payment.setPartialReason(isPartial ? request.getPartialReason() : null);
        payment.setPeriodFrom(periodFrom);
        payment.setPeriodTo(periodTo);
        payment.setIsAdvance(isAdvance);
        payment.setPaymentMethod(paymentMethod);
        payment.setUtrNumber(utrNumber);
        payment.setPaymentDate(request.getPaymentDate());
        payment.setScreenshotPath(screenshotPath);
        payment.setStatus(Payment.PaymentStatus.PENDING);

        payment = paymentRepository.save(payment);
        log.info("Payment submitted successfully. Payment ID: {}", payment.getPaymentId());

        return toResponseDTO(payment);
    }

    @Override
    public List<PaymentResponseDTO> getStudentPaymentHistory(Long userId) {
        Student student = studentRepository.findByUser_UserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found"));
        return paymentRepository
                .findByStudent_StudentIdOrderByCreatedAtDesc(student.getStudentId())
                .stream().map(this::toResponseDTO).collect(Collectors.toList());
    }

    @Override
    public List<PaymentResponseDTO> getAllPendingPayments() {
        return paymentRepository
                .findByStatusOrderByCreatedAtAsc(Payment.PaymentStatus.PENDING)
                .stream().map(this::toResponseDTO).collect(Collectors.toList());
    }

    @Override
    public List<PaymentResponseDTO> getAllPayments() {
        return paymentRepository.findAllOrderByCreatedAtDesc()
                .stream().map(this::toResponseDTO).collect(Collectors.toList());
    }

    @Override
    @Transactional
    public PaymentResponseDTO reviewPayment(Long paymentId, Long adminUserId, PaymentReviewRequest request) {
        log.info("Admin {} reviewing payment {}", adminUserId, paymentId);

        Payment payment = paymentRepository.findById(paymentId)
                .orElseThrow(() -> new ResourceNotFoundException("Payment not found"));

        if (payment.getStatus() != Payment.PaymentStatus.PENDING) {
            throw new BadRequestException("Only PENDING payments can be reviewed.");
        }

        Payment.PaymentStatus newStatus;
        try {
            newStatus = Payment.PaymentStatus.valueOf(request.getStatus().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new BadRequestException("Invalid status. Must be APPROVED or REJECTED.");
        }

        // Only APPROVED or REJECTED are valid review outcomes
        if (newStatus != Payment.PaymentStatus.APPROVED && newStatus != Payment.PaymentStatus.REJECTED) {
            throw new BadRequestException("Invalid status. Must be APPROVED or REJECTED.");
        }
        
        if (newStatus == Payment.PaymentStatus.APPROVED) {
            // PREVENT ASYNC ROOM UPGRADE THEFT
            // Did they change rooms while this was pending?
            RoomAllocation activeAllocation = roomAllocationRepository
                    .findActiveAllocationByStudentId(payment.getStudent().getStudentId())
                    .orElse(null);
                    
            if (activeAllocation != null && !payment.getRoom().getRoomId().equals(activeAllocation.getRoom().getRoomId())) {
                Room newRoom = activeAllocation.getRoom();
                RoomFeeConfig newFeeConfig = newRoom.getFeeConfig();
                if (newFeeConfig != null && newFeeConfig.getDailyFee().compareTo(BigDecimal.ZERO) > 0) {
                    BigDecimal submittedCash = payment.getAmount();
                    BigDecimal newDailyFee = newFeeConfig.getDailyFee();
                    
                    int newlyCalculatedDays = submittedCash.divide(newDailyFee, 0, RoundingMode.HALF_UP).intValue();
                    
                    payment.setRoom(newRoom); 
                    payment.setDailyFeeSnapshot(newDailyFee);
                    payment.setMonthlyFeeSnapshot(newFeeConfig.getMonthlyFee());
                    payment.setDaysCovered(newlyCalculatedDays);
                    payment.setPeriodTo(payment.getPeriodFrom().plusDays(newlyCalculatedDays - 1));
                    log.info("Async Room Upgrade intercepted. Payment adjusted to {} days based on new room rate.", newlyCalculatedDays);
                }
            }
        }

        if (newStatus == Payment.PaymentStatus.REJECTED &&
                (request.getRejectionReason() == null || request.getRejectionReason().isBlank())) {
            throw new BadRequestException("Rejection reason is required when rejecting a payment.");
        }

        User admin = userRepository.findById(adminUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Admin not found"));

        // Verify the reviewer is actually an admin
        if (admin.getRole() != User.Role.ADMIN) {
            throw new BadRequestException("Only admins can review payments.");
        }

        payment.setStatus(newStatus);
        payment.setReviewedBy(admin);
        payment.setReviewedAt(LocalDateTime.now());
        if (newStatus == Payment.PaymentStatus.REJECTED) {
            payment.setRejectionReason(request.getRejectionReason());
            // Free the original UTR so the student can submit a corrected payment utilizing the same valid transfer token
            payment.setUtrNumber(payment.getUtrNumber() + "-REJECTED-" + System.currentTimeMillis());
        }

        payment = paymentRepository.save(payment);
        log.info("Payment {} {} by admin {}", paymentId, newStatus, adminUserId);

        return toResponseDTO(payment);
    }

    // ── Mappers ──────────────────────────────────────────────────────────────

    private RoomFeeConfigDTO toFeeConfigDTO(RoomFeeConfig c) {
        return new RoomFeeConfigDTO(c.getConfigId(), c.getCapacity(), c.getSharingType(),
                c.getMonthlyFee(), c.getDailyFee());
    }

    private PaymentResponseDTO toResponseDTO(Payment p) {
        PaymentResponseDTO dto = new PaymentResponseDTO();
        dto.setPaymentId(p.getPaymentId());
        dto.setStudentId(p.getStudent().getStudentId());
        if (p.getStudent().getUser() != null) {
            dto.setStudentUserId(p.getStudent().getUser().getUserId());
        }
        dto.setStudentName(p.getStudent().getFullName());
        dto.setRoomNumber(p.getRoom().getRoomNumber());
        dto.setBlockName(p.getRoom().getBlock().getBlockName());
        dto.setAmount(p.getAmount());
        dto.setMonthlyFeeSnapshot(p.getMonthlyFeeSnapshot());
        dto.setDailyFeeSnapshot(p.getDailyFeeSnapshot());
        dto.setDaysCovered(p.getDaysCovered());
        dto.setIsPartial(p.getIsPartial());
        dto.setPartialReason(p.getPartialReason());
        dto.setPeriodFrom(p.getPeriodFrom());
        dto.setPeriodTo(p.getPeriodTo());
        dto.setIsAdvance(p.getIsAdvance());
        dto.setPaymentMethod(p.getPaymentMethod().name());
        dto.setUtrNumber(p.getUtrNumber());
        dto.setPaymentDate(p.getPaymentDate());
        dto.setScreenshotPath(p.getScreenshotPath());
        dto.setStatus(p.getStatus().name());
        dto.setRejectionReason(p.getRejectionReason());
        dto.setReviewedBy(p.getReviewedBy() != null ? p.getReviewedBy().getUsername() : null);
        dto.setReviewedAt(p.getReviewedAt());
        dto.setCreatedAt(p.getCreatedAt());
        return dto;
    }
}
