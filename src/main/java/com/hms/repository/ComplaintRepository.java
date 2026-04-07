package com.hms.repository;

import com.hms.entity.Complaint;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

public interface ComplaintRepository extends JpaRepository<Complaint, Long> {

    // 1. Warden Scope: Fetch complaints for all assigned blocks
    List<Complaint> findByBlock_BlockIdInOrderByCreatedAtDesc(List<Long> blockIds);
    
    // Original single block method (keeping for safety if needed, or deprecated)
    List<Complaint> findByBlock_BlockIdOrderByCreatedAtDesc(Long blockId);

    // 2. Student Scope: Fetch personal complaints
    List<Complaint> findByStudent_User_UserIdOrderByCreatedAtDesc(Long userId);

    // 3. Admin Scope: Fetch escalated system-wide tickets
    List<Complaint> findByStatusOrderByCreatedAtDesc(Complaint.ComplaintStatus status);

    // 4. Rate Limiter: Count student's active complaints (Anti-Spam)
    long countByStudent_User_UserIdAndStatusIn(Long userId, List<Complaint.ComplaintStatus> statuses);

    // 5. Pre-Check Duplicates: Find active tickets in a specific room
    List<Complaint> findByRoom_RoomIdAndStatusIn(Long roomId, List<Complaint.ComplaintStatus> statuses);

    // 5b. Pre-Check Duplicates: Find active common-area tickets in a block (room is null)
    List<Complaint> findByBlock_BlockIdAndRoomIsNullAndStatusIn(Long blockId, List<Complaint.ComplaintStatus> statuses);

    // 6. Cron Job SLA bypass logic: Find old unattended tickets
    @Query("SELECT c FROM Complaint c WHERE c.status = com.hms.entity.Complaint.ComplaintStatus.PENDING AND c.createdAt < :slaDeadline")
    List<Complaint> findPendingOlderThan(@Param("slaDeadline") LocalDateTime slaDeadline);
    
    // 7. Storage Cleanup Cron Job: Find ancient closed issues
    @Query("SELECT c FROM Complaint c WHERE c.status = com.hms.entity.Complaint.ComplaintStatus.CLOSED AND c.closedAt < :expirationDate")
    List<Complaint> findClosedOlderThan(@Param("expirationDate") LocalDateTime expirationDate);

}
