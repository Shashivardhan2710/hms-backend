package com.hms.controller;

import com.hms.dto.ApiResponse;
import com.hms.dto.StudentProfileDTO;
import com.hms.dto.StudentRegistrationRequest;
import com.hms.dto.UpdatePasswordRequest;
import com.hms.dto.UpdateUsernameRequest;
import com.hms.entity.Student;
import com.hms.service.StudentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/students")
@RequiredArgsConstructor
public class StudentController {
    
    private final StudentService studentService;
    
    @PostMapping("/register")
    public ResponseEntity<ApiResponse<Student>> registerStudent(
            @Valid @ModelAttribute StudentRegistrationRequest request,
            @RequestParam("idProof") MultipartFile idProof,
            @RequestParam("passportPhoto") MultipartFile passportPhoto) {

        Student student = studentService.registerStudent(request, idProof, passportPhoto);
        return ResponseEntity.ok(ApiResponse.success("Student registered successfully", student));
    }
    
    @GetMapping("/profile/{userId}")
    public ResponseEntity<ApiResponse<StudentProfileDTO>> getStudentProfile(@PathVariable Long userId) {
        StudentProfileDTO profile = studentService.getStudentProfileWithRoomDetails(userId);
        return ResponseEntity.ok(ApiResponse.success("Student profile fetched successfully", profile));
    }
    
    @PutMapping("/update-username/{userId}")
    public ResponseEntity<ApiResponse<Void>> updateUsername(
            @PathVariable Long userId,
            @Valid @RequestBody UpdateUsernameRequest request) {
        
        studentService.updateUsername(userId, request);
        return ResponseEntity.ok(ApiResponse.success("Username updated successfully", null));
    }
    
    @PutMapping("/update-password/{userId}")
    public ResponseEntity<ApiResponse<Void>> updatePassword(
            @PathVariable Long userId,
            @Valid @RequestBody UpdatePasswordRequest request) {
        
        studentService.updatePassword(userId, request);
        return ResponseEntity.ok(ApiResponse.success("Password updated successfully", null));
    }
    
    @GetMapping("/vacant-rooms/{userId}")
    public ResponseEntity<ApiResponse<java.util.List<com.hms.dto.VacantRoomDto>>> getVacantRooms(@PathVariable Long userId) {
        return ResponseEntity.ok(ApiResponse.success("Vacant rooms fetched successfully", studentService.getVacantRoomsForStudent(userId)));
    }

    @PostMapping("/room-change-requests/{userId}")
    public ResponseEntity<ApiResponse<com.hms.dto.RoomChangeRequestDto>> submitRoomChangeRequest(
            @PathVariable Long userId,
            @Valid @RequestBody com.hms.dto.RoomChangeRequestDto requestDto) {
        return ResponseEntity.ok(ApiResponse.success("Request submitted successfully", studentService.submitRoomChangeRequest(userId, requestDto)));
    }

    @GetMapping("/room-change-requests/{userId}")
    public ResponseEntity<ApiResponse<java.util.List<com.hms.dto.RoomChangeRequestDto>>> getMyRoomChangeRequests(@PathVariable Long userId) {
        return ResponseEntity.ok(ApiResponse.success("Requests fetched successfully", studentService.getMyRoomChangeRequests(userId)));
    }

    @PostMapping("/upload-photo/{userId}")
    public ResponseEntity<ApiResponse<Void>> uploadPassportPhoto(
            @PathVariable Long userId,
            @RequestParam("photo") MultipartFile photo) {
        studentService.uploadPassportPhoto(userId, photo);
        return ResponseEntity.ok(ApiResponse.success("Photo uploaded successfully", null));
    }
}
