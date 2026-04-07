package com.hms.repository;

import com.hms.entity.WardenApplication;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface WardenApplicationRepository extends JpaRepository<WardenApplication, Long> {
    List<WardenApplication> findByStatus(WardenApplication.Status status);

    @Query("SELECT COUNT(w) FROM WardenApplication w WHERE w.status = 'PENDING'")
    long countByStatusPending();

    @Query("SELECT w FROM WardenApplication w ORDER BY CASE WHEN w.status = 'PENDING' THEN 1 ELSE 2 END ASC, w.reviewedAt DESC")
    List<WardenApplication> findAllOrdered();
}
