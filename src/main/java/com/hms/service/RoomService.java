package com.hms.service;

import com.hms.dto.RoomAllocationRequest;
import com.hms.entity.RoomAllocation;
import java.util.List;
import java.util.Map;

public interface RoomService {
    List<Map<String, Object>> getRoomsByBlock(Long blockId);
    List<Map<String, Object>> getRoomAvailability();
    RoomAllocation allocateRoom(RoomAllocationRequest request);
    Map<String, Object> addRoom(Long blockId, com.hms.dto.RoomDTO request);
    void deleteRoom(Long roomId);
    com.hms.dto.AdminDashboardStatsDTO getAdminDashboardStats();
    List<Map<String, Object>> getAdminAvailableRooms();
    List<Map<String, Object>> getStudentsInRoom(Long roomId);
}
