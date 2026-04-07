package com.hms.controller;

import com.hms.dto.ApiResponse;
import com.hms.dto.RoomAllocationRequest;
import com.hms.dto.WardenApplicationRequest;
import com.hms.entity.RoomAllocation;
import com.hms.entity.Student;
import com.hms.entity.WardenApplication;
import com.hms.service.RoomService;
import com.hms.service.StudentService;
import com.hms.service.WardenService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import java.util.List;

@RestController
@RequestMapping("/api/warden")
@RequiredArgsConstructor
public class WardenController {
    
    private final WardenService wardenService;
    private final StudentService studentService;
    private final RoomService roomService;
    
    @PostMapping("/apply")
    public ResponseEntity<ApiResponse<WardenApplication>> applyForWarden(
            @Valid @ModelAttribute WardenApplicationRequest request,
            @RequestParam("idProof") MultipartFile idProof,
            @RequestParam("passportPhoto") MultipartFile passportPhoto) {

        WardenApplication application = wardenService.submitApplication(request, idProof, passportPhoto);
        return ResponseEntity.ok(ApiResponse.success("Application submitted successfully", application));
    }
    
    @GetMapping("/students/{studentId}/profile")
    public ResponseEntity<ApiResponse<com.hms.dto.StudentLimitedProfileDTO>> getStudentLimitedProfile(
            @PathVariable Long studentId) {
        return ResponseEntity.ok(ApiResponse.success("Student profile fetched",
                studentService.getStudentLimitedProfile(studentId)));
    }

    @GetMapping("/block-students/{userId}")
    public ResponseEntity<ApiResponse<java.util.List<com.hms.dto.StudentLimitedProfileDTO>>> getStudentsInWardenBlock(
            @PathVariable Long userId) {
        return ResponseEntity.ok(ApiResponse.success("Students fetched",
                wardenService.getStudentsInWardenBlock(userId)));
    }

    @GetMapping("/students-waiting")
    public ResponseEntity<ApiResponse<List<Student>>> getStudentsWaitingForRoom(
            @RequestParam(required = false) String gender) {
        List<Student> students;
        if (gender != null && !gender.isEmpty()) {
            students = studentService.getStudentsWaitingForRoomByGender(gender);
        } else {
            students = studentService.getStudentsWaitingForRoom();
        }
        return ResponseEntity.ok(ApiResponse.success("Students fetched successfully", students));
    }
    
    @PostMapping("/allocate-room")
    public ResponseEntity<ApiResponse<RoomAllocation>> allocateRoom(
            @Valid @RequestBody RoomAllocationRequest request) {
        
        // Convert userId to wardenId if needed
        // The request.wardenId might actually be userId from frontend
        // We need to get the actual wardenId
        com.hms.entity.Warden warden = wardenService.getAllWardens().stream()
                .filter(w -> w.getUser().getUserId().equals(request.getWardenId()))
                .findFirst()
                .orElse(null);
        
        if (warden != null) {
            // Update the request with actual wardenId
            request.setWardenId(warden.getWardenId());
        }
        
        RoomAllocation allocation = roomService.allocateRoom(request);
        return ResponseEntity.ok(ApiResponse.success("Room allocated successfully", allocation));
    }
    
    @GetMapping("/assigned-block/{userId}")
    public ResponseEntity<ApiResponse<java.util.Map<String, Object>>> getAssignedBlock(
            @PathVariable Long userId) {
        
        java.util.Map<String, Object> blockInfo = wardenService.getWardenAssignedBlock(userId);
        return ResponseEntity.ok(ApiResponse.success("Block info fetched successfully", blockInfo));
    }
    
    @GetMapping("/room-change-requests/{userId}")
    public ResponseEntity<ApiResponse<List<com.hms.dto.RoomChangeRequestDto>>> getRoomChangeRequests(@PathVariable Long userId) {
        return ResponseEntity.ok(ApiResponse.success("Requests fetched successfully", wardenService.getRoomChangeRequestsForWarden(userId)));
    }
    
    @PostMapping("/room-change-requests/{requestId}/approve/{userId}")
    public ResponseEntity<ApiResponse<com.hms.dto.RoomChangeRequestDto>> approveRoomChangeRequest(
            @PathVariable Long requestId, @PathVariable Long userId) {
        return ResponseEntity.ok(ApiResponse.success("Request approved", wardenService.approveRoomChangeRequest(requestId, userId)));
    }
    
    @PostMapping("/room-change-requests/{requestId}/reject/{userId}")
    public ResponseEntity<ApiResponse<com.hms.dto.RoomChangeRequestDto>> rejectRoomChangeRequest(
            @PathVariable Long requestId, @PathVariable Long userId, @RequestBody(required = false) java.util.Map<String, String> body) {
        String reason = (body != null && body.containsKey("reason")) ? body.get("reason") : "";
        return ResponseEntity.ok(ApiResponse.success("Request rejected", wardenService.rejectRoomChangeRequest(requestId, userId, reason)));
    }
}
