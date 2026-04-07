package com.hms.repository;

import com.hms.entity.RoomAllocation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.util.Optional;
import java.util.List;

@Repository
public interface RoomAllocationRepository extends JpaRepository<RoomAllocation, Long> {
    
    @Query("SELECT ra FROM RoomAllocation ra WHERE ra.student.studentId = :studentId AND ra.endDate IS NULL")
    Optional<RoomAllocation> findActiveAllocationByStudentId(@Param("studentId") Long studentId);
    
    @Query("SELECT COUNT(ra) FROM RoomAllocation ra WHERE ra.room.block.blockId = :blockId AND ra.endDate IS NULL")
    long countActiveAllocationsByBlockId(@Param("blockId") Long blockId);
    
    @Query("SELECT COUNT(ra) FROM RoomAllocation ra WHERE ra.endDate IS NULL")
    long countAllActiveAllocations();
    
    @Query("SELECT ra.student FROM RoomAllocation ra WHERE ra.room.roomId = :roomId AND ra.endDate IS NULL")
    List<com.hms.entity.Student> findActiveStudentsByRoomId(@Param("roomId") Long roomId);

    @Query("SELECT ra FROM RoomAllocation ra WHERE ra.room.block.blockId = :blockId AND ra.endDate IS NULL")
    List<RoomAllocation> findActiveAllocationsByBlockId(@Param("blockId") Long blockId);

    @Query("SELECT ra FROM RoomAllocation ra WHERE ra.endDate IS NULL")
    List<RoomAllocation> findAllActiveAllocations();
}

