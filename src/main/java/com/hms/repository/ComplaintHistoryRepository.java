package com.hms.repository;

import com.hms.entity.ComplaintHistory;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ComplaintHistoryRepository extends JpaRepository<ComplaintHistory, Long> {

    // Useful for loading the audit history timeline in the Admin/Student UX
    List<ComplaintHistory> findByComplaint_ComplaintIdOrderByChangedAtDesc(Long complaintId);

}
