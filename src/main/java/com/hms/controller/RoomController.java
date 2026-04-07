package com.hms.controller;

import com.hms.dto.ApiResponse;
import com.hms.service.RoomService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/rooms")
@RequiredArgsConstructor
public class RoomController {
    
    private final RoomService roomService;
    
    @GetMapping("/block/{blockId}")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> getRoomsByBlock(
            @PathVariable Long blockId) {
        
        List<Map<String, Object>> rooms = roomService.getRoomsByBlock(blockId);
        return ResponseEntity.ok(ApiResponse.success("Rooms fetched successfully", rooms));
    }
    
    @GetMapping("/availability")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> getRoomAvailability() {
        List<Map<String, Object>> availability = roomService.getRoomAvailability();
        return ResponseEntity.ok(ApiResponse.success("Room availability fetched successfully", availability));
    }
}
