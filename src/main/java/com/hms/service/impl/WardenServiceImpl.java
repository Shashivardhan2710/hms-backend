package com.hms.service.impl;

import com.hms.dto.WardenApplicationRequest;
import com.hms.dto.WardenWithBlockDTO;
import com.hms.entity.BlockWarden;
import com.hms.entity.User;
import com.hms.entity.Warden;
import com.hms.entity.WardenApplication;
import com.hms.exception.BadRequestException;
import com.hms.exception.ResourceNotFoundException;
import com.hms.repository.BlockWardenRepository;
import com.hms.repository.UserRepository;
import com.hms.repository.WardenApplicationRepository;
import com.hms.repository.WardenRepository;
import com.hms.service.WardenService;
import com.hms.util.FileStorageUtil;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import com.hms.repository.RoomChangeRequestRepository;
import com.hms.repository.RoomAllocationRepository;
import com.hms.entity.RoomChangeRequest;
import com.hms.entity.RoomChangeStatus;
import com.hms.entity.RoomAllocation;
import com.hms.dto.RoomChangeRequestDto;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class WardenServiceImpl implements WardenService {

    private final WardenApplicationRepository applicationRepository;
    private final WardenRepository wardenRepository;
    private final UserRepository userRepository;
    private final BlockWardenRepository blockWardenRepository;
    private final RoomChangeRequestRepository roomChangeRequestRepository;
    private final RoomAllocationRepository roomAllocationRepository;
    private final com.hms.repository.PaymentRepository paymentRepository;
    private final PasswordEncoder passwordEncoder;
    private final FileStorageUtil fileStorageUtil;

    @Override
    public List<com.hms.entity.Warden> getAllWardens() {
        return wardenRepository.findAll();
    }

    @Override
    @Transactional
    public WardenApplication submitApplication(WardenApplicationRequest request, MultipartFile idProof, MultipartFile passportPhoto) {
        log.info("Submitting warden application for: {}", request.getUsername());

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

        // Store files
        String idProofPath = fileStorageUtil.storeFile(idProof, "wardens/id-proofs");
        String photoPath = fileStorageUtil.storeFile(passportPhoto, "wardens/photos");

        WardenApplication application = new WardenApplication();
        application.setFullName(request.getFullName());
        application.setUsername(request.getUsername());
        application.setEmail(request.getEmail());
        application.setPhone(request.getPhone());
        application.setGender(WardenApplication.Gender.valueOf(request.getGender()));
        application.setAge(request.getAge());
        application.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        application.setQualification(request.getQualification());
        application.setExperienceYears(request.getExperienceYears());
        application.setAddress(request.getAddress());
        application.setMotivation(request.getMotivation());
        application.setIdProofPath(idProofPath);
        application.setPhotoPath(photoPath);
        application.setTermsAccepted(request.getTermsAccepted());
        application.setStatus(WardenApplication.Status.PENDING);

        application = applicationRepository.save(application);
        log.info("Warden application submitted successfully with ID: {}", application.getApplicationId());
        return application;
    }

    @Override
    public List<WardenApplication> getAllApplications() {
        log.info("Fetching all warden applications ordered by status and date");
        return applicationRepository.findAllOrdered();
    }

    @Override
    @Transactional
    public WardenApplication approveApplication(Long applicationId, Long adminId) {
        log.info("Approving warden application ID: {} by admin ID: {}", applicationId, adminId);

        if (applicationId == null) {
            throw new BadRequestException("Application ID cannot be null");
        }
        WardenApplication application = applicationRepository.findById(applicationId)
                .orElseThrow(() -> new ResourceNotFoundException("Application not found"));

        if (application.getStatus() != WardenApplication.Status.PENDING) {
            throw new BadRequestException("Application has already been processed");
        }

        // Create User
        User user = new User();
        user.setUsername(application.getUsername());
        user.setEmail(application.getEmail());
        user.setPasswordHash(application.getPasswordHash());
        user.setRole(User.Role.WARDEN);
        user = userRepository.save(user);

        // Create Warden
        Warden warden = new Warden();
        warden.setUser(user);
        warden.setFullName(application.getFullName());
        warden.setGender(Warden.Gender.valueOf(application.getGender().name()));
        warden.setPhone(application.getPhone());
        warden.setIsActive(true);
        warden.setPhotoPath(application.getPhotoPath());
        wardenRepository.save(warden);

        // Update application status
        application.setStatus(WardenApplication.Status.APPROVED);
        application.setReviewedBy(adminId);
        application.setReviewedAt(LocalDateTime.now());
        application = applicationRepository.save(application);

        log.info("Warden application approved successfully. Warden ID: {}",
                warden.getWardenId() != null ? warden.getWardenId() : "unknown");

        return application;
    }

    @Override
    @Transactional
    public WardenApplication rejectApplication(Long applicationId, Long adminId) {
        log.info("Rejecting warden application ID: {} by admin ID: {}", applicationId, adminId);

        if (applicationId == null) {
            throw new BadRequestException("Application ID cannot be null");
        }
        WardenApplication application = applicationRepository.findById(applicationId)
                .orElseThrow(() -> new ResourceNotFoundException("Application not found"));

        if (application.getStatus() != WardenApplication.Status.PENDING) {
            throw new BadRequestException("Application has already been processed");
        }

        application.setStatus(WardenApplication.Status.REJECTED);
        application.setReviewedBy(adminId);
        application.setReviewedAt(LocalDateTime.now());
        application = applicationRepository.save(application);

        log.info("Warden application rejected successfully");

        return application;
    }
    
    @Override
    public List<WardenWithBlockDTO> getAllWardensWithBlocks() {
        log.info("Fetching all wardens with block assignments");
        List<Warden> wardens = wardenRepository.findAll();
        List<WardenWithBlockDTO> result = new ArrayList<>();
        
        for (Warden warden : wardens) {
            WardenWithBlockDTO dto = new WardenWithBlockDTO();
            dto.setWardenId(warden.getWardenId());
            dto.setFullName(warden.getFullName());
            dto.setEmail(warden.getUser().getEmail());
            dto.setPhone(warden.getPhone());
            dto.setGender(warden.getGender().name());
            dto.setIsActive(warden.getIsActive());
            
            // Find assigned block
            List<BlockWarden> assignments = blockWardenRepository.findByWardenId(warden.getWardenId());
            if (!assignments.isEmpty()) {
                BlockWarden assignment = assignments.get(0); // Get first assignment
                dto.setAssignedBlock(assignment.getBlock().getBlockName());
                dto.setAssignedBlockId(assignment.getBlock().getBlockId());
            } else {
                dto.setAssignedBlock(null);
                dto.setAssignedBlockId(null);
            }
            
            result.add(dto);
        }
        
        return result;
    }
    
    @Override
    public Map<String, Object> getWardenAssignedBlock(Long userId) {
        log.info("Fetching assigned block for warden with userId: {}", userId);
        
        // Find warden by userId
        Warden warden = wardenRepository.findByUser_UserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Warden not found for userId: " + userId));
        
        // Find assigned block
        List<BlockWarden> assignments = blockWardenRepository.findByWardenId(warden.getWardenId());
        
        Map<String, Object> result = new HashMap<>();
        result.put("wardenId", warden.getWardenId()); // Add wardenId to response
        
        if (!assignments.isEmpty()) {
            BlockWarden assignment = assignments.get(0);
            result.put("blockId", assignment.getBlock().getBlockId());
            result.put("blockName", assignment.getBlock().getBlockName());
            result.put("blockType", assignment.getBlock().getBlockType().name());
            result.put("assigned", true);
        } else {
            result.put("assigned", false);
            result.put("message", "Warden is not assigned to any block yet");
        }
        
        return result;
    }
    
    @Override
    public List<RoomChangeRequestDto> getRoomChangeRequestsForWarden(Long userId) {
        log.info("Fetching room change requests for warden userId: {}", userId);
        Warden warden = wardenRepository.findByUser_UserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Warden not found"));
        
        List<BlockWarden> assignments = blockWardenRepository.findByWardenId(warden.getWardenId());
        if (assignments.isEmpty()) return new ArrayList<>();
        
        Long blockId = assignments.get(0).getBlock().getBlockId();
        
        return roomChangeRequestRepository.findByCurrentRoom_Block_BlockIdOrderByRequestDateDesc(blockId).stream().map(r -> {
            RoomChangeRequestDto dto = new RoomChangeRequestDto();
            dto.setId(r.getId());
            dto.setReason(r.getReason());
            dto.setCurrentRoomNumber(r.getCurrentRoom().getRoomNumber());
            dto.setRequestedRoomNumber(r.getRequestedRoom().getRoomNumber());
            dto.setStudentName(r.getStudent().getFullName());
            dto.setContact(r.getStudent().getPhone());
            String status = r.getStatus().name();
            dto.setStatus(status.substring(0, 1) + status.substring(1).toLowerCase());
            dto.setRequestDate(r.getRequestDate().toLocalDate().toString());
            return dto;
        }).collect(Collectors.toList());
    }
    
    @Override
    @Transactional
    public RoomChangeRequestDto approveRoomChangeRequest(Long requestId, Long wardenUserId) {
        log.info("Approving room change request: {} by warden: {}", requestId, wardenUserId);
        Warden warden = wardenRepository.findByUser_UserId(wardenUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Warden not found"));
                
        RoomChangeRequest rcr = roomChangeRequestRepository.findById(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Request not found"));
                
        if (rcr.getStatus() != RoomChangeStatus.PENDING) {
            throw new BadRequestException("Request is already processed");
        }
        
        Long requestBlockId = rcr.getCurrentRoom().getBlock().getBlockId();
        boolean isAuthorized = blockWardenRepository.findByWardenId(warden.getWardenId())
                .stream().anyMatch(bw -> bw.getBlock().getBlockId().equals(requestBlockId));
        if (!isAuthorized) {
            throw new BadRequestException("You are not authorized to manage requests outside your assigned block.");
        }
        
        int currentOccupancy = roomAllocationRepository.findActiveStudentsByRoomId(rcr.getRequestedRoom().getRoomId()).size();
        if (currentOccupancy >= rcr.getRequestedRoom().getCapacity()) {
            throw new BadRequestException("The requested room is already full.");
        }
        
        rcr.setStatus(RoomChangeStatus.APPROVED);
        rcr.setResolvedBy(warden);
        rcr.setResolvedDate(LocalDateTime.now());
        roomChangeRequestRepository.save(rcr);
        
        RoomAllocation currentAllocation = roomAllocationRepository.findActiveAllocationByStudentId(rcr.getStudent().getStudentId())
                .orElseThrow(() -> new BadRequestException("No active allocation found"));
        currentAllocation.setEndDate(java.time.LocalDate.now());
        roomAllocationRepository.save(currentAllocation);
        
        RoomAllocation newAllocation = new RoomAllocation();
        newAllocation.setStudent(rcr.getStudent());
        newAllocation.setRoom(rcr.getRequestedRoom());
        newAllocation.setAllocatedBy(warden);
        newAllocation.setStartDate(java.time.LocalDate.now());
        roomAllocationRepository.save(newAllocation);
        
        // --- PREVENT ROOM UPGRADE EXPLOIT ---
        // Adjust the student's prepaid period_to based on the new room's daily fee
        java.util.List<com.hms.entity.Payment> approvedPayments = paymentRepository
                .findApprovedPaymentsByStudentOrderByPeriodToDesc(rcr.getStudent().getStudentId());
                
        if (!approvedPayments.isEmpty()) {
            com.hms.entity.Payment latestPayment = approvedPayments.get(0);
            java.time.LocalDate today = java.time.LocalDate.now();
            
            if (latestPayment.getPeriodTo().isAfter(today)) {
                long daysRemaining = java.time.temporal.ChronoUnit.DAYS.between(today, latestPayment.getPeriodTo());
                
                java.math.BigDecimal oldDailyFee = latestPayment.getDailyFeeSnapshot();
                java.math.BigDecimal remainingBalance = oldDailyFee.multiply(java.math.BigDecimal.valueOf(daysRemaining));
                
                com.hms.entity.RoomFeeConfig newFeeConfig = rcr.getRequestedRoom().getFeeConfig();
                if (newFeeConfig != null && newFeeConfig.getDailyFee().compareTo(java.math.BigDecimal.ZERO) > 0) {
                    java.math.BigDecimal newDailyFee = newFeeConfig.getDailyFee();
                    int newDaysCovered = remainingBalance.divide(newDailyFee, 0, java.math.RoundingMode.FLOOR).intValue();
                    
                    latestPayment.setPeriodTo(today.plusDays(newDaysCovered));
                    paymentRepository.save(latestPayment);
                    log.info("Prorated payment adjustment: {} days remaining converted to {} days coverage.", daysRemaining, newDaysCovered);
                }
            }
        }
        // ------------------------------------
        
        RoomChangeRequestDto dto = new RoomChangeRequestDto();
        dto.setId(rcr.getId());
        dto.setStatus("Approved");
        return dto;
    }
    
    @Override
    @Transactional
    public RoomChangeRequestDto rejectRoomChangeRequest(Long requestId, Long wardenUserId, String reason) {
        log.info("Rejecting room change request: {} by warden: {}", requestId, wardenUserId);
        Warden warden = wardenRepository.findByUser_UserId(wardenUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Warden not found"));
                
        RoomChangeRequest rcr = roomChangeRequestRepository.findById(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Request not found"));
                
        if (rcr.getStatus() != RoomChangeStatus.PENDING) {
            throw new BadRequestException("Request is already processed");
        }
        
        Long requestBlockId = rcr.getCurrentRoom().getBlock().getBlockId();
        boolean isAuthorized = blockWardenRepository.findByWardenId(warden.getWardenId())
                .stream().anyMatch(bw -> bw.getBlock().getBlockId().equals(requestBlockId));
        if (!isAuthorized) {
            throw new BadRequestException("You are not authorized to manage requests outside your assigned block.");
        }
        
        rcr.setStatus(RoomChangeStatus.REJECTED);
        rcr.setResolvedBy(warden);
        rcr.setResolvedDate(LocalDateTime.now());
        
        if (reason != null && !reason.trim().isEmpty()) {
            String newReason = rcr.getReason() + "\n\n[Warden Rejection]: " + reason;
            if (newReason.length() > 255) {
                newReason = newReason.substring(0, 252) + "...";
            }
            rcr.setReason(newReason);
        }
        roomChangeRequestRepository.save(rcr);
        
        RoomChangeRequestDto dto = new RoomChangeRequestDto();
        dto.setId(rcr.getId());
        dto.setStatus("Rejected");
        return dto;
    }

    @Override
    public java.util.List<com.hms.dto.StudentLimitedProfileDTO> getStudentsInWardenBlock(Long userId) {
        log.info("Fetching students in warden block for userId: {}", userId);
        Warden warden = wardenRepository.findByUser_UserId(userId)
                .orElseThrow(() -> new com.hms.exception.ResourceNotFoundException("Warden not found"));
        List<BlockWarden> assignments = blockWardenRepository.findByWardenId(warden.getWardenId());
        if (assignments.isEmpty()) return new java.util.ArrayList<>();
        Long blockId = assignments.get(0).getBlock().getBlockId();
        return roomAllocationRepository.findActiveAllocationsByBlockId(blockId).stream().map(alloc -> {
            com.hms.entity.Student s = alloc.getStudent();
            com.hms.dto.StudentLimitedProfileDTO d = new com.hms.dto.StudentLimitedProfileDTO();
            d.setStudentId(s.getStudentId());
            d.setFullName(s.getFullName());
            d.setPhone(s.getPhone());
            d.setGender(s.getGender().name());
            d.setUniversity(s.getUniversity());
            d.setCourse(s.getCourse());
            d.setPhotoPath(s.getPhotoPath());
            d.setHasRoom(true);
            d.setRoomNumber(alloc.getRoom().getRoomNumber());
            d.setBlockName(alloc.getRoom().getBlock().getBlockName());
            return d;
        }).collect(Collectors.toList());
    }

    @Override
    @org.springframework.transaction.annotation.Transactional
    public void deactivateWarden(Long wardenId) {
        log.info("Deactivating warden ID: {}", wardenId);
        Warden warden = wardenRepository.findById(wardenId)
                .orElseThrow(() -> new com.hms.exception.ResourceNotFoundException("Warden not found"));
        if (Boolean.FALSE.equals(warden.getIsActive())) {
            throw new com.hms.exception.BadRequestException("Warden is already deactivated.");
        }
        List<BlockWarden> assignments = blockWardenRepository.findByWardenId(wardenId);
        blockWardenRepository.deleteAll(assignments);
        // Free up the username so the same person can reapply with the same username
        String freedUsername = warden.getUser().getUsername() + "_deactivated_" + System.currentTimeMillis();
        warden.getUser().setUsername(freedUsername);
        userRepository.save(warden.getUser());
        warden.setIsActive(false);
        wardenRepository.save(warden);
        log.info("Warden {} deactivated. Username freed, block freed, login blocked, all records preserved.", wardenId);
    }
}
