package com.hms.controller;

import com.hms.dto.ApiResponse;
import com.hms.dto.BlockWardenAssignmentRequest;
import com.hms.dto.StudentSummaryDTO;
import com.hms.dto.WardenApplicationRequest;
import com.hms.dto.RoomDTO;
import com.hms.entity.BlockWarden;
import com.hms.entity.WardenApplication;
import com.hms.service.BlockWardenService;
import com.hms.service.StudentService;
import com.hms.service.WardenService;
import com.hms.service.BlockService;
import com.hms.dto.BlockDTO;
import com.hms.repository.BlockRepository;
import com.hms.service.RoomService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class AdminController {

    private final WardenService wardenService;
    private final BlockWardenService blockWardenService;
    private final BlockRepository blockRepository;
    private final BlockService blockService;
    private final RoomService roomService;
    private final StudentService studentService;

    @GetMapping("/blocks-stats")
    public ResponseEntity<ApiResponse<List<BlockDTO>>> getBlocksWithStats() {
        List<BlockDTO> stats = blockService.getAllBlocksWithStats();
        return ResponseEntity.ok(ApiResponse.success("Block stats fetched successfully", stats));
    }

    @GetMapping("/dashboard-stats")
    public ResponseEntity<ApiResponse<com.hms.dto.AdminDashboardStatsDTO>> getDashboardStats() {
        return ResponseEntity.ok(ApiResponse.success("Dashboard stats fetched successfully", roomService.getAdminDashboardStats()));
    }

    @GetMapping("/available-rooms")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> getAvailableRooms() {
        return ResponseEntity.ok(ApiResponse.success("Available rooms fetched successfully", roomService.getAdminAvailableRooms()));
    }

    @GetMapping("/rooms/{roomId}/students")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> getStudentsInRoom(@PathVariable Long roomId) {
        return ResponseEntity.ok(ApiResponse.success("Students in room fetched", roomService.getStudentsInRoom(roomId)));
    }

    @GetMapping("/warden-applications")
    public ResponseEntity<ApiResponse<List<WardenApplication>>> getWardenApplications() {
        List<WardenApplication> applications = wardenService.getAllApplications();
        return ResponseEntity.ok(ApiResponse.success("Applications fetched successfully", applications));
    }

    @GetMapping("/wardens")
    public ResponseEntity<ApiResponse<List<com.hms.dto.WardenWithBlockDTO>>> getAllWardens() {
        List<com.hms.dto.WardenWithBlockDTO> wardens = wardenService.getAllWardensWithBlocks();
        return ResponseEntity.ok(ApiResponse.success("Wardens fetched successfully", wardens));
    }

    @GetMapping("/blocks/{gender}")
    public ResponseEntity<ApiResponse<List<com.hms.entity.Block>>> getBlocksByGender(
            @PathVariable("gender") String gender) {
        com.hms.entity.Block.BlockType type = "MALE".equalsIgnoreCase(gender) ? com.hms.entity.Block.BlockType.BOYS
                : com.hms.entity.Block.BlockType.GIRLS;
        List<com.hms.entity.Block> blocks = blockRepository.findByBlockType(type);
        return ResponseEntity.ok(ApiResponse.success("Blocks fetched successfully", blocks));
    }

    @PostMapping("/blocks")
    public ResponseEntity<ApiResponse<BlockDTO>> addBlock(@RequestBody BlockDTO dto) {
        BlockDTO saved = blockService.addBlock(dto);
        return ResponseEntity.ok(ApiResponse.success("Block created successfully", saved));
    }

    @DeleteMapping("/blocks/{id}")
    public ResponseEntity<ApiResponse<Object>> deleteBlock(@PathVariable("id") Long id) {
        blockService.deleteBlock(id);
        return ResponseEntity.ok(ApiResponse.success("Block deleted successfully", null));
    }

    @PostMapping("/blocks/{blockId}/rooms")
    public ResponseEntity<ApiResponse<Map<String, Object>>> addRoom(
            @PathVariable("blockId") Long blockId,
            @RequestBody RoomDTO request) {
        Map<String, Object> room = roomService.addRoom(blockId, request);
        return ResponseEntity.ok(ApiResponse.success("Room added successfully", room));
    }

    @DeleteMapping("/rooms/{roomId}")
    public ResponseEntity<ApiResponse<Object>> deleteRoom(@PathVariable("roomId") Long roomId) {
        roomService.deleteRoom(roomId);
        return ResponseEntity.ok(ApiResponse.success("Room deleted successfully", null));
    }

    @PostMapping("/approve-warden/{applicationId}")
    public ResponseEntity<ApiResponse<WardenApplication>> approveWarden(
            @PathVariable("applicationId") Long applicationId,
            @RequestParam("adminId") Long adminId) {

        WardenApplication application = wardenService.approveApplication(applicationId, adminId);
        return ResponseEntity.ok(ApiResponse.success("Warden application approved", application));
    }

    @PostMapping("/reject-warden/{applicationId}")
    public ResponseEntity<ApiResponse<WardenApplication>> rejectWarden(
            @PathVariable("applicationId") Long applicationId,
            @RequestParam("adminId") Long adminId) {

        WardenApplication application = wardenService.rejectApplication(applicationId, adminId);
        return ResponseEntity.ok(ApiResponse.success("Warden application rejected", application));
    }

    @PostMapping("/assign-warden")
    public ResponseEntity<ApiResponse<BlockWarden>> assignWardenToBlock(
            @Valid @RequestBody BlockWardenAssignmentRequest request) {

        BlockWarden assignment = blockWardenService.assignWardenToBlock(request);
        return ResponseEntity.ok(ApiResponse.success("Warden assigned to block successfully", assignment));
    }

    // ── Student Management ────────────────────────────────────────────────────

    @GetMapping("/students/pending")
    public ResponseEntity<ApiResponse<List<com.hms.dto.StudentFullProfileDTO>>> getPendingStudents() {
        return ResponseEntity.ok(ApiResponse.success("Pending students fetched",
                studentService.getPendingStudents()));
    }

    @PostMapping("/students/{studentId}/approve")
    public ResponseEntity<ApiResponse<Object>> approveStudent(@PathVariable Long studentId) {
        studentService.approveStudent(studentId);
        return ResponseEntity.ok(ApiResponse.success("Student approved successfully", null));
    }

    @GetMapping("/students")
    public ResponseEntity<ApiResponse<List<StudentSummaryDTO>>> getAllStudents() {
        return ResponseEntity.ok(ApiResponse.success("Students fetched successfully", studentService.getAllStudents()));
    }

    @GetMapping("/students/{studentId}/full-profile")
    public ResponseEntity<ApiResponse<com.hms.dto.StudentFullProfileDTO>> getStudentFullProfile(
            @PathVariable Long studentId) {
        // Also mark as seen when admin views full profile
        studentService.markStudentSeen(studentId);
        return ResponseEntity.ok(ApiResponse.success("Student profile fetched",
                studentService.getStudentFullProfile(studentId)));
    }

    @DeleteMapping("/students/{studentId}")
    public ResponseEntity<ApiResponse<Object>> deleteStudent(@PathVariable Long studentId) {
        studentService.deleteStudent(studentId);
        return ResponseEntity.ok(ApiResponse.success("Student deleted successfully", null));
    }

    @PostMapping("/students/{studentId}/mark-seen")
    public ResponseEntity<ApiResponse<Object>> markStudentSeen(@PathVariable Long studentId) {
        studentService.markStudentSeen(studentId);
        return ResponseEntity.ok(ApiResponse.success("Student marked as seen", null));
    }

    @GetMapping("/blocks/{blockId}/students")
    public ResponseEntity<ApiResponse<List<com.hms.dto.StudentSummaryDTO>>> getStudentsByBlock(
            @PathVariable Long blockId) {
        return ResponseEntity.ok(ApiResponse.success("Students fetched",
                studentService.getStudentsByBlock(blockId)));
    }

    @PostMapping("/wardens/{wardenId}/deactivate")
    public ResponseEntity<ApiResponse<Object>> deactivateWarden(@PathVariable Long wardenId) {
        wardenService.deactivateWarden(wardenId);
        return ResponseEntity.ok(ApiResponse.success("Warden deactivated successfully", null));
    }
}
