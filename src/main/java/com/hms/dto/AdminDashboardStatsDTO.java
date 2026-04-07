package com.hms.dto;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class AdminDashboardStatsDTO {
    private Long totalStudents;
    private Long totalBlocks;
    private Long availableRooms;
    private Long totalRooms;
    private Long totalWardens;
    private Long allocatedStudents;
    private Long unallocatedStudents;
    private Long pendingWardenApplications;
    private Long pendingPayments;
    private Long escalatedComplaints;
}
