package com.hms.repository;

import com.hms.entity.Payment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface PaymentRepository extends JpaRepository<Payment, Long> {

    // Student payment history — newest first
    List<Payment> findByStudent_StudentIdOrderByCreatedAtDesc(Long studentId);

    // All pending payments for admin review
    List<Payment> findByStatusOrderByCreatedAtAsc(Payment.PaymentStatus status);

    // Check if student already has a pending payment (block duplicate submissions)
    boolean existsByStudent_StudentIdAndStatus(Long studentId, Payment.PaymentStatus status);

    // Check UTR uniqueness before saving
    boolean existsByUtrNumber(String utrNumber);

    // Get last approved payment for a student (to calculate next period_from)
    @Query("SELECT p FROM Payment p WHERE p.student.studentId = :studentId AND p.status = com.hms.entity.Payment.PaymentStatus.APPROVED ORDER BY p.periodTo DESC")
    List<Payment> findApprovedPaymentsByStudentOrderByPeriodToDesc(@Param("studentId") Long studentId);

    // All payments for admin summary (all students)
    @Query("SELECT p FROM Payment p ORDER BY p.createdAt DESC")
    List<Payment> findAllOrderByCreatedAtDesc();
}
