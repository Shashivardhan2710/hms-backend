package com.hms.controller;

import com.hms.dto.ApiResponse;
import com.hms.dto.AttendanceMarkRequest;
import com.hms.dto.AttendanceRecordDTO;
import com.hms.dto.AttendanceSummaryDTO;
import com.hms.service.AttendanceService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/attendance")
@RequiredArgsConstructor
public class AttendanceController {

    private final AttendanceService attendanceService;

    // Student marks attendance
    @PostMapping("/mark/{userId}")
    public ResponseEntity<ApiResponse<AttendanceRecordDTO>> markAttendance(
            @PathVariable Long userId,
            @Valid @RequestBody AttendanceMarkRequest request,
            HttpServletRequest httpRequest) {

        // Get real client IP (handles proxies)
        String clientIp = httpRequest.getHeader("X-Forwarded-For");
        if (clientIp == null || clientIp.isBlank()) {
            clientIp = httpRequest.getRemoteAddr();
        }

        AttendanceRecordDTO record = attendanceService.markAttendance(userId, request, clientIp);
        return ResponseEntity.ok(ApiResponse.success("Attendance marked successfully", record));
    }

    // Student checks today's status + summary
    @GetMapping("/summary/{userId}")
    public ResponseEntity<ApiResponse<AttendanceSummaryDTO>> getStudentSummary(
            @PathVariable Long userId) {
        return ResponseEntity.ok(ApiResponse.success("Summary fetched",
                attendanceService.getStudentSummary(userId)));
    }

    // Student's own attendance history
    @GetMapping("/my/{userId}")
    public ResponseEntity<ApiResponse<List<AttendanceRecordDTO>>> getStudentHistory(
            @PathVariable Long userId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dateFrom,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dateTo) {
        return ResponseEntity.ok(ApiResponse.success("History fetched",
                attendanceService.getStudentHistory(userId, dateFrom, dateTo)));
    }

    // Warden/Admin search with all optional filters
    @GetMapping("/report")
    public ResponseEntity<ApiResponse<List<AttendanceRecordDTO>>> searchAttendance(
            @RequestParam Long userId,
            @RequestParam String role,
            @RequestParam(required = false) String roomNumber,
            @RequestParam(required = false) String name,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dateFrom,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dateTo) {

        return ResponseEntity.ok(ApiResponse.success("Attendance report fetched",
                attendanceService.searchAttendance(userId, role, roomNumber, name, dateFrom, dateTo)));
    }

    // Warden/Admin override attendance
    @PutMapping("/override/{studentId}/{date}")
    public ResponseEntity<ApiResponse<AttendanceRecordDTO>> overrideAttendance(
            @PathVariable Long studentId,
            @PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam Long wardenUserId,
            @jakarta.validation.Valid @RequestBody com.hms.dto.AttendanceOverrideRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Attendance overridden",
                attendanceService.overrideAttendance(studentId, date, wardenUserId, request)));
    }
}
