package com.hms.service.impl;

import com.hms.dto.StudentProfileDTO;
import com.hms.dto.StudentRegistrationRequest;
import com.hms.dto.StudentSummaryDTO;
import com.hms.dto.UpdatePasswordRequest;
import com.hms.dto.UpdateUsernameRequest;
import com.hms.entity.RoomAllocation;
import com.hms.entity.Student;
import com.hms.entity.User;
import com.hms.exception.BadRequestException;
import com.hms.exception.ResourceNotFoundException;
import com.hms.repository.RoomAllocationRepository;
import com.hms.repository.RoomRepository;
import com.hms.repository.StudentRepository;
import com.hms.repository.UserRepository;
import com.hms.service.StudentService;
import com.hms.util.FileStorageUtil;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import java.util.List;
import java.util.Optional;
import com.hms.repository.RoomChangeRequestRepository;
import com.hms.entity.RoomChangeRequest;
import com.hms.entity.RoomChangeStatus;
import com.hms.dto.VacantRoomDto;
import com.hms.dto.RoomChangeRequestDto;
import com.hms.entity.Room;
import com.hms.entity.Block;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class StudentServiceImpl implements StudentService {
    
    private final StudentRepository studentRepository;
    private final UserRepository userRepository;
    private final RoomAllocationRepository roomAllocationRepository;
    private final RoomRepository roomRepository;
    private final RoomChangeRequestRepository roomChangeRequestRepository;
    private final PasswordEncoder passwordEncoder;
    private final FileStorageUtil fileStorageUtil;
    
    @Override
    @Transactional
    public Student registerStudent(StudentRegistrationRequest request, MultipartFile idProof, MultipartFile passportPhoto) {
        log.info("Registering student: {}", request.getUsername());
        
        // Check if username or email already exists
        if (userRepository.existsByUsername(request.getUsername())) {
            throw new BadRequestException("Username already exists");
        }
        
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new BadRequestException("Email already exists");
        }

        // Validate passport photo
        if (passportPhoto == null || passportPhoto.isEmpty()) {
            throw new BadRequestException("Passport photo is required.");
        }
        String photoContentType = passportPhoto.getContentType();
        if (photoContentType == null || !photoContentType.startsWith("image/")) {
            throw new BadRequestException("Passport photo must be an image file (JPG, PNG).");
        }
        if (passportPhoto.getSize() > 2 * 1024 * 1024) {
            throw new BadRequestException("Passport photo must be less than 2MB.");
        }
        
        // Store ID proof file
        String idProofPath = fileStorageUtil.storeFile(idProof, "students/id-proofs");

        // Store passport photo
        String photoPath = fileStorageUtil.storeFile(passportPhoto, "students/photos");
        
        // Create User
        User user = new User();
        user.setUsername(request.getUsername());
        user.setEmail(request.getEmail());
        user.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        user.setRole(User.Role.STUDENT);
        user = userRepository.save(user);
        
        // Create Student
        Student student = new Student();
        student.setUser(user);
        student.setFullName(request.getFullName());
        student.setPhone(request.getPhone());
        student.setGender(Student.Gender.valueOf(request.getGender()));
        student.setUniversity(request.getUniversity());
        student.setCourse(request.getCourse());
        student.setAddress(request.getAddress());
        student.setIdProofPath(idProofPath);
        student.setPhotoPath(photoPath);
        student.setIsActive(false); // Requires admin approval before login
        student.setAdminSeen(false);
        
        student = studentRepository.save(student);
        
        log.info("Student registered successfully: {} with ID: {}", request.getUsername(), student.getStudentId());
        
        return student;
    }
    
    @Override
    public List<Student> getStudentsWaitingForRoom() {
        log.info("Fetching students waiting for room allocation");
        return studentRepository.findStudentsWithoutActiveRoom().stream()
                .filter(s -> Boolean.TRUE.equals(s.getIsActive()))
                .collect(Collectors.toList());
    }
    
    @Override
    public List<Student> getStudentsWaitingForRoomByGender(String gender) {
        log.info("Fetching students waiting for room allocation by gender: {}", gender);
        Student.Gender studentGender = Student.Gender.valueOf(gender.toUpperCase());
        return studentRepository.findStudentsWithoutActiveRoomByGender(studentGender).stream()
                .filter(s -> Boolean.TRUE.equals(s.getIsActive()))
                .collect(Collectors.toList());
    }
    
    @Override
    public Student getStudentByUserId(Long userId) {
        log.info("Fetching student profile for user ID: {}", userId);
        return studentRepository.findByUser_UserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found"));
    }
    
    @Override
    public StudentProfileDTO getStudentProfileWithRoomDetails(Long userId) {
        log.info("Fetching student profile with room details for user ID: {}", userId);
        
        Student student = studentRepository.findByUser_UserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found"));
        
        StudentProfileDTO dto = new StudentProfileDTO();
        
        // Set basic student info
        dto.setStudentId(student.getStudentId());
        dto.setFullName(student.getFullName());
        dto.setEmail(student.getUser().getEmail());
        dto.setPhone(student.getPhone());
        dto.setGender(student.getGender().name());
        dto.setUniversity(student.getUniversity());
        dto.setCourse(student.getCourse());
        dto.setAddress(student.getAddress());
        dto.setPhotoPath(student.getPhotoPath());
        
        // Check for active room allocation
        Optional<RoomAllocation> allocationOpt = roomAllocationRepository
                .findActiveAllocationByStudentId(student.getStudentId());
        
        if (allocationOpt.isPresent()) {
            RoomAllocation allocation = allocationOpt.get();
            dto.setHasRoomAllocation(true);
            dto.setRoomNumber(allocation.getRoom().getRoomNumber());
            dto.setBlockName(allocation.getRoom().getBlock().getBlockName());
            dto.setBlockType(allocation.getRoom().getBlock().getBlockType().name());
            dto.setWardenName(allocation.getAllocatedBy().getFullName());
            dto.setWardenPhone(allocation.getAllocatedBy().getPhone());
            dto.setAllocationDate(allocation.getStartDate());
            dto.setRoomCapacity(allocation.getRoom().getCapacity());
            
            // Get current occupancy
            long occupancy = roomRepository.countCurrentOccupancy(allocation.getRoom().getRoomId());
            dto.setCurrentOccupancy((int) occupancy);
        } else {
            dto.setHasRoomAllocation(false);
        }
        
        return dto;
    }
    
    @Override
    @Transactional
    public void updateUsername(Long userId, UpdateUsernameRequest request) {
        log.info("Updating username for user ID: {}", userId);
        
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        
        // Check if new username is different from current
        if (user.getUsername().equals(request.getNewUsername())) {
            throw new BadRequestException("New username is the same as current username");
        }
        
        // Check if new username already exists
        if (userRepository.existsByUsername(request.getNewUsername())) {
            throw new BadRequestException("Username already taken");
        }
        
        user.setUsername(request.getNewUsername());
        userRepository.save(user);
        
        log.info("Username updated successfully for user ID: {}", userId);
    }
    
    @Override
    @Transactional
    public void updatePassword(Long userId, UpdatePasswordRequest request) {
        log.info("Updating password for user ID: {}", userId);
        
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        
        // Verify current password
        if (!passwordEncoder.matches(request.getCurrentPassword(), user.getPasswordHash())) {
            throw new BadRequestException("Current password is incorrect");
        }
        
        // Check if new password is different from current
        if (passwordEncoder.matches(request.getNewPassword(), user.getPasswordHash())) {
            throw new BadRequestException("New password must be different from current password");
        }
        
        user.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(user);
        
        log.info("Password updated successfully for user ID: {}", userId);
    }
    
    @Override
    public List<VacantRoomDto> getVacantRoomsForStudent(Long userId) {
        log.info("Fetching vacant rooms for user ID: {}", userId);
        Student student = getStudentByUserId(userId);
        
        Block.BlockType blockType = (student.getGender() == Student.Gender.MALE) 
                                    ? Block.BlockType.BOYS : Block.BlockType.GIRLS;

        List<Room> vacantRooms = roomRepository.findAll().stream()
            .filter(r -> r.getBlock().getBlockType() == blockType)
            .filter(r -> {
                long occ = roomRepository.countCurrentOccupancy(r.getRoomId());
                return occ < r.getCapacity();
            }).collect(Collectors.toList());

        return vacantRooms.stream().map(r -> {
            long occ = roomRepository.countCurrentOccupancy(r.getRoomId());
            return new VacantRoomDto(r.getRoomId(), r.getRoomNumber(), r.getCapacity(), r.getCapacity() - (int)occ);
        }).collect(Collectors.toList());
    }

    @Override
    @Transactional
    public RoomChangeRequestDto submitRoomChangeRequest(Long userId, RoomChangeRequestDto requestDto) {
        log.info("Submitting room change request for user ID: {}", userId);
        Student student = getStudentByUserId(userId);
        RoomAllocation allocation = roomAllocationRepository.findActiveAllocationByStudentId(student.getStudentId())
                .orElseThrow(() -> new BadRequestException("No active room allocation found"));
                
        Room requestedRoom = roomRepository.findById(requestDto.getRequestedRoomId())
                .orElseThrow(() -> new ResourceNotFoundException("Requested room not found"));
                
        RoomChangeRequest rcRequest = new RoomChangeRequest();
        rcRequest.setStudent(student);
        rcRequest.setCurrentRoom(allocation.getRoom());
        rcRequest.setRequestedRoom(requestedRoom);
        rcRequest.setReason(requestDto.getReason());
        rcRequest.setStatus(RoomChangeStatus.PENDING);
        
        rcRequest = roomChangeRequestRepository.save(rcRequest);

        requestDto.setId(rcRequest.getId());
        return requestDto;
    }

    @Override
    public List<RoomChangeRequestDto> getMyRoomChangeRequests(Long userId) {
        log.info("Fetching room change requests for user ID: {}", userId);
        Student student = getStudentByUserId(userId);
        
        return roomChangeRequestRepository.findByStudentOrderByRequestDateDesc(student).stream().map(r -> {
            RoomChangeRequestDto dto = new RoomChangeRequestDto();
            dto.setId(r.getId());
            dto.setReason(r.getReason());
            dto.setCurrentRoomNumber(r.getCurrentRoom().getRoomNumber());
            dto.setRequestedRoomNumber(r.getRequestedRoom().getRoomNumber());
            String status = r.getStatus().name();
            dto.setStatus(status.substring(0, 1) + status.substring(1).toLowerCase());
            dto.setRequestDate(r.getRequestDate().toLocalDate().toString());
            return dto;
        }).collect(Collectors.toList());
    }

    @Override
    @Transactional
    public void deleteStudent(Long studentId) {
        log.info("Deactivating student with ID: {}", studentId);
        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found with ID: " + studentId));

        // Close active room allocation (set end_date = today) so room is freed for reallocation
        // The allocation record is KEPT for history — only end_date is set
        Optional<RoomAllocation> alloc = roomAllocationRepository.findActiveAllocationByStudentId(studentId);
        alloc.ifPresent(a -> {
            a.setEndDate(java.time.LocalDate.now());
            roomAllocationRepository.save(a);
        });

        // Deactivate — login blocked, all other records (payments, attendance, complaints, files) preserved
        // Free up the username so the same person can register again with the same username
        String freedUsername = student.getUser().getUsername() + "_deactivated_" + System.currentTimeMillis();
        student.getUser().setUsername(freedUsername);
        userRepository.save(student.getUser());
        student.setIsActive(false);
        studentRepository.save(student);
        log.info("Student {} deactivated. Username freed, room freed, login blocked, all records preserved.", studentId);
    }

    @Override
    public List<StudentSummaryDTO> getAllStudents() {
        log.info("Fetching all students");
        return studentRepository.findAll().stream()
                .filter(s -> Boolean.TRUE.equals(s.getIsActive()))
                .map(s -> {
            StudentSummaryDTO dto = new StudentSummaryDTO();
            dto.setStudentId(s.getStudentId());
            dto.setUserId(s.getUser().getUserId());
            dto.setFullName(s.getFullName());
            dto.setUsername(s.getUser().getUsername());
            dto.setEmail(s.getUser().getEmail());
            dto.setPhone(s.getPhone());
            dto.setGender(s.getGender().name());
            dto.setUniversity(s.getUniversity());
            dto.setCourse(s.getCourse());
            dto.setCreatedAt(s.getCreatedAt());

            Optional<RoomAllocation> alloc = roomAllocationRepository
                    .findActiveAllocationByStudentId(s.getStudentId());
            if (alloc.isPresent()) {
                dto.setHasRoom(true);
                dto.setRoomNumber(alloc.get().getRoom().getRoomNumber());
                dto.setBlockName(alloc.get().getRoom().getBlock().getBlockName());
            } else {
                dto.setHasRoom(false);
            }
            dto.setAdminSeen(Boolean.TRUE.equals(s.getAdminSeen()));
            return dto;
        }).collect(Collectors.toList());
    }

    @Override
    @Transactional
    public void markStudentSeen(Long studentId) {
        log.info("Marking student {} as seen by admin", studentId);
        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found with ID: " + studentId));
        student.setAdminSeen(true);
        studentRepository.save(student);
    }

    @Override
    public com.hms.dto.StudentLimitedProfileDTO getStudentLimitedProfile(Long studentId) {
        log.info("Fetching limited profile for student ID: {}", studentId);
        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found"));

        com.hms.dto.StudentLimitedProfileDTO dto = new com.hms.dto.StudentLimitedProfileDTO();
        dto.setStudentId(student.getStudentId());
        dto.setFullName(student.getFullName());
        dto.setPhone(student.getPhone());
        dto.setGender(student.getGender().name());
        dto.setUniversity(student.getUniversity());
        dto.setCourse(student.getCourse());
        dto.setPhotoPath(student.getPhotoPath());

        Optional<RoomAllocation> alloc = roomAllocationRepository
                .findActiveAllocationByStudentId(studentId);
        if (alloc.isPresent()) {
            dto.setHasRoom(true);
            dto.setRoomNumber(alloc.get().getRoom().getRoomNumber());
            dto.setBlockName(alloc.get().getRoom().getBlock().getBlockName());
        } else {
            dto.setHasRoom(false);
        }
        return dto;
    }

    @Override
    public List<com.hms.dto.StudentFullProfileDTO> getPendingStudents() {
        log.info("Fetching pending (inactive) students");
        return studentRepository.findByIsActiveFalseOrderByCreatedAtDesc().stream().map(s -> {
            com.hms.dto.StudentFullProfileDTO dto = new com.hms.dto.StudentFullProfileDTO();
            dto.setStudentId(s.getStudentId());
            dto.setUserId(s.getUser().getUserId());
            dto.setFullName(s.getFullName());
            dto.setUsername(s.getUser().getUsername());
            dto.setEmail(s.getUser().getEmail());
            dto.setPhone(s.getPhone());
            dto.setGender(s.getGender().name());
            dto.setUniversity(s.getUniversity());
            dto.setCourse(s.getCourse());
            dto.setAddress(s.getAddress());
            dto.setIdProofPath(s.getIdProofPath());
            dto.setPhotoPath(s.getPhotoPath());
            dto.setRegisteredAt(s.getCreatedAt());
            dto.setHasRoom(false);
            return dto;
        }).collect(Collectors.toList());
    }

    @Override
    @Transactional
    public void approveStudent(Long studentId) {
        log.info("Approving student ID: {}", studentId);
        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found"));
        student.setIsActive(true);
        studentRepository.save(student);
        log.info("Student {} approved successfully", studentId);
    }

    @Override
    public List<com.hms.dto.StudentSummaryDTO> getStudentsByBlock(Long blockId) {
        log.info("Fetching students for block ID: {}", blockId);
        return roomAllocationRepository.findActiveAllocationsByBlockId(blockId).stream().map(alloc -> {
            Student s = alloc.getStudent();
            com.hms.dto.StudentSummaryDTO dto = new com.hms.dto.StudentSummaryDTO();
            dto.setStudentId(s.getStudentId());
            dto.setUserId(s.getUser().getUserId());
            dto.setFullName(s.getFullName());
            dto.setUsername(s.getUser().getUsername());
            dto.setEmail(s.getUser().getEmail());
            dto.setPhone(s.getPhone());
            dto.setGender(s.getGender().name());
            dto.setUniversity(s.getUniversity());
            dto.setCourse(s.getCourse());
            dto.setCreatedAt(s.getCreatedAt());
            dto.setHasRoom(true);
            dto.setRoomNumber(alloc.getRoom().getRoomNumber());
            dto.setBlockName(alloc.getRoom().getBlock().getBlockName());
            dto.setAdminSeen(Boolean.TRUE.equals(s.getAdminSeen()));
            return dto;
        }).collect(Collectors.toList());
    }

    @Override
    public com.hms.dto.StudentFullProfileDTO getStudentFullProfile(Long studentId) {
        log.info("Fetching full profile for student ID: {}", studentId);
        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found"));

        com.hms.dto.StudentFullProfileDTO dto = new com.hms.dto.StudentFullProfileDTO();
        dto.setStudentId(student.getStudentId());
        dto.setUserId(student.getUser().getUserId());
        dto.setFullName(student.getFullName());
        dto.setUsername(student.getUser().getUsername());
        dto.setEmail(student.getUser().getEmail());
        dto.setPhone(student.getPhone());
        dto.setGender(student.getGender().name());
        dto.setUniversity(student.getUniversity());
        dto.setCourse(student.getCourse());
        dto.setAddress(student.getAddress());
        dto.setIdProofPath(student.getIdProofPath());
        dto.setPhotoPath(student.getPhotoPath());
        dto.setRegisteredAt(student.getCreatedAt());

        Optional<RoomAllocation> alloc = roomAllocationRepository
                .findActiveAllocationByStudentId(studentId);
        if (alloc.isPresent()) {
            dto.setHasRoom(true);
            dto.setRoomNumber(alloc.get().getRoom().getRoomNumber());
            dto.setBlockName(alloc.get().getRoom().getBlock().getBlockName());
            dto.setBlockType(alloc.get().getRoom().getBlock().getBlockType().name());
            dto.setWardenName(alloc.get().getAllocatedBy().getFullName());
            dto.setAllocationDate(alloc.get().getCreatedAt());
        } else {
            dto.setHasRoom(false);
        }
        return dto;
    }

    @Override
    @Transactional
    public void uploadPassportPhoto(Long userId, org.springframework.web.multipart.MultipartFile photo) {
        log.info("Uploading passport photo for user ID: {}", userId);
        Student student = studentRepository.findByUser_UserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found"));

        if (photo == null || photo.isEmpty()) {
            throw new BadRequestException("Photo file is required.");
        }
        String contentType = photo.getContentType();
        if (contentType == null || !contentType.startsWith("image/")) {
            throw new BadRequestException("Only image files (JPG, PNG) are accepted.");
        }
        if (photo.getSize() > 2 * 1024 * 1024) {
            throw new BadRequestException("Photo must be less than 2MB.");
        }

        // Delete old photo if exists
        deleteFileIfExists(student.getPhotoPath());

        String photoPath = fileStorageUtil.storeFile(photo, "students/photos");
        student.setPhotoPath(photoPath);
        studentRepository.save(student);
        log.info("Passport photo uploaded for student {}", student.getStudentId());
    }

    private void deleteFileIfExists(String relativePath) {
        if (relativePath == null || relativePath.isBlank()) return;
        try {
            java.nio.file.Path path = java.nio.file.Paths.get(relativePath);
            java.nio.file.Files.deleteIfExists(path);
        } catch (Exception e) {
            log.warn("Could not delete file {}: {}", relativePath, e.getMessage());
        }
    }
}
