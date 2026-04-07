package com.hms.repository;

import com.hms.entity.Student;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface StudentRepository extends JpaRepository<Student, Long> {
    Optional<Student> findByUser_UserId(Long userId);

    List<Student> findByIsActiveFalseOrderByCreatedAtDesc();

    @Query("SELECT s FROM Student s WHERE s.isActive = true AND s.studentId NOT IN " +
           "(SELECT ra.student.studentId FROM RoomAllocation ra WHERE ra.endDate IS NULL)")
    List<Student> findStudentsWithoutActiveRoom();

    @Query("SELECT s FROM Student s WHERE s.isActive = true AND s.gender = :gender AND s.studentId NOT IN " +
           "(SELECT ra.student.studentId FROM RoomAllocation ra WHERE ra.endDate IS NULL)")
    List<Student> findStudentsWithoutActiveRoomByGender(Student.Gender gender);
}
