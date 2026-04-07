package com.hms.repository;

import com.hms.entity.RoomFeeConfig;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.Optional;

@Repository
public interface RoomFeeConfigRepository extends JpaRepository<RoomFeeConfig, Long> {
    Optional<RoomFeeConfig> findByCapacity(Integer capacity);
}
