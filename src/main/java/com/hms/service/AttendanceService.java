package com.hms.service;

import com.hms.dto.AttendanceMarkRequest;
import com.hms.dto.AttendanceOverrideRequest;
import com.hms.dto.AttendanceRecordDTO;
import com.hms.dto.AttendanceSummaryDTO;

import java.time.LocalDate;
import java.util.List;

public interface AttendanceService {

    // Student marks attendance
    AttendanceRecordDTO markAttendance(Long userId, AttendanceMarkRequest request, String clientIp);

    // Student checks if already marked today + summary stats
    AttendanceSummaryDTO getStudentSummary(Long userId);

    // Student's own attendance history
    List<AttendanceRecordDTO> getStudentHistory(Long userId, LocalDate dateFrom, LocalDate dateTo);

    // Warden/Admin override attendance (11 PM - 12 AM window for warden)
    AttendanceRecordDTO overrideAttendance(Long studentId, LocalDate date, Long wardenUserId, AttendanceOverrideRequest request);

    // Warden/Admin search with all optional filters
    List<AttendanceRecordDTO> searchAttendance(
            Long requestingUserId,
            String role,
            String roomNumber,
            String name,
            LocalDate dateFrom,
            LocalDate dateTo
    );
}
