package com.hms.repository;

import com.hms.entity.Attendance;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface AttendanceRepository extends JpaRepository<Attendance, Long> {

    // Check if student already marked today
    boolean existsByStudent_StudentIdAndDate(Long studentId, LocalDate date);

    // Get student's own attendance record for a date
    Optional<Attendance> findByStudent_StudentIdAndDate(Long studentId, LocalDate date);

    // Student's own history (all dates)
    List<Attendance> findByStudent_StudentIdOrderByDateDesc(Long studentId);

    // Student's history in a date range
    List<Attendance> findByStudent_StudentIdAndDateBetweenOrderByDateDesc(
            Long studentId, LocalDate dateFrom, LocalDate dateTo);

    // Count present days for a student (for % calculation)
    long countByStudent_StudentId(Long studentId);

    // All attendance for a specific date (for warden/admin today view)
    List<Attendance> findByDateOrderByStudent_FullNameAsc(LocalDate date);

    // Dynamic search: room + name + date range + block scope
    @Query("""
        SELECT a FROM Attendance a
        JOIN a.student s
        JOIN RoomAllocation ra ON ra.student.studentId = s.studentId AND ra.endDate IS NULL
        JOIN ra.room r
        JOIN r.block b
        WHERE (:blockIds IS NULL OR b.blockId IN :blockIds)
        AND (:roomNumber IS NULL OR r.roomNumber = :roomNumber)
        AND (:name IS NULL OR LOWER(s.fullName) LIKE LOWER(CONCAT('%', :name, '%')))
        AND (:dateFrom IS NULL OR a.date >= :dateFrom)
        AND (:dateTo IS NULL OR a.date <= :dateTo)
        ORDER BY a.date DESC, s.fullName ASC
        """)
    List<Attendance> searchAttendance(
            @Param("blockIds") List<Long> blockIds,
            @Param("roomNumber") String roomNumber,
            @Param("name") String name,
            @Param("dateFrom") LocalDate dateFrom,
            @Param("dateTo") LocalDate dateTo
    );

    // All students who marked attendance on a specific date in given blocks
    @Query("""
        SELECT a FROM Attendance a
        JOIN a.student s
        JOIN RoomAllocation ra ON ra.student.studentId = s.studentId AND ra.endDate IS NULL
        JOIN ra.room r
        JOIN r.block b
        WHERE b.blockId IN :blockIds AND a.date = :date
        ORDER BY s.fullName ASC
        """)
    List<Attendance> findPresentStudentsByBlocksAndDate(
            @Param("blockIds") List<Long> blockIds,
            @Param("date") LocalDate date
    );
}
