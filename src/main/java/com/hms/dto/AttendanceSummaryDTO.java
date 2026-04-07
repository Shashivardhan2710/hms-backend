package com.hms.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDate;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AttendanceSummaryDTO {
    private boolean markedToday;
    private String todayStatus;         // PRESENT, LATE, ABSENT
    private long totalPresentDays;
    private long totalDaysSinceJoining;
    private double attendancePercentage;
    private LocalDate allocationDate;
}
