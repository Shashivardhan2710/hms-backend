package com.hms.repository;

import com.hms.entity.RoomFeeConfigHistory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface RoomFeeConfigHistoryRepository extends JpaRepository<RoomFeeConfigHistory, Long> {
    List<RoomFeeConfigHistory> findByConfig_ConfigIdOrderByChangedAtDesc(Long configId);
}
