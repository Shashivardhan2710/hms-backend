package com.hms.repository;

import com.hms.entity.Room;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface RoomRepository extends JpaRepository<Room, Long> {
    
    List<Room> findByBlock_BlockId(Long blockId);
    
    long countByBlock_BlockId(Long blockId);
    
    boolean existsByBlock_BlockIdAndRoomNumber(Long blockId, String roomNumber);
    
    @Query("SELECT COUNT(ra) FROM RoomAllocation ra WHERE ra.room.roomId = :roomId AND ra.endDate IS NULL")
    long countCurrentOccupancy(@Param("roomId") Long roomId);
    
    @Query("SELECT r FROM Room r WHERE r.capacity > (SELECT COUNT(ra) FROM RoomAllocation ra WHERE ra.room = r AND ra.endDate IS NULL) ORDER BY r.block.blockName, r.roomNumber")
    List<Room> findAvailableRooms();
}
