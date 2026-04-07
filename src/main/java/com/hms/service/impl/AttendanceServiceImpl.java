package com.hms.service.impl;

import com.hms.config.AttendanceConfig;
import com.hms.dto.AttendanceMarkRequest;
import com.hms.dto.AttendanceOverrideRequest;
import com.hms.dto.AttendanceRecordDTO;
import com.hms.dto.AttendanceSummaryDTO;
import com.hms.entity.*;
import com.hms.exception.BadRequestException;
import com.hms.exception.ResourceNotFoundException;
import com.hms.repository.*;
import com.hms.service.AttendanceService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class AttendanceServiceImpl implements AttendanceService {

    private final AttendanceRepository attendanceRepository;
    private final StudentRepository studentRepository;
    private final UserRepository userRepository;
    private final WardenRepository wardenRepository;
    private final BlockWardenRepository blockWardenRepository;
    private final RoomAllocationRepository roomAllocationRepository;
    private final AttendanceConfig attendanceConfig;

    @Override
    @Transactional
    public AttendanceRecordDTO markAttendance(Long userId, AttendanceMarkRequest request, String clientIp) {
        log.info("Student userId {} attempting to mark attendance", userId);

        // 1. Attendance window check (10 PM - 11 PM)
        if (!attendanceConfig.isWithinAttendanceWindow()) {
            throw new BadRequestException(
                "Attendance can only be marked between 10:00 PM and 11:00 PM.");
        }

        // 2. IP check
        if (!attendanceConfig.isIpAllowed(clientIp)) {
            throw new BadRequestException(
                "You must be connected to the hostel WiFi to mark attendance.");
        }

        // 3. Location check
        double lat = request.getLatitude().doubleValue();
        double lng = request.getLongitude().doubleValue();
        if (!attendanceConfig.isLocationAllowed(lat, lng)) {
            double distance = attendanceConfig.calculateDistance(
                attendanceConfig.getHostelLat(), attendanceConfig.getHostelLng(), lat, lng);
            throw new BadRequestException(
                "You are not within hostel premises. Distance: " +
                Math.round(distance) + "m (allowed: " +
                (int) attendanceConfig.getRadiusMeters() + "m).");
        }

        // 4. Get student
        Student student = studentRepository.findByUser_UserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found"));

        // 5. Student must have active room allocation
        roomAllocationRepository.findActiveAllocationByStudentId(student.getStudentId())
                .orElseThrow(() -> new BadRequestException(
                    "You must be allocated a room before marking attendance."));

        // 6. Duplicate check
        LocalDate today = LocalDate.now();
        if (attendanceRepository.existsByStudent_StudentIdAndDate(student.getStudentId(), today)) {
            throw new BadRequestException("Attendance already marked for today.");
        }

        // 7. Determine status — PRESENT (marked in window = on time)
        Attendance.AttendanceStatus status = Attendance.AttendanceStatus.PRESENT;

        // 8. Save
        Attendance attendance = Attendance.builder()
                .student(student)
                .date(today)
                .status(status)
                .ipAddress(clientIp)
                .latitude(request.getLatitude())
                .longitude(request.getLongitude())
                .build();

        attendance = attendanceRepository.save(attendance);
        log.info("Attendance marked for student {} on {}", student.getFullName(), today);

        return toDTO(attendance, student);
    }

    @Override
    public AttendanceSummaryDTO getStudentSummary(Long userId) {
        Student student = studentRepository.findByUser_UserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found"));

        LocalDate today = LocalDate.now();
        boolean markedToday = attendanceRepository
                .existsByStudent_StudentIdAndDate(student.getStudentId(), today);

        String todayStatus = "ABSENT";
        if (markedToday) {
            Optional<Attendance> todayRecord = attendanceRepository
                    .findByStudent_StudentIdAndDate(student.getStudentId(), today);
            todayStatus = todayRecord.map(a -> a.getStatus().name()).orElse("ABSENT");
        }

        long totalPresent = attendanceRepository.countByStudent_StudentId(student.getStudentId());

        // Calculate days since allocation
        LocalDate allocationDate = roomAllocationRepository
                .findActiveAllocationByStudentId(student.getStudentId())
                .map(RoomAllocation::getStartDate)
                .orElse(today);

        long totalDays = ChronoUnit.DAYS.between(allocationDate, today) + 1;
        double percentage = totalDays > 0 ? (totalPresent * 100.0 / totalDays) : 0;

        return AttendanceSummaryDTO.builder()
                .markedToday(markedToday)
                .todayStatus(todayStatus)
                .totalPresentDays(totalPresent)
                .totalDaysSinceJoining(totalDays)
                .attendancePercentage(Math.round(percentage * 10.0) / 10.0)
                .allocationDate(allocationDate)
                .build();
    }

    @Override
    @Transactional
    public AttendanceRecordDTO overrideAttendance(Long studentId, LocalDate date, Long wardenUserId, AttendanceOverrideRequest request) {
        log.info("Override attendance for student {} on {} by user {}", studentId, date, wardenUserId);

        User warden = userRepository.findById(wardenUserId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        // Time window check for wardens (11 PM - 12 AM only)
        if (warden.getRole() == User.Role.WARDEN) {
            int hour = java.time.LocalTime.now().getHour();
            if (hour != 23) { // only hour 23 = 11 PM to midnight
                throw new BadRequestException("Attendance override is only allowed between 11:00 PM and 12:00 AM.");
            }

            // Block scope check
            Warden wardenEntity = wardenRepository.findByUser_UserId(wardenUserId)
                    .orElseThrow(() -> new ResourceNotFoundException("Warden not found"));
            List<Long> wardenBlockIds = blockWardenRepository.findByWardenId(wardenEntity.getWardenId())
                    .stream().map(bw -> bw.getBlock().getBlockId()).collect(java.util.stream.Collectors.toList());

            Student student = studentRepository.findById(studentId)
                    .orElseThrow(() -> new ResourceNotFoundException("Student not found"));
            RoomAllocation alloc = roomAllocationRepository.findActiveAllocationByStudentId(studentId)
                    .orElseThrow(() -> new BadRequestException("Student has no active room allocation"));
            if (!wardenBlockIds.contains(alloc.getRoom().getBlock().getBlockId())) {
                throw new BadRequestException("Unauthorized: Student is not in your assigned block.");
            }
        }

        // Validate status
        String statusStr = request.getStatus().toUpperCase();
        if (!statusStr.equals("PRESENT") && !statusStr.equals("ABSENT")) {
            throw new BadRequestException("Status must be PRESENT or ABSENT.");
        }

        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found"));

        if (statusStr.equals("PRESENT")) {
            // Mark as present — create or update record
            Attendance attendance = attendanceRepository
                    .findByStudent_StudentIdAndDate(studentId, date)
                    .orElse(Attendance.builder().student(student).date(date).build());
            attendance.setStatus(Attendance.AttendanceStatus.PRESENT);
            attendance.setOverriddenBy(warden);
            attendance.setOverrideReason(request.getReason());
            attendance = attendanceRepository.save(attendance);
            return toDTO(attendance, student);
        } else {
            // Mark as absent — delete the record if exists
            attendanceRepository.findByStudent_StudentIdAndDate(studentId, date)
                    .ifPresent(a -> {
                        a.setOverriddenBy(warden);
                        a.setOverrideReason(request.getReason());
                        attendanceRepository.delete(a);
                    });
            return AttendanceRecordDTO.builder()
                    .studentId(studentId)
                    .studentName(student.getFullName())
                    .date(date)
                    .status("ABSENT")
                    .build();
        }
    }

    @Override
    public List<AttendanceRecordDTO> getStudentHistory(Long userId, LocalDate dateFrom, LocalDate dateTo) {
        Student student = studentRepository.findByUser_UserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found"));

        // Default: last 30 days
        LocalDate to = dateTo != null ? dateTo : LocalDate.now();
        LocalDate from = dateFrom != null ? dateFrom : to.minusDays(29);

        // Validate no future dates
        if (to.isAfter(LocalDate.now())) {
            throw new BadRequestException("Date cannot be in the future.");
        }

        List<Attendance> records = attendanceRepository
                .findByStudent_StudentIdAndDateBetweenOrderByDateDesc(
                        student.getStudentId(), from, to);

        // Build full calendar with ABSENT for missing dates
        Map<LocalDate, Attendance> recordMap = records.stream()
                .collect(Collectors.toMap(Attendance::getDate, a -> a));

        List<AttendanceRecordDTO> result = new ArrayList<>();
        LocalDate current = to;
        while (!current.isBefore(from)) {
            if (recordMap.containsKey(current)) {
                Attendance a = recordMap.get(current);
                result.add(toDTO(a, student));
            } else {
                result.add(AttendanceRecordDTO.builder()
                        .studentId(student.getStudentId())
                        .studentName(student.getFullName())
                        .date(current)
                        .status("ABSENT")
                        .build());
            }
            current = current.minusDays(1);
        }
        return result;
    }

    @Override
    public List<AttendanceRecordDTO> searchAttendance(
            Long requestingUserId, String role,
            String roomNumber, String name,
            LocalDate dateFrom, LocalDate dateTo) {

        // Validate no future dates
        LocalDate today = LocalDate.now();
        if (dateTo != null && dateTo.isAfter(today)) {
            throw new BadRequestException("Date cannot be in the future.");
        }

        LocalDate effectiveTo = dateTo != null ? dateTo : today;
        LocalDate effectiveFrom = dateFrom != null ? dateFrom : effectiveTo.minusDays(29);

        // Determine which block allocations are in scope
        List<RoomAllocation> scopedAllocations;
        if ("WARDEN".equalsIgnoreCase(role)) {
            Warden warden = wardenRepository.findByUser_UserId(requestingUserId)
                    .orElseThrow(() -> new ResourceNotFoundException("Warden not found"));
            List<Long> blockIds = blockWardenRepository.findByWardenId(warden.getWardenId())
                    .stream()
                    .map(bw -> bw.getBlock().getBlockId())
                    .collect(Collectors.toList());
            if (blockIds.isEmpty()) return new ArrayList<>();
            scopedAllocations = blockIds.stream()
                    .flatMap(bid -> roomAllocationRepository.findActiveAllocationsByBlockId(bid).stream())
                    .collect(Collectors.toList());
        } else {
            // Admin — all actively allocated students
            scopedAllocations = roomAllocationRepository.findAllActiveAllocations();
        }

        // Sanitize filters
        String nameFilter = (name != null && !name.isBlank()) ? name.trim().toLowerCase() : null;
        String roomFilter = (roomNumber != null && !roomNumber.isBlank()) ? roomNumber.trim().toLowerCase() : null;

        // Apply optional filters to the allocation list
        if (nameFilter != null) {
            String nf = nameFilter;
            scopedAllocations = scopedAllocations.stream()
                    .filter(ra -> ra.getStudent().getFullName().toLowerCase().contains(nf))
                    .collect(Collectors.toList());
        }
        if (roomFilter != null) {
            String rf = roomFilter;
            scopedAllocations = scopedAllocations.stream()
                    .filter(ra -> ra.getRoom().getRoomNumber().toLowerCase().contains(rf))
                    .collect(Collectors.toList());
        }

        if (scopedAllocations.isEmpty()) return new ArrayList<>();

        // Fetch all existing PRESENT records for these students in the date range
        List<Long> studentIds = scopedAllocations.stream()
                .map(ra -> ra.getStudent().getStudentId())
                .distinct()
                .collect(Collectors.toList());

        List<Attendance> presentRecords = attendanceRepository
                .searchAttendance(null, roomFilter, nameFilter, effectiveFrom, effectiveTo);

        // Build a lookup: studentId -> Set<date> where PRESENT
        Map<Long, java.util.Set<LocalDate>> presentDates = new java.util.HashMap<>();
        Map<Long, Attendance> presentByStudentDate = new java.util.HashMap<>();
        for (Attendance a : presentRecords) {
            Long sid = a.getStudent().getStudentId();
            presentDates.computeIfAbsent(sid, k -> new java.util.HashSet<>()).add(a.getDate());
            presentByStudentDate.put(sid * 100000L + a.getDate().toEpochDay(), a);
        }

        // Build full calendar filling absent gaps
        List<AttendanceRecordDTO> result = new ArrayList<>();
        for (RoomAllocation ra : scopedAllocations) {
            Student student = ra.getStudent();
            Long sid = student.getStudentId();
            String roomNum = ra.getRoom().getRoomNumber();
            String blockNm = ra.getRoom().getBlock().getBlockName();

            LocalDate current = effectiveTo;
            while (!current.isBefore(effectiveFrom)) {
                java.util.Set<LocalDate> pd = presentDates.getOrDefault(sid, java.util.Collections.emptySet());
                if (pd.contains(current)) {
                    Attendance a = presentByStudentDate.get(sid * 100000L + current.toEpochDay());
                    AttendanceRecordDTO dto = toDTO(a, student);
                    result.add(dto);
                } else {
                    result.add(AttendanceRecordDTO.builder()
                            .studentId(sid)
                            .studentName(student.getFullName())
                            .roomNumber(roomNum)
                            .blockName(blockNm)
                            .date(current)
                            .status("ABSENT")
                            .build());
                }
                current = current.minusDays(1);
            }
        }

        // Sort: newest date first
        result.sort((a, b) -> b.getDate().compareTo(a.getDate()));
        return result;
    }

    private AttendanceRecordDTO toDTO(Attendance a, Student student) {
        // Get current room allocation for display
        String roomNumber = null;
        String blockName = null;
        try {
            Optional<RoomAllocation> alloc = roomAllocationRepository
                    .findActiveAllocationByStudentId(student.getStudentId());
            if (alloc.isPresent()) {
                roomNumber = alloc.get().getRoom().getRoomNumber();
                blockName = alloc.get().getRoom().getBlock().getBlockName();
            }
        } catch (Exception ignored) {}

        return AttendanceRecordDTO.builder()
                .studentId(student.getStudentId())
                .studentName(student.getFullName())
                .roomNumber(roomNumber)
                .blockName(blockName)
                .date(a.getDate())
                .status(a.getStatus().name())
                .markedAt(a.getMarkedAt())
                .build();
    }
}
