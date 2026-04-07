package com.hms.service;

import com.hms.dto.StudentProfileDTO;
import com.hms.dto.StudentRegistrationRequest;
import com.hms.dto.UpdatePasswordRequest;
import com.hms.dto.UpdateUsernameRequest;
import com.hms.entity.Student;
import org.springframework.web.multipart.MultipartFile;
import java.util.List;

public interface StudentService {
    Student registerStudent(StudentRegistrationRequest request, MultipartFile idProof, MultipartFile passportPhoto);
    List<Student> getStudentsWaitingForRoom();
    List<Student> getStudentsWaitingForRoomByGender(String gender);
    Student getStudentByUserId(Long userId);
    StudentProfileDTO getStudentProfileWithRoomDetails(Long userId);
    void updateUsername(Long userId, UpdateUsernameRequest request);
    void updatePassword(Long userId, UpdatePasswordRequest request);
    java.util.List<com.hms.dto.VacantRoomDto> getVacantRoomsForStudent(Long userId);
    com.hms.dto.RoomChangeRequestDto submitRoomChangeRequest(Long userId, com.hms.dto.RoomChangeRequestDto requestDto);
    java.util.List<com.hms.dto.RoomChangeRequestDto> getMyRoomChangeRequests(Long userId);
    void deleteStudent(Long studentId);
    java.util.List<com.hms.dto.StudentSummaryDTO> getAllStudents();
    void markStudentSeen(Long studentId);
    void uploadPassportPhoto(Long userId, org.springframework.web.multipart.MultipartFile photo);
    com.hms.dto.StudentLimitedProfileDTO getStudentLimitedProfile(Long studentId);
    com.hms.dto.StudentFullProfileDTO getStudentFullProfile(Long studentId);
    java.util.List<com.hms.dto.StudentSummaryDTO> getStudentsByBlock(Long blockId);
    java.util.List<com.hms.dto.StudentFullProfileDTO> getPendingStudents();
    void approveStudent(Long studentId);
}
