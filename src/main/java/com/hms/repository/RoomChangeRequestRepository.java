package com.hms.repository;

import com.hms.entity.RoomChangeRequest;
import com.hms.entity.RoomChangeStatus;
import com.hms.entity.Student;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface RoomChangeRequestRepository extends JpaRepository<RoomChangeRequest, Long> {
    List<RoomChangeRequest> findByStudentOrderByRequestDateDesc(Student student);
    List<RoomChangeRequest> findByCurrentRoom_Block_BlockIdOrderByRequestDateDesc(Long blockId);
    List<RoomChangeRequest> findByStatus(RoomChangeStatus status);
}
