package com.hms.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AttendanceRecordDTO {
    private Long studentId;
    private String studentName;
    private String roomNumber;
    private String blockName;
    private LocalDate date;
    private String status;          // PRESENT, LATE, ABSENT (derived)
    private LocalDateTime markedAt;
}
