// ============================================
// BACKEND INTEGRATION FUNCTIONS
// Add these functions to app.js or replace existing ones
// ============================================

// Global variable to store fetched applications
let wardenApplicationsData = [];
let studentsWaitingData = [];
let roomsData = [];

// ============================================
// OLD MANAGE BLOCKS MOVED TO MANAGE ROOMS
// ============================================

// ============================================
// ADMIN: Add and Delete Block Handlers
// ============================================
window.promptAddBlock = function() {
    const modalId = 'addBlockModal';
    let existingModal = document.getElementById(modalId);
    if (existingModal) existingModal.remove();

    const modalHtml = `
    <div id="${modalId}" class="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50 flex items-center justify-center fade-in">
        <div class="relative p-6 border w-[400px] shadow-2xl rounded-xl bg-white slide-in">
            <div class="mt-3 text-center">
                <div class="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-indigo-100 mb-4">
                    <i class="fas fa-building text-indigo-600 text-xl"></i>
                </div>
                <h3 class="text-xl leading-6 font-bold text-gray-900 mb-4">Add New Block</h3>
                <form id="addBlockForm" class="text-left py-2 space-y-4">
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-1">Block Name</label>
                        <input type="text" id="newBlockName" required placeholder="e.g. F Block"
                            class="w-full border-gray-300 rounded-lg shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 p-2.5 border text-gray-700">
                    </div>
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-1">Block Type</label>
                        <select id="newBlockType" class="w-full border-gray-300 rounded-lg shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 p-2.5 border text-gray-700 bg-white">
                            <option value="BOYS">BOYS</option>
                            <option value="GIRLS">GIRLS</option>
                        </select>
                    </div>
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-1">Max Wardens</label>
                        <input type="number" id="newMaxWardens" value="3" min="1" max="10" required
                            class="w-full border-gray-300 rounded-lg shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 p-2.5 border text-gray-700">
                    </div>
                </form>
                <div class="flex justify-center space-x-3 mt-6">
                    <button id="cancelAddBlockBtn" type="button" class="px-5 py-2.5 bg-gray-100 text-gray-700 font-medium rounded-lg hover:bg-gray-200 transition">Cancel</button>
                    <button id="confirmAddBlockBtn" type="button" class="px-5 py-2.5 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-700 transition shadow-md flex items-center">
                        <i class="fas fa-check mr-2"></i> Create Block
                    </button>
                </div>
            </div>
        </div>
    </div>
    `;

    document.body.insertAdjacentHTML('beforeend', modalHtml);

    document.getElementById('cancelAddBlockBtn').addEventListener('click', () => {
        document.getElementById(modalId).remove();
    });

    document.getElementById('confirmAddBlockBtn').addEventListener('click', async () => {
        const blockName = document.getElementById('newBlockName').value.trim();
        const blockType = document.getElementById('newBlockType').value;
        const maxWardensStr = document.getElementById('newMaxWardens').value;

        if (!blockName) {
            alert('Please enter a block name.');
            return;
        }

        const maxWardens = parseInt(maxWardensStr, 10);
        if (isNaN(maxWardens) || maxWardens < 1) {
            alert('Please enter a valid number for max wardens.');
            return;
        }
        if (maxWardens > 10) {
            alert('Maximum wardens cannot exceed 10.');
            return;
        }

        try {
            document.getElementById(modalId).remove();
            const data = { blockName, blockType, maxWardens };
            // Using BLOCKS_BY_GENDER which is '/admin/blocks' mapped in config.js
            const response = await apiCall(API_CONFIG.ENDPOINTS.BLOCKS_BY_GENDER, 'POST', data);
            
            if (response.status === 200) {
                alert('Block created successfully!');
                await loadManageRooms();
            }
        } catch (error) {
            console.error('Error creating block:', error);
            alert(error.message || 'Failed to create block. Please try again.');
        }
    });
};

window.promptDeleteBlock = async function(blockId, blockName) {
    if (!confirm(`Are you absolutely sure you want to delete ${blockName}? This operation cannot be undone.`)) {
        return;
    }
    
    try {
        const response = await apiCall(`${API_CONFIG.ENDPOINTS.BLOCKS_BY_GENDER}/${blockId}`, 'DELETE');
        if (response.status === 200) {
            alert(`✅ ${blockName} was deleted successfully.`);
            await loadManageRooms();
        }
    } catch (error) {
        console.error('Error deleting block:', error);
        alert(error.message || 'Failed to delete block.');
    }
};

// ============================================
// ADMIN: Get Warden Applications (Integrated)
// ============================================
async function loadWardenApplications() {
    try {
        const response = await apiCall(API_CONFIG.ENDPOINTS.ADMIN_WARDEN_APPLICATIONS);
        if (response.status === 200) {
            wardenApplicationsData = response.data;
            console.log('Loaded warden applications:', wardenApplicationsData);
            // Refresh the UI directly instead of calling loadPanel which triggers an infinite loop
            const mainContent = document.getElementById('mainContent');
            if (mainContent && activePanel === 'warden-applications') {
                mainContent.innerHTML = getPanelContent('warden-applications');
                mainContent.classList.add('fade-in');
            }
        }
    } catch (error) {
        console.error('Error loading warden applications:', error);
        alert('Failed to load warden applications: ' + error.message);
    }
}

// ============================================
// ADMIN: Approve Warden Application (Integrated)
// ============================================
async function approveWardenApplication(applicationId, fullName, gender) {
    if (!confirm(`Are you sure you want to APPROVE ${fullName}'s application?`)) {
        return;
    }

    try {
        const adminId = currentUser.userId; // Get from logged-in user
        console.log(`Sending approval request for AppID: ${applicationId} by AdminID: ${adminId}`);

        const response = await apiCall(
            `${API_CONFIG.ENDPOINTS.ADMIN_APPROVE_WARDEN}/${applicationId}?adminId=${adminId}`,
            'POST',
            {}  // Pass empty object to prevent JSON.stringify(null) crashes
        );

        if (response.status === 200) {
            alert(`✅ Application APPROVED!\n\n${fullName} is now a warden.\n\nNext step: Assign to a ${gender === 'MALE' ? 'Boys' : 'Girls'} block.`);
            // Reload applications
            await loadWardenApplications();
        } else {
            // Handle non-200 responses if apiCall doesn't throw
            console.error("Approval Response Status:", response.status, response.data);
            alert(`Failed to approve: ${response.data?.message || 'Unknown error'}`);
        }
    } catch (error) {
        console.error('Error approving application FULL TRACE:', error);
        alert('Failed to approve application: ' + (error.message || JSON.stringify(error)));
    }
}

// ============================================
// ADMIN: Reject Warden Application (Integrated)
// ============================================
async function rejectWardenApplication(applicationId, fullName) {
    const reason = prompt(`Enter reason for rejecting ${fullName}'s application:`);
    if (!reason) {
        return;
    }

    try {
        const adminId = currentUser.userId;
        const response = await apiCall(
            `${API_CONFIG.ENDPOINTS.ADMIN_REJECT_WARDEN}/${applicationId}?adminId=${adminId}`,
            'POST',
            {}  // Pass empty object to prevent JSON.stringify(null) crashes
        );

        if (response.status === 200) {
            alert(`❌ Application REJECTED\n\n${fullName}'s application has been rejected.\nReason: ${reason}`);
            // Reload applications
            await loadWardenApplications();
        }
    } catch (error) {
        console.error('Error rejecting application:', error);
        alert('Failed to reject application: ' + error.message);
    }
}

// ============================================
// ADMIN: Assign Warden to Block (Integrated)
// ============================================
async function assignWardenToBlock(wardenId, blockId) {
    try {
        const response = await apiCall(
            API_CONFIG.ENDPOINTS.ADMIN_ASSIGN_WARDEN,
            'POST',
            { wardenId, blockId }
        );

        if (response.status === 200) {
            alert('✅ Warden assigned to block successfully!');
            return true;
        }
    } catch (error) {
        console.error('Error assigning warden:', error);
        alert('Failed to assign warden: ' + error.message);
        return false;
    }
}

// ============================================
// WARDEN: Get Students Waiting for Room (Integrated)
// ============================================
async function loadStudentsWaiting(wardenGender) {
    try {
        let endpoint = API_CONFIG.ENDPOINTS.WARDEN_STUDENTS_WAITING;
        if (wardenGender) {
            endpoint += `?gender=${wardenGender}`;
        }
        const response = await apiCall(endpoint);
        if (response.status === 200) {
            studentsWaitingData = response.data;
            console.log('Loaded students waiting:', studentsWaitingData);
            return studentsWaitingData;
        }
    } catch (error) {
        console.error('Error loading students:', error);
        alert('Failed to load students: ' + error.message);
        return [];
    }
}

// ============================================
// WARDEN: Get Rooms by Block (Integrated)
// ============================================
async function loadRoomsByBlock(blockId) {
    try {
        const response = await apiCall(`${API_CONFIG.ENDPOINTS.ROOMS_BY_BLOCK}/${blockId}`);
        if (response.status === 200) {
            roomsData = response.data;
            console.log('Loaded rooms for block', blockId, ':', roomsData);
            return roomsData || []; // Return empty array if no rooms
        }
        return [];
    } catch (error) {
        console.error('Error loading rooms:', error);
        alert('Failed to load rooms: ' + error.message);
        return [];
    }
}

// ============================================
// WARDEN: Allocate Room (Integrated)
// ============================================
async function allocateRoomToStudent(studentId, roomId, wardenId) {
    try {
        const response = await apiCall(
            API_CONFIG.ENDPOINTS.WARDEN_ALLOCATE_ROOM,
            'POST',
            { studentId, roomId, wardenId }
        );

        if (response.status === 200) {
            alert('✅ Room allocated successfully!');
            return true;
        }
    } catch (error) {
        console.error('Error allocating room:', error);
        alert('Failed to allocate room: ' + error.message);
        return false;
    }
}

// ============================================
// WARDEN: Room Allocation Panel (Integrated)
// ============================================
async function getWardenRoomAllocation() {
    // Get warden's gender from currentUser (assuming it's stored when logged in)
    const wardenGender = currentUser.gender; // MALE or FEMALE
    const wardenUserId = currentUser.userId;
    
    // Get warden's assigned block
    let assignedBlockId = null;
    let assignedBlockName = null;
    let wardenId = null;
    let isAssigned = false;
    
    try {
        const blockResponse = await apiCall(`${API_CONFIG.ENDPOINTS.WARDEN_ASSIGNED_BLOCK}/${wardenUserId}`);
        if (blockResponse.status === 200 && blockResponse.data.assigned) {
            assignedBlockId = blockResponse.data.blockId;
            assignedBlockName = blockResponse.data.blockName;
            wardenId = blockResponse.data.wardenId; // Get wardenId from response
            isAssigned = true;
            
            // Store wardenId in currentUser for later use
            currentUser.wardenId = wardenId;
        }
    } catch (error) {
        console.error('Error fetching assigned block:', error);
    }
    
    // If warden is not assigned to a block, show message
    if (!isAssigned) {
        return `
            <div class="mb-6">
                <h2 class="text-3xl font-bold text-gray-800">Room Allocation</h2>
                <p class="text-gray-600 mt-2">Allocate rooms to students</p>
            </div>
            
            <div class="bg-yellow-50 border-l-4 border-yellow-400 p-6 rounded-lg">
                <div class="flex items-center">
                    <i class="fas fa-exclamation-triangle text-yellow-600 text-3xl mr-4"></i>
                    <div>
                        <h3 class="text-lg font-semibold text-yellow-800">Not Assigned to a Block</h3>
                        <p class="text-yellow-700 mt-1">You have not been assigned to any block yet. Please contact the admin to assign you to a block before you can allocate rooms.</p>
                    </div>
                </div>
            </div>
        `;
    }
    
    // Load students waiting for room filtered by warden's gender
    const students = await loadStudentsWaiting(wardenGender);

    // Load rooms from warden's assigned block
    const rooms = await loadRoomsByBlock(assignedBlockId);

    return `
        <div class="mb-6">
            <h2 class="text-3xl font-bold text-gray-800">Room Allocation</h2>
            <p class="text-gray-600 mt-2">Allocate rooms to students in <span class="font-semibold text-indigo-600">${assignedBlockName}</span></p>
        </div>
        
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <!-- Students Waiting -->
            <div class="bg-white rounded-xl shadow-md p-6">
                <h3 class="text-xl font-semibold text-gray-800 mb-4">
                    <i class="fas fa-users text-indigo-600 mr-2"></i>
                    Students Waiting (${students.length})
                </h3>
                <p class="text-sm text-gray-500 mb-3">Click on a student to allocate a room</p>
                <div class="space-y-3 max-h-96 overflow-y-auto">
                    ${students.length === 0 ? `
                        <div class="text-center py-8 text-gray-500">
                            <i class="fas fa-check-circle text-4xl mb-2"></i>
                            <p>No students waiting for room allocation</p>
                        </div>
                    ` : students.map(student => `
                        <div class="border border-gray-200 rounded-lg p-4 hover:border-indigo-300 transition">
                            <div class="flex items-center justify-between">
                                <div class="flex items-center space-x-3 cursor-pointer" onclick="selectStudentForAllocation(${student.studentId}, '${student.fullName}', '${student.gender}')">
                                    <div class="w-10 h-10 bg-indigo-100 rounded-full flex items-center justify-center overflow-hidden">
                                        ${student.photoPath
                                            ? `<img src="${API_CONFIG.BASE_URL.replace('/api','')}/api/files/${student.photoPath}" class="w-10 h-10 object-cover rounded-full" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'">`
                                            : ''}
                                        <i class="fas fa-user text-indigo-600 ${student.photoPath ? 'hidden' : ''}"></i>
                                    </div>
                                    <div>
                                        <p class="font-semibold text-gray-900">${student.fullName}</p>
                                        <p class="text-xs text-gray-500">ID: ${student.studentId}</p>
                                    </div>
                                </div>
                                <div class="flex items-center gap-2">
                                    <span class="px-2 py-1 ${student.gender === 'MALE' ? 'bg-blue-100 text-blue-800' : 'bg-pink-100 text-pink-800'} rounded text-xs font-semibold">
                                        ${student.gender}
                                    </span>
                                    <button onclick="viewStudentLimitedProfile(${student.studentId}, true)"
                                        class="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 px-2 py-1 rounded-lg text-xs font-medium transition border border-indigo-200">
                                        <i class="fas fa-eye mr-1"></i>View
                                    </button>
                                </div>
                            </div>
                            <div class="mt-2 text-sm text-gray-600 cursor-pointer" onclick="selectStudentForAllocation(${student.studentId}, '${student.fullName}', '${student.gender}')">
                                <p><i class="fas fa-university mr-1"></i>${student.university || 'N/A'}</p>
                                <p><i class="fas fa-book mr-1"></i>${student.course || 'N/A'}</p>
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>
            
            <!-- Available Rooms -->
            <div class="bg-white rounded-xl shadow-md p-6">
                <h3 class="text-xl font-semibold text-gray-800 mb-4">
                    <i class="fas fa-door-open text-green-600 mr-2"></i>
                    Available Rooms
                </h3>
                <div id="selectedStudentInfo" class="hidden mb-4 p-3 bg-indigo-50 border border-indigo-200 rounded-lg">
                    <p class="text-sm text-indigo-800">
                        <i class="fas fa-user-check mr-2"></i>
                        Allocating room for: <span id="selectedStudentName" class="font-semibold"></span>
                    </p>
                </div>
                <div class="space-y-3 max-h-96 overflow-y-auto">
                    ${rooms.length === 0 ? `
                        <div class="text-center py-8 text-gray-500">
                            <i class="fas fa-door-closed text-4xl mb-2"></i>
                            <p>No rooms found in this block</p>
                            <p class="text-sm mt-2">Please contact admin to add rooms to ${assignedBlockName}</p>
                        </div>
                    ` : rooms.map(room => {
        const available = room.capacity - room.currentOccupancy;
        const isFull = available === 0;
        return `
                            <div class="border ${isFull ? 'border-gray-300 bg-gray-50' : 'border-green-300 bg-green-50'} rounded-lg p-4">
                                <div class="flex items-center justify-between">
                                    <div>
                                        <p class="font-semibold text-gray-900">Room ${room.roomNumber}</p>
                                        <p class="text-sm text-gray-600">
                                            Capacity: ${room.capacity} | 
                                            Occupied: ${room.currentOccupancy} | 
                                            Available: ${available}
                                        </p>
                                    </div>
                                    ${isFull ? `
                                        <span class="px-3 py-1 bg-red-100 text-red-800 rounded-full text-xs font-semibold">
                                            <i class="fas fa-times-circle mr-1"></i>Full
                                        </span>
                                    ` : `
                                        <button onclick="allocateRoomDirectly(${room.roomId}, '${room.roomNumber}')" 
                                                class="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm font-medium">
                                            <i class="fas fa-plus-circle mr-1"></i>Allocate
                                        </button>
                                    `}
                                </div>
                            </div>
                        `;
    }).join('')}
                </div>
            </div>
        </div>
    `;
}

// Modal functions for room allocation
let selectedStudentIdForAllocation = null;
let selectedStudentNameForAllocation = null;

// Function to select a student (called when clicking on a student card)
window.selectStudentForAllocation = function(studentId, studentName, studentGender) {
    selectedStudentIdForAllocation = studentId;
    selectedStudentNameForAllocation = studentName;
    
    // Show selected student info
    const infoDiv = document.getElementById('selectedStudentInfo');
    const nameSpan = document.getElementById('selectedStudentName');
    
    if (infoDiv && nameSpan) {
        nameSpan.textContent = studentName;
        infoDiv.classList.remove('hidden');
    }
    
    // Scroll to rooms section
    document.querySelector('.bg-white.rounded-xl.shadow-md.p-6:nth-child(2)')?.scrollIntoView({ 
        behavior: 'smooth', 
        block: 'nearest' 
    });
};

// Function to allocate room directly (called when clicking Allocate button on a room)
window.allocateRoomDirectly = async function(roomId, roomNumber) {
    if (!selectedStudentIdForAllocation) {
        alert('Please select a student first by clicking on their card');
        return;
    }
    
    const confirmed = confirm(`Allocate Room ${roomNumber} to ${selectedStudentNameForAllocation}?`);
    if (!confirmed) return;
    
    const wardenId = currentUser.wardenId; // Use the wardenId we stored earlier
    
    const success = await allocateRoomToStudent(
        selectedStudentIdForAllocation,
        roomId,
        wardenId
    );
    
    if (success) {
        // Reset selection
        selectedStudentIdForAllocation = null;
        selectedStudentNameForAllocation = null;
        
        // Reload the panel
        loadPanel('room-allocation');
    }
};

// Old modal functions (keeping for backward compatibility)
let selectedRoomIdForAllocation = null;

function showAllocateModal(roomId, roomNumber) {
    selectedRoomIdForAllocation = roomId;
    const modal = document.getElementById('allocateRoomModal');
    if (modal) {
        document.getElementById('selectedRoomNumber').textContent = `Room ${roomNumber}`;
        modal.classList.remove('hidden');
    }
}

function closeAllocateModal() {
    const modal = document.getElementById('allocateRoomModal');
    if (modal) {
        modal.classList.add('hidden');
    }
    selectedRoomIdForAllocation = null;
}

async function confirmRoomAllocation() {
    const studentId = document.getElementById('studentSelectForAllocation').value;

    if (!studentId) {
        alert('Please select a student');
        return;
    }

    const wardenId = currentUser.userId; // Assuming warden is logged in

    const success = await allocateRoomToStudent(
        parseInt(studentId),
        selectedRoomIdForAllocation,
        wardenId
    );

    if (success) {
        closeAllocateModal();
        // Reload the panel
        loadPanel('room-allocation');
    }
}

// ============================================
// UPDATE: Modified getAdminWardenApplications to use real data
// ============================================
function getAdminWardenApplications() {
    // Use real data from backend
    const applications = wardenApplicationsData;

    // The user requested total, approved, and rejected counters specifically
    const totalCount = applications.length;
    const approvedCount = applications.filter(app => app.status === 'APPROVED').length;
    const rejectedCount = applications.filter(app => app.status === 'REJECTED').length;

    return `
        <div class="mb-6">
            <h2 class="text-3xl font-bold text-gray-800">Warden Applications</h2>
            <p class="text-gray-600 mt-2">Review and manage warden applications</p>
            <button onclick="loadWardenApplications()" class="mt-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700">
                <i class="fas fa-sync-alt mr-2"></i>Refresh
            </button>
        </div>
        
        <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
            <div class="bg-gradient-to-br from-blue-500 to-blue-600 p-6 rounded-xl shadow-md text-white">
                <div class="flex items-center justify-between">
                    <div>
                        <p class="text-blue-100 text-sm">Total Applications</p>
                        <p class="text-3xl font-bold">${totalCount}</p>
                    </div>
                    <i class="fas fa-clock text-4xl opacity-50"></i>
                </div>
            </div>
            
            <div class="bg-gradient-to-br from-green-500 to-green-600 p-6 rounded-xl shadow-md text-white">
                <div class="flex items-center justify-between">
                    <div>
                        <p class="text-green-100 text-sm">Approved</p>
                        <p class="text-3xl font-bold">${approvedCount}</p>
                    </div>
                    <i class="fas fa-check-circle text-4xl opacity-50"></i>
                </div>
            </div>
            
            <div class="bg-gradient-to-br from-red-500 to-red-600 p-6 rounded-xl shadow-md text-white">
                <div class="flex items-center justify-between">
                    <div>
                        <p class="text-red-100 text-sm">Rejected</p>
                        <p class="text-3xl font-bold">${rejectedCount}</p>
                    </div>
                    <i class="fas fa-times-circle text-4xl opacity-50"></i>
                </div>
            </div>
        </div>
        
        <div class="bg-white rounded-xl shadow-md overflow-hidden">
            <div class="overflow-x-auto">
                <table class="w-full">
                    <thead class="bg-gray-50">
                        <tr>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Applicant</th>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Gender</th>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Contact</th>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Status</th>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Actions</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-gray-200">
                        ${applications.length === 0 ? `
                            <tr>
                                <td colspan="5" class="px-6 py-8 text-center text-gray-500">
                                    <i class="fas fa-inbox text-4xl mb-2"></i>
                                    <p>No applications found</p>
                                </td>
                            </tr>
                        ` : applications.map(app => `
                            <tr class="hover:bg-gray-50">
                                <td class="px-6 py-4">
                                    <p class="font-semibold text-gray-900">${app.fullName}</p>
                                    <p class="text-xs text-gray-500">Age: ${app.age}</p>
                                </td>
                                <td class="px-6 py-4">
                                    <span class="px-2 py-1 ${app.gender === 'MALE' ? 'bg-blue-100 text-blue-800' : 'bg-pink-100 text-pink-800'} rounded text-xs font-semibold">
                                        ${app.gender}
                                    </span>
                                </td>
                                <td class="px-6 py-4">
                                    <p class="text-sm">${app.email}</p>
                                    <p class="text-xs text-gray-500">${app.phone}</p>
                                </td>
                                <td class="px-6 py-4">
                                    <span class="px-3 py-1 rounded-full text-xs font-semibold ${app.status === 'PENDING' ? 'bg-yellow-100 text-yellow-800' :
            app.status === 'APPROVED' ? 'bg-green-100 text-green-800' :
                'bg-red-100 text-red-800'
        }">
                                        ${app.status}
                                    </span>
                                </td>
                                <td class="px-6 py-4">
                                    ${app.status === 'PENDING' ? `
                                        <div class="flex space-x-2">
                                            <button type="button" onclick='event.preventDefault(); approveWardenApplication(${app.applicationId}, "${app.fullName}", "${app.gender}")' 
                                                    class="px-3 py-1 bg-green-600 text-white rounded hover:bg-green-700 text-sm">
                                                <i class="fas fa-check mr-1"></i>Approve
                                            </button>
                                            <button type="button" onclick='event.preventDefault(); rejectWardenApplication(${app.applicationId}, "${app.fullName}")' 
                                                    class="px-3 py-1 bg-red-600 text-white rounded hover:bg-red-700 text-sm">
                                                <i class="fas fa-times mr-1"></i>Reject
                                            </button>
                                        </div>
                                    ` : `
                                        <span class="text-gray-500 text-sm">No actions</span>
                                    `}
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}

// ============================================
// AUTO-LOAD DATA WHEN PANELS ARE OPENED
// ============================================
const originalLoadPanel = window.loadPanel;
window.loadPanel = async function (panelId) {
    if (activePanel === panelId && panelId === 'warden-applications' && wardenApplicationsData.length > 0) return; // Prevent duplicate immediate loads for warden applications only

    activePanel = panelId;

    // Update active sidebar item
    document.querySelectorAll('.sidebar-item').forEach(item => {
        item.classList.remove('active');
        if (item.dataset.panel === panelId) {
            item.classList.add('active');
        }
    });

    const mainContent = document.getElementById('mainContent');
    mainContent.classList.remove('fade-in');

    // Use an async function block to handle the loading
    const loadContent = async () => {
        if (panelId === 'warden-applications' && currentRole === 'admin') {
            try {
                const response = await apiCall(API_CONFIG.ENDPOINTS.ADMIN_WARDEN_APPLICATIONS);
                if (response.status === 200) {
                    wardenApplicationsData = response.data;
                }
            } catch (e) {
                console.error('Initial panel data load failed', e);
            }
        }

        // Get panel content - handle both sync and async functions
        const integratedPanels = [
            'dashboard', 'manage-wardens', 'manage-rooms', 'manage-blocks',
            'payments', 'payment-history', 'payments-verification', 'notice-board',
            'attendance', 'attendance-management', 'attendance-reports', 'student-management',
            'system-reports'
        ];

        let content = '';
        if (integratedPanels.includes(panelId)) {
            mainContent.innerHTML = `<div class="p-12 text-center text-gray-400">
                <i class="fas fa-spinner fa-spin text-4xl mb-4"></i>
                <p>Loading real-time data...</p>
            </div>`;
        } else {
            try {
                content = getPanelContent(panelId);
            } catch (e) {
                console.error('getPanelContent error for panel:', panelId, e);
                mainContent.innerHTML = `<div class="p-6 text-red-500">Error loading panel: ${e.message}</div>`;
                mainContent.classList.add('fade-in');
                return;
            }
            if (content instanceof Promise) {
                mainContent.innerHTML = await content;
            } else {
                mainContent.innerHTML = content;
            }
        }
        
        mainContent.classList.add('fade-in');

        if (panelId === 'dashboard' && currentRole === 'admin') {
            await loadAdminDashboard();
        } else if (panelId === 'dashboard' && currentRole === 'student') {
            await loadStudentDashboard();
        } else if (panelId === 'dashboard' && currentRole === 'warden') {
            await loadWardenDashboard();
        } else if (panelId === 'manage-wardens' && currentRole === 'admin') {
            await loadManageWardens();
        } else if (panelId === 'manage-rooms' && currentRole === 'admin') {
            await loadManageRooms();
        } else if (panelId === 'manage-blocks' && currentRole === 'admin') {
            await loadManageRooms();
        } else if (panelId === 'payments' && currentRole === 'student') {
            await loadStudentPaymentsPanel();
        } else if (panelId === 'payment-history' && currentRole === 'student') {
            await loadStudentPaymentHistory();
        } else if (panelId === 'payments-verification' && currentRole === 'admin') {
            await loadAdminPaymentsVerification();
        } else if (panelId === 'notice-board' && currentRole === 'admin') {
            await loadAdminNoticeBoard();
        } else if (panelId === 'attendance' && currentRole === 'student') {
            await loadStudentAttendance();
        } else if (panelId === 'attendance-management' && currentRole === 'warden') {
            await loadWardenAttendance();
        } else if (panelId === 'attendance-reports' && currentRole === 'admin') {
            await loadAdminAttendanceReports();
        } else if (panelId === 'student-management' && currentRole === 'admin') {
            const html = await window.getAdminStudentManagement();
            document.getElementById('mainContent').innerHTML = html;
        } else if (panelId === 'system-reports' && currentRole === 'admin') {
            await loadAdminSystemReports();
        }
    };

    loadContent();
};

// ============================================
// ADMIN: Dashboard (Integrated)
// ============================================
async function loadAdminDashboard() {
    try {
        const response = await apiCall(API_CONFIG.ENDPOINTS.ADMIN_DASHBOARD_STATS, 'GET');
        if (response.status === 200) {
            const stats = response.data;
            const mainContent = document.getElementById('mainContent');
            if (mainContent) {
                mainContent.innerHTML = getAdminDynamicDashboardHTML(stats);
            }
        }
    } catch (error) {
        console.error('Error loading Admin Dashboard Stats:', error);
    }
}

function getAdminDynamicDashboardHTML(stats) {
    const occupancyRate = stats.totalRooms > 0
        ? Math.round((stats.allocatedStudents / (stats.totalRooms * 4)) * 100)
        : 0;
    const allocationRate = stats.totalStudents > 0
        ? Math.round((stats.allocatedStudents / stats.totalStudents) * 100)
        : 0;

    return `
        <!-- Header -->
        <div class="mb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
                <h2 class="text-3xl font-bold text-gray-800">Admin Dashboard</h2>
                <p class="text-gray-500 mt-1">Welcome back, <span class="font-semibold text-indigo-600">${currentUser.username}</span> — here's what's happening today.</p>
            </div>
            <div class="flex gap-3">
                <button onclick="loadPanel('warden-applications')" class="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition text-sm font-medium shadow">
                    <i class="fas fa-user-check"></i> Warden Applications
                    ${stats.pendingWardenApplications > 0 ? `<span class="bg-red-500 text-white text-xs rounded-full px-2 py-0.5">${stats.pendingWardenApplications}</span>` : ''}
                </button>
                <button onclick="loadPanel('manage-wardens')" class="flex items-center gap-2 bg-white border border-gray-300 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-50 transition text-sm font-medium shadow-sm">
                    <i class="fas fa-user-tie"></i> Manage Wardens
                </button>
            </div>
        </div>

        <!-- Stat Cards Row 1 -->
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-5 mb-6">
            <div class="bg-gradient-to-br from-indigo-500 to-indigo-700 text-white p-6 rounded-2xl shadow-lg cursor-pointer hover:from-indigo-600 hover:to-indigo-800 transition" onclick="loadPanel('student-management')">
                <div class="flex items-center justify-between mb-3">
                    <div class="bg-white bg-opacity-20 rounded-xl p-3">
                        <i class="fas fa-user-graduate text-2xl"></i>
                    </div>
                    <span class="text-indigo-200 text-xs font-medium uppercase tracking-wide">Students</span>
                </div>
                <p class="text-4xl font-bold">${stats.totalStudents}</p>
                <p class="text-indigo-200 text-sm mt-1">Total registered <i class="fas fa-arrow-right text-xs ml-1"></i></p>
            </div>

            <div class="bg-gradient-to-br from-emerald-500 to-emerald-700 text-white p-6 rounded-2xl shadow-lg cursor-pointer hover:from-emerald-600 hover:to-emerald-800 transition" onclick="loadPanel('manage-blocks')">
                <div class="flex items-center justify-between mb-3">
                    <div class="bg-white bg-opacity-20 rounded-xl p-3">
                        <i class="fas fa-building text-2xl"></i>
                    </div>
                    <span class="text-emerald-200 text-xs font-medium uppercase tracking-wide">Blocks</span>
                </div>
                <p class="text-4xl font-bold">${stats.totalBlocks}</p>
                <p class="text-emerald-200 text-sm mt-1">${stats.totalRooms} rooms total <i class="fas fa-arrow-right text-xs ml-1"></i></p>
            </div>

            <div class="bg-gradient-to-br from-sky-500 to-sky-700 text-white p-6 rounded-2xl shadow-lg cursor-pointer hover:from-sky-600 hover:to-sky-800 transition" onclick="viewAdminAvailableRooms()">
                <div class="flex items-center justify-between mb-3">
                    <div class="bg-white bg-opacity-20 rounded-xl p-3">
                        <i class="fas fa-door-open text-2xl"></i>
                    </div>
                    <span class="text-sky-200 text-xs font-medium uppercase tracking-wide">Available</span>
                </div>
                <p class="text-4xl font-bold">${stats.availableRooms}</p>
                <p class="text-sky-200 text-sm mt-1">Rooms with vacancies <i class="fas fa-arrow-right text-xs ml-1"></i></p>
            </div>

            <div class="bg-gradient-to-br from-violet-500 to-violet-700 text-white p-6 rounded-2xl shadow-lg cursor-pointer hover:from-violet-600 hover:to-violet-800 transition" onclick="loadPanel('manage-wardens')">
                <div class="flex items-center justify-between mb-3">
                    <div class="bg-white bg-opacity-20 rounded-xl p-3">
                        <i class="fas fa-user-tie text-2xl"></i>
                    </div>
                    <span class="text-violet-200 text-xs font-medium uppercase tracking-wide">Wardens</span>
                </div>
                <p class="text-4xl font-bold">${stats.totalWardens}</p>
                <p class="text-violet-200 text-sm mt-1">Active wardens <i class="fas fa-arrow-right text-xs ml-1"></i></p>
            </div>
        </div>

        <!-- Middle Row: Allocation Stats + Quick Actions -->
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-6">

            <!-- Allocation Overview -->
            <div class="lg:col-span-2 bg-white rounded-2xl shadow-md p-6">
                <h3 class="text-lg font-semibold text-gray-800 mb-5">Room Allocation Overview</h3>
                <div class="grid grid-cols-2 gap-4 mb-6">
                    <div class="bg-green-50 border border-green-200 rounded-xl p-4 text-center">
                        <p class="text-3xl font-bold text-green-600">${stats.allocatedStudents}</p>
                        <p class="text-sm text-green-700 mt-1 font-medium">Allocated Students</p>
                    </div>
                    <div class="bg-orange-50 border border-orange-200 rounded-xl p-4 text-center">
                        <p class="text-3xl font-bold text-orange-500">${stats.unallocatedStudents}</p>
                        <p class="text-sm text-orange-600 mt-1 font-medium">Awaiting Room</p>
                    </div>
                </div>

                <!-- Allocation Rate Bar -->
                <div class="mb-4">
                    <div class="flex justify-between text-sm text-gray-600 mb-1">
                        <span>Allocation Rate</span>
                        <span class="font-semibold text-gray-800">${allocationRate}%</span>
                    </div>
                    <div class="w-full bg-gray-100 rounded-full h-3">
                        <div class="bg-gradient-to-r from-indigo-500 to-indigo-600 h-3 rounded-full transition-all duration-700" style="width: ${allocationRate}%"></div>
                    </div>
                </div>

                <!-- Occupancy Rate Bar -->
                <div>
                    <div class="flex justify-between text-sm text-gray-600 mb-1">
                        <span>Hostel Occupancy</span>
                        <span class="font-semibold text-gray-800">${occupancyRate}%</span>
                    </div>
                    <div class="w-full bg-gray-100 rounded-full h-3">
                        <div class="h-3 rounded-full transition-all duration-700 ${occupancyRate > 80 ? 'bg-gradient-to-r from-red-400 to-red-500' : occupancyRate > 50 ? 'bg-gradient-to-r from-yellow-400 to-yellow-500' : 'bg-gradient-to-r from-emerald-400 to-emerald-500'}" style="width: ${occupancyRate}%"></div>
                    </div>
                </div>
            </div>

            <!-- Quick Actions -->
            <div class="bg-white rounded-2xl shadow-md p-6">
                <h3 class="text-lg font-semibold text-gray-800 mb-5">Quick Actions</h3>
                <div class="space-y-3">
                    <button onclick="loadPanel('student-management')" class="w-full flex items-center gap-3 p-3 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 transition text-sm font-medium">
                        <div class="w-9 h-9 bg-indigo-600 text-white rounded-lg flex items-center justify-center flex-shrink-0">
                            <i class="fas fa-users"></i>
                        </div>
                        View All Students
                    </button>
                    <button onclick="loadPanel('manage-rooms')" class="w-full flex items-center gap-3 p-3 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 transition text-sm font-medium">
                        <div class="w-9 h-9 bg-sky-500 text-white rounded-lg flex items-center justify-center flex-shrink-0">
                            <i class="fas fa-door-open"></i>
                        </div>
                        Manage Rooms
                    </button>
                    <button onclick="loadPanel('manage-blocks')" class="w-full flex items-center gap-3 p-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 transition text-sm font-medium">
                        <div class="w-9 h-9 bg-emerald-500 text-white rounded-lg flex items-center justify-center flex-shrink-0">
                            <i class="fas fa-building"></i>
                        </div>
                        Manage Blocks
                    </button>
                    <button onclick="loadPanel('warden-applications')" class="w-full flex items-center gap-3 p-3 rounded-xl bg-violet-50 hover:bg-violet-100 text-violet-700 transition text-sm font-medium">
                        <div class="w-9 h-9 bg-violet-500 text-white rounded-lg flex items-center justify-center flex-shrink-0">
                            <i class="fas fa-user-check"></i>
                        </div>
                        <span class="flex-1 text-left">Warden Applications</span>
                        ${stats.pendingWardenApplications > 0 ? `<span class="bg-red-500 text-white text-xs rounded-full px-2 py-0.5">${stats.pendingWardenApplications}</span>` : ''}
                    </button>
                    <button onclick="viewAdminAvailableRooms()" class="w-full flex items-center gap-3 p-3 rounded-xl bg-orange-50 hover:bg-orange-100 text-orange-700 transition text-sm font-medium">
                        <div class="w-9 h-9 bg-orange-500 text-white rounded-lg flex items-center justify-center flex-shrink-0">
                            <i class="fas fa-search"></i>
                        </div>
                        Find Available Rooms
                    </button>
                </div>
            </div>
        </div>

        <!-- Bottom Row: System Status -->
        <div class="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div class="bg-white rounded-2xl shadow-md p-6 flex items-center gap-4">
                <div class="w-14 h-14 bg-yellow-100 rounded-2xl flex items-center justify-center flex-shrink-0">
                    <i class="fas fa-clock text-yellow-500 text-2xl"></i>
                </div>
                <div>
                    <p class="text-2xl font-bold text-gray-800">${stats.pendingWardenApplications}</p>
                    <p class="text-sm text-gray-500">Pending Warden Applications</p>
                </div>
            </div>
            <div class="bg-white rounded-2xl shadow-md p-6 flex items-center gap-4">
                <div class="w-14 h-14 bg-green-100 rounded-2xl flex items-center justify-center flex-shrink-0">
                    <i class="fas fa-check-circle text-green-500 text-2xl"></i>
                </div>
                <div>
                    <p class="text-2xl font-bold text-gray-800">${stats.totalRooms}</p>
                    <p class="text-sm text-gray-500">Total Rooms Across All Blocks</p>
                </div>
            </div>
            <div class="bg-white rounded-2xl shadow-md p-6 flex items-center gap-4">
                <div class="w-14 h-14 bg-indigo-100 rounded-2xl flex items-center justify-center flex-shrink-0">
                    <i class="fas fa-percentage text-indigo-500 text-2xl"></i>
                </div>
                <div>
                    <p class="text-2xl font-bold text-gray-800">${allocationRate}%</p>
                    <p class="text-sm text-gray-500">Students with Room Allocated</p>
                </div>
            </div>
        </div>
    `;
}

async function viewAdminAvailableRooms() {
    try {
        const response = await apiCall(API_CONFIG.ENDPOINTS.ADMIN_AVAILABLE_ROOMS, 'GET');
        if (response.status === 200) {
            const availableRooms = response.data;
            const mainContent = document.getElementById('mainContent');
            if (mainContent) {
                mainContent.innerHTML = getAdminAvailableRoomsTableHTML(availableRooms);
            }
        }
    } catch (error) {
        console.error('Error loading Admin Available Rooms:', error);
    }
}

function getAdminAvailableRoomsTableHTML(rooms) {
    if (!rooms || rooms.length === 0) {
        return `
            <div class="mb-4">
                <button onclick="loadPanel('dashboard')" class="text-indigo-600 hover:text-indigo-800 font-medium flex items-center transition">
                    <i class="fas fa-arrow-left mr-2"></i> Back to Dashboard
                </button>
            </div>
            <div class="col-span-full py-8 text-center text-gray-500 bg-white rounded-xl shadow-md">
                <p>There are completely zero available beds throughout the entire hostel system.</p>
            </div>
        `;
    }

    return `
        <div class="mb-4">
            <button onclick="loadPanel('dashboard')" class="text-indigo-600 hover:text-indigo-800 font-medium flex items-center transition">
                <i class="fas fa-arrow-left mr-2"></i> Back to Dashboard
            </button>
        </div>
        <div class="mb-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
                <h2 class="text-3xl font-bold text-gray-800">Available Rooms Directory</h2>
                <p class="text-gray-600 mt-2">Displaying all rooms universally holding minimum 1 available vacancy, grouped by block.</p>
            </div>
        </div>
        
        <div class="bg-white rounded-xl shadow-md overflow-hidden">
            <div class="overflow-x-auto">
                <table class="w-full">
                    <thead class="bg-gray-50">
                        <tr>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Block</th>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Room Number</th>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Capacity Limit</th>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Current Guests</th>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Available Slots</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-gray-200">
                        ${rooms.map(room => {
                            const availableSpots = room.capacity - room.currentOccupancy;
                            const vacancyBadgeColor = availableSpots === room.capacity ? 'bg-green-100 text-green-800' : 'bg-blue-100 text-blue-800';
                            const vacancyText = availableSpots === room.capacity ? 'Completely Empty' : `${availableSpots} slot(s) open`;
                            return `
                                <tr class="hover:bg-gray-50 transition">
                                    <td class="px-6 py-4 text-sm font-semibold text-gray-900">${room.blockName} <span class="text-xs text-gray-500 font-normal ml-1">(${room.blockType})</span></td>
                                    <td class="px-6 py-4 text-sm font-bold text-indigo-600">${room.roomNumber}</td>
                                    <td class="px-6 py-4 text-sm text-gray-700">${room.capacity}</td>
                                    <td class="px-6 py-4 text-sm text-gray-700">${room.currentOccupancy}</td>
                                    <td class="px-6 py-4"><span class="px-3 py-1 rounded-full text-xs font-semibold ${vacancyBadgeColor}">${vacancyText}</span></td>
                                </tr>
                            `;
                        }).join('')}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}

// ============================================
// ADMIN: Student Management (Integrated)
// ============================================
async function loadAdminStudentBlocks() {
    try {
        const response = await apiCall(API_CONFIG.ENDPOINTS.ADMIN_BLOCKS_STATS, 'GET');
        if (response.status === 200) {
            const blocks = response.data;
            const mainContent = document.getElementById('mainContent');
            if (mainContent) {
                mainContent.innerHTML = getAdminStudentBlocksHTML(blocks);
            }
        }
    } catch (error) {
        console.error('Error loading Admin Student blocks:', error);
    }
}

function getAdminStudentBlocksHTML(blocks) {
    return `
        <div class="mb-6 flex justify-between items-center">
            <div>
                <h2 class="text-3xl font-bold text-gray-800">Student Management</h2>
                <p class="text-gray-600 mt-2">Select a block to explore its residing students.</p>
            </div>
        </div>
        
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            ${blocks.length === 0 ? `
                <div class="col-span-full py-8 text-center text-gray-500 bg-white rounded-xl shadow-md">
                    <p>No blocks found. Add blocks first.</p>
                </div>
            ` : blocks.map(b => `
                <div class="bg-white rounded-xl shadow-md p-6 hover:shadow-lg transition cursor-pointer border border-transparent hover:border-indigo-300 relative group" onclick="viewBlockStudents(${b.blockId}, '${b.blockName}')">
                    <div class="flex items-center justify-between mb-4">
                        <div class="flex items-center space-x-3">
                            <div class="p-3 rounded-lg ${b.blockType === 'BOYS' ? 'bg-blue-100 text-blue-600' : 'bg-pink-100 text-pink-600'}">
                                <i class="fas fa-building text-xl"></i>
                            </div>
                            <div>
                                <h3 class="text-xl font-bold text-gray-900">${b.blockName}</h3>
                                <p class="text-sm font-medium ${b.blockType === 'BOYS' ? 'text-blue-600' : 'text-pink-600'}">${b.blockType}</p>
                            </div>
                        </div>
                    </div>
                    <div class="grid grid-cols-2 gap-4 mt-4 pt-4 border-t border-gray-100">
                        <div>
                            <p class="text-xs text-gray-500 uppercase font-semibold">Total Students</p>
                            <p class="text-lg font-bold text-gray-800">${b.totalStudents || 0} / ${b.totalCapacity || 0}</p>
                        </div>
                        <div>
                            <p class="text-xs text-gray-500 uppercase font-semibold">Wardens</p>
                            <p class="text-lg font-bold text-gray-800">${b.currentWardens} / ${b.maxWardens}</p>
                        </div>
                    </div>
                    <div class="mt-4 flex justify-end">
                        <span class="text-indigo-600 text-sm font-medium flex items-center">
                            View Students <i class="fas fa-arrow-right ml-1"></i>
                        </span>
                    </div>
                </div>
            `).join('')}
        </div>
    `;
}

window.viewBlockStudents = async function(blockId, blockName) {
    try {
        const response = await apiCall(`${API_CONFIG.ENDPOINTS.ADMIN_BLOCK_STUDENTS}/${blockId}/students`, 'GET');
        if (response.status === 200) {
            const students = response.data || [];
            const mainContent = document.getElementById('mainContent');
            if (mainContent) {
                mainContent.innerHTML = renderBlockStudentTable(blockName, students);
            }
        }
    } catch (error) {
        console.error('Error loading block students:', error);
        alert('Failed to load students: ' + error.message);
    }
};

function renderBlockStudentTable(blockName, students = []) {
    return `
        <div class="mb-4">
            <button onclick="loadAdminStudentBlocks()" class="text-indigo-600 hover:text-indigo-800 font-medium flex items-center transition">
                <i class="fas fa-arrow-left mr-2"></i> Back to Blocks
            </button>
        </div>
        <div class="mb-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
                <h2 class="text-3xl font-bold text-gray-800">Students in ${blockName}</h2>
                <p class="text-gray-600 mt-2">View and manage residents in this specific block</p>
            </div>
            <div class="w-full md:w-1/3 relative">
                <i class="fas fa-search absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"></i>
                <input type="text" id="adminStudentSearch" onkeyup="filterAdminStudentTable()" placeholder="Search by name or room (e.g. 'sha' or '101')..."
                    class="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-gray-700 bg-white">
            </div>
        </div>
        
        <div class="bg-white rounded-xl shadow-md overflow-hidden">
            <div class="overflow-x-auto">
                <table class="w-full" id="adminStudentTable">
                    <thead class="bg-gray-50">
                        <tr>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Block</th>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Student Name</th>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Room Number</th>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Contact</th>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Status</th>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Actions</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-gray-200">
                        ${students.length === 0 ? `
                            <tr>
                                <td colspan="6" class="px-6 py-8 text-center text-gray-500">
                                    <p>No students found in this block</p>
                                </td>
                            </tr>
                        ` : students.map(s => `
                            <tr id="student-row-${s.studentId}" class="hover:bg-gray-50 transition student-row ${!s.adminSeen ? 'bg-red-50' : ''}" data-name="${(s.fullName || s.username || '').toLowerCase()}" data-room="${(s.roomNumber || 'N/A').toLowerCase()}">
                                <td class="px-6 py-4 text-sm text-gray-700">${blockName}</td>
                                <td class="px-6 py-4 text-sm font-semibold text-gray-900 flex items-center">
                                    ${!s.adminSeen ? `<span id="dot-${s.studentId}" class="w-2 h-2 bg-red-500 rounded-full inline-block mr-2 shadow-sm animate-pulse"></span>` : ''}
                                    ${s.fullName || s.username}
                                </td>
                                <td class="px-6 py-4 text-sm text-gray-700">${s.roomNumber || 'N/A'}</td>
                                <td class="px-6 py-4 text-sm text-gray-700">${s.phone || 'N/A'}</td>
                                <td class="px-6 py-4"><span class="px-3 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-800">Active</span></td>
                                <td class="px-6 py-4 flex items-center space-x-3 text-sm">
                                    <button onclick="viewStudentFullProfile(${s.studentId})" class="text-indigo-600 hover:text-indigo-800 font-medium border-b border-transparent hover:border-indigo-600 transition">
                                        View <i class="fas fa-chevron-right ml-1 text-xs"></i>
                                    </button>
                                    <button onclick="deleteStudentAdmin(${s.studentId})" title="Delete Student" class="text-red-500 hover:text-red-700 transition">
                                        <i class="fas fa-trash"></i>
                                    </button>
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}

window.filterAdminStudentTable = function() {
    const searchTerm = document.getElementById('adminStudentSearch').value.toLowerCase();
    const rows = document.querySelectorAll('.student-row');
    
    rows.forEach(row => {
        const name = row.getAttribute('data-name') || '';
        const room = row.getAttribute('data-room') || '';
        
        if (name.includes(searchTerm) || room.includes(searchTerm)) {
            row.style.display = '';
        } else {
            row.style.display = 'none';
        }
    });
};

window.deleteStudentAdmin = async function(studentId) {
    if (!confirm('Are you absolutely sure you want to expel this student? This will instantly revoke their login access, delete their room allocation, and discard heavy attached files, but keep their attendance and payment history for accounting purposes.')) return;
    
    document.body.style.cursor = 'wait';
    try {
        const res = await apiCall(`${API_CONFIG.ENDPOINTS.ADMIN_STUDENTS}/${studentId}`, 'DELETE');
        if (res.status === 200) {
            const row = document.getElementById(`student-row-${studentId}`);
            if (row) row.remove();
            
            // Notification
            const toast = document.createElement('div');
            toast.innerHTML = `<div class="fixed bottom-10 right-10 bg-green-600 text-white px-6 py-3 rounded-lg shadow-2xl z-50 font-bold"><i class="fas fa-check mr-2"></i> Student successfully deactivated and expelled.</div>`;
            document.body.appendChild(toast);
            setTimeout(() => toast.remove(), 4000);
        }
    } catch (err) {
        console.error('Error deleting student:', err);
        alert('Failed to delete student: ' + err.message);
    } finally {
        document.body.style.cursor = 'default';
    }
};

// ============================================
// ADMIN: Manage Rooms (Integrated)
// ============================================
async function loadManageRooms() {
    try {
        const response = await apiCall(API_CONFIG.ENDPOINTS.ADMIN_BLOCKS_STATS, 'GET');
        if (response.status === 200) {
            const blocks = response.data;
            const mainContent = document.getElementById('mainContent');
            if (mainContent) {
                mainContent.innerHTML = getAdminManageRoomsBlocksHTML(blocks);
            }
        }
    } catch (error) {
        console.error('Error loading Manage Rooms blocks:', error);
    }
}

function getAdminManageRoomsBlocksHTML(blocks) {
    return `
        <div class="mb-6 flex justify-between items-center">
            <div>
                <h2 class="text-3xl font-bold text-gray-800">Manage Blocks & Rooms</h2>
                <p class="text-gray-600 mt-2">Add new blocks, and select a block to manage its specific rooms.</p>
            </div>
            <button onclick="promptAddBlock()" class="bg-indigo-600 text-white px-6 py-3 rounded-lg hover:bg-indigo-700 transition shadow-md">
                <i class="fas fa-plus mr-2"></i>Add Block
            </button>
        </div>
        
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            ${blocks.length === 0 ? `
                <div class="col-span-full py-8 text-center text-gray-500 bg-white rounded-xl shadow-md">
                    <p>No blocks found. Add blocks first.</p>
                </div>
            ` : blocks.map(b => `
                <div class="bg-white rounded-xl shadow-md p-6 hover:shadow-lg transition cursor-pointer border border-transparent hover:border-indigo-300 relative group" onclick="viewBlockRooms(${b.blockId}, '${b.blockName}')">
                    <button onclick="event.stopPropagation(); promptDeleteBlock(${b.blockId}, '${b.blockName}')" class="absolute top-4 right-4 text-red-400 hover:text-red-700 opacity-0 group-hover:opacity-100 transition z-10" title="Delete Block">
                        <i class="fas fa-trash text-lg"></i>
                    </button>
                    <div class="flex items-center justify-between mb-4">
                        <div class="flex items-center space-x-3">
                            <div class="p-3 rounded-lg ${b.blockType === 'BOYS' ? 'bg-blue-100 text-blue-600' : 'bg-pink-100 text-pink-600'}">
                                <i class="fas fa-building text-xl"></i>
                            </div>
                            <div>
                                <h3 class="text-xl font-bold text-gray-900">${b.blockName}</h3>
                                <p class="text-sm font-medium ${b.blockType === 'BOYS' ? 'text-blue-600' : 'text-pink-600'}">${b.blockType}</p>
                            </div>
                        </div>
                    </div>
                    <div class="grid grid-cols-2 gap-4 mt-4 pt-4 border-t border-gray-100">
                        <div>
                            <p class="text-xs text-gray-500 uppercase font-semibold">Total Rooms</p>
                            <p class="text-lg font-bold text-gray-800">${b.currentRooms}</p>
                        </div>
                        <div>
                            <p class="text-xs text-gray-500 uppercase font-semibold">Wardens</p>
                            <p class="text-lg font-bold text-gray-800">${b.currentWardens} / ${b.maxWardens}</p>
                        </div>
                    </div>
                    <div class="mt-4 flex justify-end">
                        <span class="text-indigo-600 text-sm font-medium flex items-center">
                            View Rooms <i class="fas fa-arrow-right ml-1"></i>
                        </span>
                    </div>
                </div>
            `).join('')}
        </div>
    `;
}

window.viewBlockRooms = async function(blockId, blockName) {
    try {
        const response = await apiCall(`${API_CONFIG.ENDPOINTS.ROOMS_BY_BLOCK}/${blockId}`);
        if (response.status === 200) {
            const rooms = response.data || [];
            const mainContent = document.getElementById('mainContent');
            if (mainContent) {
                mainContent.innerHTML = getAdminBlockRoomsDetailsHTML(rooms, blockId, blockName);
            }
        }
    } catch (error) {
        console.error('Error loading rooms for block:', error);
        alert('Failed to load rooms: ' + error.message);
    }
};

function getAdminBlockRoomsDetailsHTML(rooms, blockId, blockName) {
    return `
        <div class="mb-6 flex justify-between items-center">
            <div>
                <button onclick="loadManageRooms()" class="text-indigo-600 hover:text-indigo-800 transition flex items-center text-sm font-medium mb-2">
                    <i class="fas fa-arrow-left mr-1"></i> Back to Blocks
                </button>
                <h2 class="text-3xl font-bold text-gray-800">${blockName} - Rooms</h2>
                <p class="text-gray-600 mt-2">Viewing all rooms in ${blockName}</p>
            </div>
            <button onclick="promptAddRoom(${blockId}, '${blockName}')" class="bg-indigo-600 text-white px-6 py-3 rounded-lg hover:bg-indigo-700 transition shadow-md">
                <i class="fas fa-plus mr-2"></i>Add Room
            </button>
        </div>
        
        <div class="bg-white rounded-xl shadow-md overflow-hidden">
            <div class="overflow-x-auto">
                <table class="w-full">
                    <thead class="bg-gray-50">
                        <tr>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Room Number</th>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Capacity</th>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Occupancy</th>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Status</th>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Actions</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-gray-200">
                        ${rooms.length === 0 ? `
                            <tr>
                                <td colspan="5" class="px-6 py-8 text-center text-gray-500">
                                    <p>No rooms found in this block</p>
                                </td>
                            </tr>
                        ` : rooms.map(r => {
                            const isFull = r.currentOccupancy >= r.capacity;
                            return `
                            <tr class="hover:bg-gray-50 transition">
                                <td class="px-6 py-4 text-sm font-bold text-gray-900">Room ${r.roomNumber}</td>
                                <td class="px-6 py-4 text-sm text-gray-700">${r.capacity} beds</td>
                                <td class="px-6 py-4 text-sm text-gray-700">${r.currentOccupancy} students</td>
                                <td class="px-6 py-4 text-sm text-gray-700">
                                    ${isFull ? `
                                        <span class="px-2 py-1 bg-red-100 text-red-800 rounded text-xs font-semibold">Full</span>
                                    ` : `
                                        <span class="px-2 py-1 bg-green-100 text-green-800 rounded text-xs font-semibold">${r.capacity - r.currentOccupancy} Available</span>
                                    `}
                                </td>
                                <td class="px-6 py-4 space-x-3">
                                    <button onclick="viewRoomStudents(${r.roomId}, '${r.roomNumber}')" class="text-blue-600 hover:text-blue-800 transition" title="Preview Students"><i class="fas fa-edit"></i></button>
                                    <button onclick="promptDeleteRoom(${r.roomId}, '${r.roomNumber}', ${blockId}, '${blockName}')" class="text-red-600 hover:text-red-800 transition"><i class="fas fa-trash"></i></button>
                                </td>
                            </tr>
                        `}).join('')}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}

async function viewRoomStudents(roomId, roomNumber) {
    try {
        const response = await apiCall(`${API_CONFIG.ENDPOINTS.ADMIN_ROOM_STUDENTS}${roomId}/students`, 'GET');
        if (response.status === 200) {
            const students = response.data;
            const modalId = 'viewRoomStudentsModal';
            let existingModal = document.getElementById(modalId);
            if (existingModal) existingModal.remove();

            const studentListHtml = students.length === 0 
                ? '<p class="text-gray-500 text-center py-4">No students are currently allocated to this room.</p>'
                : students.map(s => `
                    <div class="flex items-center justify-between p-3 border-b border-gray-100 last:border-0 hover:bg-gray-50 rounded transition">
                        <div>
                            <p class="font-semibold text-gray-800">${s.name} ${s.username ? `<span class="text-xs text-gray-500 font-normal">(@${s.username})</span>` : ''}</p>
                            <p class="text-xs text-gray-600 mt-1"><i class="fas fa-phone-alt text-gray-400 mr-1"></i> ${s.phone} &nbsp; <i class="fas fa-envelope text-gray-400 ml-2 mr-1"></i> ${s.email || 'N/A'}</p>
                        </div>
                        <span class="px-2 py-1 bg-green-100 text-green-800 rounded-full text-[10px] font-bold uppercase tracking-wider">Active</span>
                    </div>
                `).join('');

            const modalHtml = `
            <div id="${modalId}" class="fixed inset-0 bg-gray-900 bg-opacity-60 overflow-y-auto h-full w-full z-50 flex items-center justify-center fade-in backdrop-blur-sm">
                <div class="relative w-11/12 max-w-lg shadow-2xl rounded-2xl bg-white slide-in overflow-hidden">
                    <div class="bg-indigo-600 px-6 py-4 flex justify-between items-center text-white">
                        <h3 class="text-xl font-bold"><i class="fas fa-users mr-2"></i> Room ${roomNumber} Preview</h3>
                        <button onclick="document.getElementById('${modalId}').remove()" class="text-white hover:text-indigo-200 transition focus:outline-none"><i class="fas fa-times text-xl"></i></button>
                    </div>
                    <div class="p-6">
                        <h4 class="text-xs uppercase tracking-wider text-gray-500 font-bold mb-3">Allocated Residents</h4>
                        <div class="bg-white border border-gray-200 rounded-xl max-h-80 overflow-y-auto">
                            ${studentListHtml}
                        </div>
                    </div>
                    <div class="bg-gray-50 px-6 py-4 flex flex-row-reverse rounded-b-2xl">
                        <button onclick="document.getElementById('${modalId}').remove()" class="w-full inline-flex justify-center rounded-lg border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none transition sm:w-auto sm:text-sm">
                            Close Preview
                        </button>
                    </div>
                </div>
            </div>`;
            document.body.insertAdjacentHTML('beforeend', modalHtml);
        }
    } catch (error) {
        console.error('Error fetching room students:', error);
        alert('Failed to fetch student preview');
    }
}

// ============================================
// ADMIN: Add and Delete Room Handlers
// ============================================
window.promptAddRoom = function(blockId, blockName) {
    const modalId = 'addRoomModal';
    let existingModal = document.getElementById(modalId);
    if (existingModal) existingModal.remove();

    const modalHtml = `
    <div id="${modalId}" class="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50 flex items-center justify-center fade-in">
        <div class="relative p-6 border w-[400px] shadow-2xl rounded-xl bg-white slide-in">
            <div class="mt-3 text-center">
                <div class="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-indigo-100 mb-4">
                    <i class="fas fa-door-open text-indigo-600 text-xl"></i>
                </div>
                <h3 class="text-xl leading-6 font-bold text-gray-900 mb-4">Add Room to ${blockName}</h3>
                <form id="addRoomForm" class="text-left py-2 space-y-4">
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-1">Room Number</label>
                        <input type="text" id="newRoomNumber" required placeholder="e.g. 101"
                            class="w-full border-gray-300 rounded-lg shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 p-2.5 border text-gray-700">
                    </div>
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-1">Capacity (Beds)</label>
                        <input type="number" id="newRoomCapacity" value="2" min="1" max="4" required
                            class="w-full border-gray-300 rounded-lg shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 p-2.5 border text-gray-700">
                        <div id="feeInfoBanner" class="hidden mt-2 p-3 bg-indigo-50 border border-indigo-200 rounded-lg text-sm text-indigo-800 flex items-center gap-2">
                            <i class="fas fa-tag text-indigo-500"></i>
                            <span id="feeInfoText"></span>
                        </div>
                    </div>
                </form>
                <div class="flex justify-center space-x-3 mt-6">
                    <button id="cancelAddRoomBtn" type="button" class="px-5 py-2.5 bg-gray-100 text-gray-700 font-medium rounded-lg hover:bg-gray-200 transition">Cancel</button>
                    <button id="confirmAddRoomBtn" type="button" class="px-5 py-2.5 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-700 transition shadow-md flex items-center">
                        <i class="fas fa-check mr-2"></i> Add Room
                    </button>
                </div>
            </div>
        </div>
    </div>
    `;

    document.body.insertAdjacentHTML('beforeend', modalHtml);

    document.getElementById('cancelAddRoomBtn').addEventListener('click', () => {
        document.getElementById(modalId).remove();
    });

    // Fee auto-fill on capacity change
    const capacityInput = document.getElementById('newRoomCapacity');
    const feeInfoBanner = document.getElementById('feeInfoBanner');
    const feeInfoText = document.getElementById('feeInfoText');

    const fetchFeeInfo = async (capacity) => {
        if (!capacity || capacity < 1 || capacity > 4) {
            feeInfoBanner.classList.add('hidden');
            return;
        }
        try {
            const res = await apiCall(`${API_CONFIG.ENDPOINTS.FEE_CONFIG}/${capacity}`);
            const fee = res.data;
            feeInfoText.textContent = `${fee.sharingType} sharing — ₹${Number(fee.monthlyFee).toLocaleString()}/month (₹${Number(fee.dailyFee).toFixed(2)}/day)`;
            feeInfoBanner.classList.remove('hidden');
        } catch {
            feeInfoBanner.classList.add('hidden');
        }
    };

    // Fetch on load for default value (2)
    fetchFeeInfo(2);

    capacityInput.addEventListener('input', () => {
        fetchFeeInfo(parseInt(capacityInput.value));
    });

    document.getElementById('confirmAddRoomBtn').addEventListener('click', async () => {
        const roomNumber = document.getElementById('newRoomNumber').value.trim();
        const capacityStr = document.getElementById('newRoomCapacity').value;

        if (!roomNumber) {
            alert('Please enter a room number.');
            return;
        }

        const capacity = parseInt(capacityStr, 10);
        if (isNaN(capacity) || capacity < 1) {
            alert('Please enter a valid capacity.');
            return;
        }
        
        if (capacity > 4) {
            alert('Room capacity cannot exceed 4 beds.');
            return;
        }

        try {
            document.getElementById(modalId).remove();
            const data = { roomNumber, capacity };
            const endpoint = `${API_CONFIG.ENDPOINTS.ADMIN_ADD_ROOM}/${blockId}/rooms`;
            const response = await apiCall(endpoint, 'POST', data);
            
            if (response.status === 200) {
                alert(`Room ${roomNumber} added successfully to ${blockName}!`);
                await viewBlockRooms(blockId, blockName);
            }
        } catch (error) {
            console.error('Error creating room:', error);
            alert(error.message || 'Failed to create room. Please try again.');
        }
    });
};

window.promptDeleteRoom = async function(roomId, roomNumber, blockId, blockName) {
    if (!confirm(`Are you absolutely sure you want to delete Room ${roomNumber}? This cannot be undone.`)) {
        return;
    }
    
    try {
        const endpoint = `${API_CONFIG.ENDPOINTS.ADMIN_DELETE_ROOM}/${roomId}`;
        const response = await apiCall(endpoint, 'DELETE');
        if (response.status === 200) {
            alert(`✅ Room ${roomNumber} was deleted successfully.`);
            await viewBlockRooms(blockId, blockName);
        }
    } catch (error) {
        console.error('Error deleting room:', error);
        alert(error.message || 'Failed to delete room.');
    }
};

// ============================================
// ADMIN: Manage Approved Wardens (Integrated)
// ============================================
async function loadManageWardens() {
    try {
        const response = await apiCall(API_CONFIG.ENDPOINTS.ADMIN_WARDENS);

        if (response.status === 200) {
            const wardens = response.data;
            const mainContent = document.getElementById('mainContent');

            if (!mainContent) return;

            mainContent.innerHTML = `
                <div class="mb-6 flex justify-between items-center">
                    <div>
                        <h2 class="text-3xl font-bold text-gray-800">Manage Wardens</h2>
                        <p class="text-gray-600 mt-2">Add and manage wardens</p>
                    </div>
                </div>
                
                <div class="bg-white rounded-xl shadow-md overflow-hidden">
                    <div class="overflow-x-auto">
                        <table class="w-full">
                            <thead class="bg-gray-50">
                                <tr>
                                    <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Warden Name</th>
                                    <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Contact</th>
                                    <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Assigned Block</th>
                                    <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Email</th>
                                    <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Actions</th>
                                </tr>
                            </thead>
                            <tbody class="divide-y divide-gray-200">
                                ${wardens.length === 0 ? `
                                    <tr>
                                        <td colspan="5" class="px-6 py-8 text-center text-gray-500">
                                            <i class="fas fa-users-slash text-4xl mb-2"></i>
                                            <p>No approved wardens found.</p>
                                        </td>
                                    </tr>
                                ` : wardens.map(warden => `
                                    <tr class="hover:bg-gray-50 transition">
                                        <td class="px-6 py-4 text-sm font-semibold text-gray-900">${warden.fullName}</td>
                                        <td class="px-6 py-4 text-sm text-gray-700">${warden.phone}</td>
                                        <td class="px-6 py-4 text-sm text-gray-700">
                                            ${warden.assignedBlock ? `
                                                <span class="px-2 py-1 bg-green-100 text-green-800 rounded text-xs font-semibold">
                                                    ${warden.assignedBlock}
                                                </span>
                                            ` : `
                                                <span class="px-2 py-1 bg-yellow-100 text-yellow-800 rounded text-xs font-semibold">
                                                    Unassigned
                                                </span>
                                            `}
                                        </td>
                                        <td class="px-6 py-4 text-sm text-gray-700">${warden.email}</td>
                                        <td class="px-6 py-4 space-x-2">
                                            ${!warden.assignedBlock ? `
                                                <button type="button" onclick="event.preventDefault(); promptAssignBlock(${warden.wardenId}, '${warden.fullName}', '${warden.gender}')" class="text-indigo-600 hover:text-indigo-800 transition text-sm font-semibold border border-indigo-600 rounded px-3 py-1">
                                                    Assign Block
                                                </button>
                                            ` : `
                                                <button type="button" onclick="event.preventDefault(); promptReassignBlock(${warden.wardenId}, '${warden.fullName}', '${warden.gender}', '${warden.assignedBlock}', ${warden.assignedBlockId})" class="text-blue-600 hover:text-blue-800 transition text-sm font-semibold border border-blue-600 rounded px-3 py-1">
                                                    <i class="fas fa-exchange-alt mr-1"></i>Reassign
                                                </button>
                                            `}
                                            <button type="button" onclick="confirmDeactivateWarden(${warden.wardenId}, '${warden.fullName.replace(/'/g, "\\'")}')"
                                                class="text-orange-600 hover:text-orange-800 transition text-sm font-semibold border border-orange-500 rounded px-3 py-1 ${warden.isActive === false ? 'opacity-40 cursor-not-allowed' : ''}"
                                                ${warden.isActive === false ? 'disabled title="Already deactivated"' : ''}>
                                                <i class="fas fa-user-slash mr-1"></i>${warden.isActive === false ? 'Deactivated' : 'Deactivate'}
                                            </button>
                                        </td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
            `;
        }
    } catch (error) {
        console.error('Error loading Manage Wardens:', error);
    }
}

// Function to prompt block assignment using native prompt (similar to location permission popup)
window.promptAssignBlock = async function (wardenId, wardenName, wardenGender) {
    try {
        const response = await apiCall(`${API_CONFIG.ENDPOINTS.BLOCKS_BY_GENDER}/${wardenGender}`);
        if (response.status === 200) {
            const blocks = response.data;
            if (blocks.length === 0) {
                alert(`No available blocks for gender: ${wardenGender}`);
                return;
            }

            // Create and inject custom modal
            const modalId = 'assignBlockModal';
            let existingModal = document.getElementById(modalId);
            if (existingModal) {
                existingModal.remove();
            }

            const optionsHtml = blocks.map(b => `<option value="${b.blockId}">${b.blockName} (Rooms: ${b.totalRooms || 0})</option>`).join('');

            const modalHtml = `
            <div id="${modalId}" class="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50 flex items-center justify-center fade-in">
                <div class="relative p-6 border w-96 shadow-2xl rounded-xl bg-white slide-in">
                    <div class="mt-3 text-center">
                        <div class="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-indigo-100 mb-4">
                            <i class="fas fa-building text-indigo-600 text-xl"></i>
                        </div>
                        <h3 class="text-xl leading-6 font-bold text-gray-900">Assign Block</h3>
                        <div class="mt-2 py-3">
                            <p class="text-sm text-gray-500 mb-4">
                                Select a block to assign for <strong>${wardenName}</strong> (${wardenGender})
                            </p>
                            <select id="selectedBlockId" class="w-full border-gray-300 rounded-lg shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 mb-4 p-3 border text-gray-700 bg-gray-50">
                                ${optionsHtml}
                            </select>
                        </div>
                        <div class="flex justify-center space-x-3 mt-4">
                            <button id="cancelAssignBtn" type="button" class="px-5 py-2.5 bg-gray-100 text-gray-700 font-medium rounded-lg hover:bg-gray-200 transition">Cancel</button>
                            <button id="confirmAssignBtn" type="button" class="px-5 py-2.5 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-700 transition shadow-md flex items-center">
                                <i class="fas fa-check mr-2"></i> Confirm Assignment
                            </button>
                        </div>
                    </div>
                </div>
            </div>
            `;

            document.body.insertAdjacentHTML('beforeend', modalHtml);

            document.getElementById('cancelAssignBtn').addEventListener('click', () => {
                document.getElementById(modalId).remove();
            });

            document.getElementById('confirmAssignBtn').addEventListener('click', async () => {
                const blockId = document.getElementById('selectedBlockId').value;
                document.getElementById(modalId).remove();

                try {
                    const data = { wardenId, blockId: parseInt(blockId, 10) };
                    const assignResponse = await apiCall(API_CONFIG.ENDPOINTS.ADMIN_ASSIGN_WARDEN, 'POST', data);

                    if (assignResponse.status === 200) {
                        alert('Warden assigned successfully!');
                        await loadManageWardens();
                    } else {
                        alert('Error: ' + (assignResponse.data?.message || assignResponse.message || 'Unknown error'));
                    }
                } catch (error) {
                    console.error('Error assigning:', error);
                    alert(error.message || 'Failed to communicate with the server.');
                }
            });
        }
    } catch (error) {
        console.error('Error fetching blocks:', error);
        alert('Failed to communicate with the server.');
    }
};

// Function to prompt block reassignment
window.promptReassignBlock = async function (wardenId, wardenName, wardenGender, currentBlockName, currentBlockId) {
    try {
        const response = await apiCall(`${API_CONFIG.ENDPOINTS.BLOCKS_BY_GENDER}/${wardenGender}`);
        if (response.status === 200) {
            const blocks = response.data;
            if (blocks.length === 0) {
                alert(`No available blocks for gender: ${wardenGender}`);
                return;
            }

            // Create and inject custom modal
            const modalId = 'reassignBlockModal';
            let existingModal = document.getElementById(modalId);
            if (existingModal) {
                existingModal.remove();
            }

            const optionsHtml = blocks.map(b => 
                `<option value="${b.blockId}" ${b.blockId === currentBlockId ? 'selected' : ''}>${b.blockName} (Rooms: ${b.totalRooms || 0})</option>`
            ).join('');

            const modalHtml = `
            <div id="${modalId}" class="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50 flex items-center justify-center fade-in">
                <div class="relative p-6 border w-96 shadow-2xl rounded-xl bg-white slide-in">
                    <div class="mt-3 text-center">
                        <div class="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-yellow-100 mb-4">
                            <i class="fas fa-exchange-alt text-yellow-600 text-xl"></i>
                        </div>
                        <h3 class="text-xl leading-6 font-bold text-gray-900">Reassign Block</h3>
                        <div class="mt-2 py-3">
                            <p class="text-sm text-gray-500 mb-2">
                                Reassign block for <strong>${wardenName}</strong> (${wardenGender})
                            </p>
                            <p class="text-xs text-gray-400 mb-4">
                                Current: <strong>${currentBlockName}</strong>
                            </p>
                            <select id="selectedBlockId" class="w-full border-gray-300 rounded-lg shadow-sm focus:border-yellow-500 focus:ring-1 focus:ring-yellow-500 mb-4 p-3 border text-gray-700 bg-gray-50">
                                ${optionsHtml}
                            </select>
                        </div>
                        <div class="flex justify-center space-x-3 mt-4">
                            <button id="cancelReassignBtn" type="button" class="px-5 py-2.5 bg-gray-100 text-gray-700 font-medium rounded-lg hover:bg-gray-200 transition">Cancel</button>
                            <button id="confirmReassignBtn" type="button" class="px-5 py-2.5 bg-yellow-600 text-white font-medium rounded-lg hover:bg-yellow-700 transition shadow-md flex items-center">
                                <i class="fas fa-check mr-2"></i> Confirm Reassignment
                            </button>
                        </div>
                    </div>
                </div>
            </div>
            `;

            document.body.insertAdjacentHTML('beforeend', modalHtml);

            document.getElementById('cancelReassignBtn').addEventListener('click', () => {
                document.getElementById(modalId).remove();
            });

            document.getElementById('confirmReassignBtn').addEventListener('click', async () => {
                const blockId = document.getElementById('selectedBlockId').value;
                
                if (parseInt(blockId, 10) === currentBlockId) {
                    alert('Please select a different block to reassign.');
                    return;
                }
                
                document.getElementById(modalId).remove();

                try {
                    const data = { wardenId, blockId: parseInt(blockId, 10) };
                    const assignResponse = await apiCall(API_CONFIG.ENDPOINTS.ADMIN_ASSIGN_WARDEN, 'POST', data);

                    if (assignResponse.status === 200) {
                        alert('Warden reassigned successfully!');
                        await loadManageWardens();
                    } else {
                        alert('Error: ' + (assignResponse.data?.message || assignResponse.message || 'Unknown error'));
                    }
                } catch (error) {
                    console.error('Error reassigning:', error);
                    alert(error.message || 'Failed to communicate with the server.');
                }
            });
        }
    } catch (error) {
        console.error('Error fetching blocks:', error);
        alert('Failed to communicate with the server.');
    }
};


// ============================================
// STUDENT: Profile with Room Details (Integrated)
// ============================================
async function getStudentProfile() {
    const userId = currentUser.userId;
    
    try {
        const response = await apiCall(`${API_CONFIG.ENDPOINTS.STUDENT_PROFILE}/${userId}`);
        
        if (response.status === 200) {
            const profile = response.data;
            
            return `
                <div class="mb-6">
                    <h2 class="text-3xl font-bold text-gray-800">My Profile</h2>
                    <p class="text-gray-600 mt-2">View your information and room details</p>
                </div>
                
                <div class="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
                    <!-- Profile Card -->
                    <div class="lg:col-span-1">
                        <div class="bg-white p-6 rounded-xl shadow-md">
                            <div class="text-center">
                                ${profile.photoPath
                                    ? `<img src="${API_CONFIG.BASE_URL.replace('/api','')}/api/files/${profile.photoPath}"
                                            onerror="this.src='https://ui-avatars.com/api/?name=${encodeURIComponent(profile.fullName)}&background=4F46E5&color=fff&size=128'"
                                            class="w-32 h-32 rounded-full mx-auto mb-4 border-4 border-indigo-100 object-cover">`
                                    : `<img src="https://ui-avatars.com/api/?name=${encodeURIComponent(profile.fullName)}&background=4F46E5&color=fff&size=128"
                                            class="w-32 h-32 rounded-full mx-auto mb-4 border-4 border-indigo-100">`
                                }
                                <h3 class="text-xl font-bold text-gray-800">${profile.fullName}</h3>
                                <p class="text-gray-600 text-sm">Student ID: ${profile.studentId}</p>
                                <span class="inline-block mt-2 px-3 py-1 ${profile.gender === 'MALE' ? 'bg-blue-100 text-blue-800' : 'bg-pink-100 text-pink-800'} rounded-full text-xs font-semibold">
                                    ${profile.gender}
                                </span>

                                <!-- Photo upload section -->
                                <div class="mt-5 border-t pt-4">
                                    ${!profile.photoPath ? `
                                    <div class="mb-3 bg-yellow-50 border border-yellow-200 rounded-lg px-3 py-2 text-xs text-yellow-700 flex items-center gap-2">
                                        <i class="fas fa-exclamation-circle"></i>
                                        No passport photo uploaded yet
                                    </div>` : ''}
                                    <label class="block text-xs font-medium text-gray-600 mb-2">
                                        ${profile.photoPath ? 'Update Passport Photo' : 'Upload Passport Photo'}
                                    </label>
                                    <input type="file" id="profilePhotoInput" accept="image/*" class="hidden" onchange="previewProfilePhoto(this)">
                                    <label for="profilePhotoInput" class="cursor-pointer inline-flex items-center gap-2 px-4 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg text-xs font-medium transition border border-indigo-200">
                                        <i class="fas fa-camera"></i> Choose Photo
                                    </label>
                                    <div id="profilePhotoPreviewBox" class="hidden mt-3">
                                        <img id="profilePhotoPreviewImg" src="" class="w-20 h-20 rounded-full mx-auto object-cover border-2 border-indigo-300 mb-2">
                                        <p id="profilePhotoPreviewName" class="text-xs text-gray-500 mb-2"></p>
                                        <button onclick="submitProfilePhoto(${profile.studentId})"
                                            class="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-1.5 rounded-lg text-xs font-semibold transition">
                                            <i class="fas fa-upload mr-1"></i> Save Photo
                                        </button>
                                    </div>
                                    <p id="profilePhotoError" class="hidden text-xs text-red-500 mt-1"></p>
                                </div>
                            </div>
                        </div>
                    </div>
                    
                    <!-- Details -->
                    <div class="lg:col-span-2">
                        <div class="bg-white p-6 rounded-xl shadow-md mb-6">
                            <h3 class="text-lg font-semibold text-gray-800 mb-4">
                                <i class="fas fa-user mr-2 text-indigo-600"></i>Personal Information
                            </h3>
                            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label class="block text-gray-600 text-sm mb-1">Email</label>
                                    <p class="text-gray-900 font-medium">${profile.email}</p>
                                </div>
                                <div>
                                    <label class="block text-gray-600 text-sm mb-1">Phone</label>
                                    <p class="text-gray-900 font-medium">${profile.phone}</p>
                                </div>
                                <div>
                                    <label class="block text-gray-600 text-sm mb-1">University</label>
                                    <p class="text-gray-900 font-medium">${profile.university || 'N/A'}</p>
                                </div>
                                <div>
                                    <label class="block text-gray-600 text-sm mb-1">Course</label>
                                    <p class="text-gray-900 font-medium">${profile.course || 'N/A'}</p>
                                </div>
                                <div class="md:col-span-2">
                                    <label class="block text-gray-600 text-sm mb-1">Address</label>
                                    <p class="text-gray-900 font-medium">${profile.address || 'N/A'}</p>
                                </div>
                            </div>
                        </div>
                        
                        <!-- Room Allocation Details -->
                        <div class="bg-white p-6 rounded-xl shadow-md">
                            <h3 class="text-lg font-semibold text-gray-800 mb-4">
                                <i class="fas fa-door-open mr-2 text-green-600"></i>Room Allocation
                            </h3>
                            ${profile.hasRoomAllocation ? `
                                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div class="bg-green-50 border border-green-200 p-4 rounded-lg">
                                        <label class="block text-green-700 text-sm mb-1">Room Number</label>
                                        <p class="text-2xl font-bold text-green-800">${profile.roomNumber}</p>
                                    </div>
                                    <div class="bg-blue-50 border border-blue-200 p-4 rounded-lg">
                                        <label class="block text-blue-700 text-sm mb-1">Block</label>
                                        <p class="text-2xl font-bold text-blue-800">${profile.blockName}</p>
                                    </div>
                                    <div>
                                        <label class="block text-gray-600 text-sm mb-1">Warden Name</label>
                                        <p class="text-gray-900 font-medium">${profile.wardenName}</p>
                                    </div>
                                    <div>
                                        <label class="block text-gray-600 text-sm mb-1">Warden Contact</label>
                                        <p class="text-gray-900 font-medium">${profile.wardenPhone}</p>
                                    </div>
                                    <div>
                                        <label class="block text-gray-600 text-sm mb-1">Allocation Date</label>
                                        <p class="text-gray-900 font-medium">${new Date(profile.allocationDate).toLocaleDateString()}</p>
                                    </div>
                                    <div>
                                        <label class="block text-gray-600 text-sm mb-1">Room Occupancy</label>
                                        <p class="text-gray-900 font-medium">${profile.currentOccupancy} / ${profile.roomCapacity} beds</p>
                                    </div>
                                </div>
                            ` : `
                                <div class="bg-yellow-50 border-l-4 border-yellow-400 p-4 rounded-lg">
                                    <div class="flex items-center">
                                        <i class="fas fa-exclamation-triangle text-yellow-600 text-2xl mr-3"></i>
                                        <div>
                                            <h4 class="text-yellow-800 font-semibold">No Room Allocated</h4>
                                            <p class="text-yellow-700 text-sm mt-1">You have not been assigned a room yet. Please wait for the warden to allocate a room to you.</p>
                                        </div>
                                    </div>
                                </div>
                            `}
                        </div>
                    </div>
                </div>
            `;
        }
    } catch (error) {
        console.error('Error loading student profile:', error);
        return `
            <div class="bg-red-50 border-l-4 border-red-400 p-4 rounded-lg">
                <p class="text-red-800">Failed to load profile: ${error.message}</p>
            </div>
        `;
    }
}


// Override the student profile function from app.js
window.getStudentProfile = getStudentProfile;


// ============================================
// INTEGRATED: Render Profile Sidebar with Real Data
// ============================================
async function renderProfileSidebar() {
    const userId = currentUser.userId;
    const role = currentUser.role.toLowerCase();
    
    // Set basic info from currentUser
    document.getElementById('profileName').textContent = currentUser.username || 'User';
    document.getElementById('profileRole').textContent = role.charAt(0).toUpperCase() + role.slice(1);
    
    let details = '<div class="bg-gray-50 p-4 rounded-lg">';
    
    try {
        if (role === 'student') {
            // Fetch student profile with room details
            const response = await apiCall(`${API_CONFIG.ENDPOINTS.STUDENT_PROFILE}/${userId}`);
            if (response.status === 200) {
                const profile = response.data;
                
                details += `
                    <p class="text-sm text-gray-600 mb-2"><i class="fas fa-envelope mr-2"></i>${profile.email}</p>
                    <p class="text-sm text-gray-600"><i class="fas fa-phone mr-2"></i>${profile.phone}</p>
                    <p class="text-sm text-gray-600 mt-2"><i class="fas fa-id-card mr-2"></i>ID: ${profile.studentId}</p>
                `;
                
                if (profile.hasRoomAllocation) {
                    details += `
                        <p class="text-sm text-gray-600 mt-2"><i class="fas fa-door-open mr-2"></i>Room ${profile.roomNumber}</p>
                        <p class="text-sm text-gray-600 mt-2"><i class="fas fa-building mr-2"></i>${profile.blockName}</p>
                    `;
                } else {
                    details += `
                        <p class="text-sm text-gray-500 mt-2"><i class="fas fa-door-open mr-2"></i>Room: Not Allocated</p>
                    `;
                }
            }
        } else if (role === 'warden') {
            // Fetch warden's assigned block
            const response = await apiCall(`${API_CONFIG.ENDPOINTS.WARDEN_ASSIGNED_BLOCK}/${userId}`);
            if (response.status === 200) {
                const blockInfo = response.data;
                
                details += `
                    <p class="text-sm text-gray-600 mb-2"><i class="fas fa-envelope mr-2"></i>${currentUser.email || 'N/A'}</p>
                    <p class="text-sm text-gray-600"><i class="fas fa-phone mr-2"></i>${currentUser.phone || 'N/A'}</p>
                `;
                
                if (blockInfo.assigned) {
                    details += `
                        <p class="text-sm text-gray-600 mt-2"><i class="fas fa-building mr-2"></i>${blockInfo.blockName}</p>
                    `;
                } else {
                    details += `
                        <p class="text-sm text-gray-500 mt-2"><i class="fas fa-building mr-2"></i>Block: Not Assigned</p>
                    `;
                }
            }
        } else if (role === 'admin') {
            details += `
                <p class="text-sm text-gray-600 mb-2"><i class="fas fa-envelope mr-2"></i>admin@hostelstay.com</p>
                <p class="text-sm text-gray-600"><i class="fas fa-shield-alt mr-2"></i>System Administrator</p>
            `;
        }
    } catch (error) {
        console.error('Error loading profile sidebar:', error);
        details += `<p class="text-sm text-red-600">Error loading profile details</p>`;
    }
    
    details += '</div>';
    document.getElementById('profileDetails').innerHTML = details;
}

// Override the original function
window.renderProfileSidebar = renderProfileSidebar;


// ============================================
// STUDENT SETTINGS: Update Username and Password
// ============================================

// Setup settings modal
document.addEventListener('DOMContentLoaded', function() {
    const openSettingsBtn = document.getElementById('openSettingsBtn');
    const closeSettingsBtn = document.getElementById('closeSettingsBtn');
    const settingsModal = document.getElementById('settingsModal');
    
    if (openSettingsBtn) {
        openSettingsBtn.addEventListener('click', function() {
            settingsModal.classList.remove('hidden');
        });
    }
    
    if (closeSettingsBtn) {
        closeSettingsBtn.addEventListener('click', function() {
            settingsModal.classList.add('hidden');
        });
    }
    
    // Close modal when clicking outside
    settingsModal.addEventListener('click', function(e) {
        if (e.target === settingsModal) {
            settingsModal.classList.add('hidden');
        }
    });
    
    // Handle username update
    const updateUsernameForm = document.getElementById('updateUsernameForm');
    if (updateUsernameForm) {
        updateUsernameForm.addEventListener('submit', handleUpdateUsername);
    }
    
    // Handle password update
    const updatePasswordForm = document.getElementById('updatePasswordForm');
    if (updatePasswordForm) {
        updatePasswordForm.addEventListener('submit', handleUpdatePassword);
    }
});

async function handleUpdateUsername(e) {
    e.preventDefault();
    
    const newUsername = document.getElementById('newUsername').value.trim();
    const userId = currentUser.userId;
    
    if (!newUsername) {
        alert('Please enter a new username');
        return;
    }
    
    try {
        const response = await apiCall(
            `${API_CONFIG.ENDPOINTS.STUDENT_UPDATE_USERNAME}/${userId}`,
            'PUT',
            { newUsername }
        );
        
        if (response.status === 200) {
            alert('✅ Username updated successfully! Please login again with your new username.');
            // Update currentUser
            currentUser.username = newUsername;
            // Close modal and logout
            document.getElementById('settingsModal').classList.add('hidden');
            logout();
        }
    } catch (error) {
        console.error('Error updating username:', error);
        alert('Failed to update username: ' + error.message);
    }
}

async function handleUpdatePassword(e) {
    e.preventDefault();
    
    const currentPassword = document.getElementById('currentPassword').value;
    const newPassword = document.getElementById('newPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    const userId = currentUser.userId;
    
    // Validate passwords match
    if (newPassword !== confirmPassword) {
        alert('New passwords do not match!');
        return;
    }
    
    // Validate password length
    if (newPassword.length < 6) {
        alert('New password must be at least 6 characters long');
        return;
    }
    
    try {
        const response = await apiCall(
            `${API_CONFIG.ENDPOINTS.STUDENT_UPDATE_PASSWORD}/${userId}`,
            'PUT',
            { currentPassword, newPassword }
        );
        
        if (response.status === 200) {
            alert('✅ Password updated successfully! Please login again with your new password.');
            // Clear form
            document.getElementById('updatePasswordForm').reset();
            // Close modal and logout
            document.getElementById('settingsModal').classList.add('hidden');
            logout();
        }
    } catch (error) {
        console.error('Error updating password:', error);
        alert('Failed to update password: ' + error.message);
    }
}

// ============================================
// INTEGRATED ROOM CHANGE LOGIC
// ============================================

window.getStudentRoomChangeRequest = async function() {
    const userId = currentUser.userId;
    try {
        // Fetch profile to get current room and block
        const profileRes = await apiCall(`${API_CONFIG.ENDPOINTS.STUDENT_PROFILE}/${userId}`);
        const profile = profileRes.status === 200 ? profileRes.data : {};
        
        // Fetch vacant rooms
        const vacantRes = await apiCall(`${API_CONFIG.ENDPOINTS.STUDENT_VACANT_ROOMS}/${userId}`);
        const vacantRooms = vacantRes.status === 200 ? vacantRes.data : [];
        
        // Fetch pending requests count and history
        const requestsRes = await apiCall(`${API_CONFIG.ENDPOINTS.STUDENT_ROOM_CHANGE_REQUESTS}/${userId}`);
        const requests = requestsRes.status === 200 ? requestsRes.data : [];
        const pendingCount = requests.filter(r => r.status.toLowerCase() === 'pending').length;
        
        const vacantOptions = vacantRooms.map(r => `<option value="${r.roomId}">Room ${r.roomNumber} (${r.capacity} beds - ${r.availableBeds} available)</option>`).join('');
        
        const historyRows = requests.map(r => `
            <tr class="hover:bg-gray-50 transition">
                <td class="px-6 py-4 text-sm text-gray-900">${r.id}</td>
                <td class="px-6 py-4 text-sm text-gray-900">${r.currentRoomNumber}</td>
                <td class="px-6 py-4 text-sm text-gray-900">${r.requestedRoomNumber}</td>
                <td class="px-6 py-4 text-sm text-gray-700 max-w-xs truncate">${r.reason}</td>
                <td class="px-6 py-4">
                    <span class="px-3 py-1 rounded-full text-xs font-semibold ${r.status.toLowerCase() === 'pending' ? 'bg-yellow-100 text-yellow-800' : (r.status.toLowerCase() === 'approved' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800')}">${r.status.charAt(0).toUpperCase() + r.status.slice(1)}</span>
                </td>
                <td class="px-6 py-4 text-sm text-gray-600">${r.requestDate}</td>
            </tr>
        `).join('');

        return `
        <div class="mb-6">
            <h2 class="text-3xl font-bold text-gray-800">Room Change Request</h2>
            <p class="text-gray-600 mt-2">Request to change or swap your room</p>
        </div>
        
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
            <div class="bg-white p-6 rounded-xl shadow-md">
                <div class="flex items-center space-x-4">
                    <div class="w-12 h-12 bg-indigo-100 rounded-full flex items-center justify-center">
                        <i class="fas fa-door-open text-indigo-600 text-xl"></i>
                    </div>
                    <div>
                        <p class="text-gray-600 text-sm">Current Room</p>
                        <p class="text-2xl font-bold text-indigo-600">${profile.roomNumber || 'None'}</p>
                    </div>
                </div>
            </div>
            
            <div class="bg-white p-6 rounded-xl shadow-md">
                <div class="flex items-center space-x-4">
                    <div class="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                        <i class="fas fa-building text-green-600 text-xl"></i>
                    </div>
                    <div>
                        <p class="text-gray-600 text-sm">Current Block</p>
                        <p class="text-2xl font-bold text-green-600">${profile.blockName || 'None'}</p>
                    </div>
                </div>
            </div>
            
            <div class="bg-white p-6 rounded-xl shadow-md">
                <div class="flex items-center space-x-4">
                    <div class="w-12 h-12 bg-yellow-100 rounded-full flex items-center justify-center">
                        <i class="fas fa-exchange-alt text-yellow-600 text-xl"></i>
                    </div>
                    <div>
                        <p class="text-gray-600 text-sm">Pending Requests</p>
                        <p class="text-2xl font-bold text-yellow-600">${pendingCount}</p>
                    </div>
                </div>
            </div>
        </div>
        
        <div class="bg-white p-6 rounded-xl shadow-md mb-6">
            <h3 class="text-xl font-semibold mb-4 text-gray-800">Submit New Room Change Request</h3>
            <form class="space-y-4" onsubmit="window.submitRoomChangeRequest(event)">
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label class="block text-gray-700 mb-2 font-medium">Current Room</label>
                        <input type="text" value="Room ${profile.roomNumber || 'None'}" readonly class="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-50">
                    </div>
                    <div>
                        <label class="block text-gray-700 mb-2 font-medium">Requested Room</label>
                        <select id="requestedRoom" class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" required>
                            <option value="">Select a room (Wait to load...)</option>
                            ${vacantOptions}
                        </select>
                    </div>
                </div>
                <div>
                    <label class="block text-gray-700 mb-2 font-medium">Reason for Room Change</label>
                    <textarea id="changeReason" rows="4" class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" placeholder="Please explain why you want to change your room..." required></textarea>
                </div>
                <div class="bg-blue-50 border border-blue-200 p-4 rounded-lg">
                    <p class="text-sm text-blue-800">
                        <i class="fas fa-info-circle mr-2"></i>
                        Your request will be reviewed by the warden. You will be notified once a decision is made.
                    </p>
                </div>
                <button type="submit" class="bg-indigo-600 text-white px-6 py-2 rounded-lg hover:bg-indigo-700 transition font-semibold" ${!profile.hasRoomAllocation ? 'disabled title="You must have an allocated room to request a change"' : ''}>
                    <i class="fas fa-paper-plane mr-2"></i>Submit Request
                </button>
            </form>
        </div>
        
        <div class="bg-white rounded-xl shadow-md overflow-hidden">
            <div class="p-6 border-b">
                <h3 class="text-xl font-semibold text-gray-800">My Room Change Requests</h3>
            </div>
            <div class="overflow-x-auto">
                <table class="w-full">
                    <thead class="bg-gray-50">
                        <tr>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Request ID</th>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Current Room</th>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Requested Room</th>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Reason</th>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Status</th>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Request Date</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-gray-200">
                        ${historyRows || '<tr><td colspan="6" class="px-6 py-4 text-center text-gray-500">No requests found.</td></tr>'}
                    </tbody>
                </table>
            </div>
        </div>
        `;
    } catch (e) {
        return `<div class="bg-red-50 p-4 rounded text-red-700">Error loading room change requests: ${e.message}</div>`;
    }
};

window.submitRoomChangeRequest = async function(event) {
    event.preventDefault();
    const requestedRoomId = document.getElementById('requestedRoom').value;
    const reason = document.getElementById('changeReason').value;
    
    if (requestedRoomId && reason) {
        try {
            const dto = { requestedRoomId: parseInt(requestedRoomId, 10), reason };
            const res = await apiCall(`${API_CONFIG.ENDPOINTS.STUDENT_ROOM_CHANGE_REQUESTS}/${currentUser.userId}`, 'POST', dto);
            if (res.status === 200) {
                alert('Room Change Request Submitted Successfully!\\nYour request has been sent to the warden for review.');
                loadPanel('room-change-request');
            }
        } catch(e) {
            alert('Error submitting request: ' + e.message);
        }
    }
};

// ============================================
// WARDEN ENDPOINTS FOR ROOM CHANGE
// ============================================

window.getWardenRoomChangeRequests = async function() {
    const userId = currentUser.userId;
    try {
        const res = await apiCall(`${API_CONFIG.ENDPOINTS.WARDEN_ROOM_CHANGE_REQUESTS}/${userId}`);
        const requests = res.status === 200 ? res.data : [];
        
        // Expose globally for filter/modal
        window.currentWardenRoomChangeRequests = requests;
        
        const pendingCount = requests.filter(r => r.status.toLowerCase() === 'pending').length;
        const approvedCount = requests.filter(r => r.status.toLowerCase() === 'approved').length;
        const rejectedCount = requests.filter(r => r.status.toLowerCase() === 'rejected').length;

        return `
        <div class="mb-6">
            <h2 class="text-3xl font-bold text-gray-800">Room Change Requests</h2>
            <p class="text-gray-600 mt-2">Review and manage student room change requests</p>
        </div>
        
        <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
            <div class="bg-gradient-to-br from-yellow-500 to-yellow-600 p-6 rounded-xl shadow-md text-white">
                <div class="flex items-center justify-between">
                    <div>
                        <p class="text-yellow-100 text-sm">Pending Requests</p>
                        <p class="text-3xl font-bold">${pendingCount}</p>
                        <p class="text-yellow-100 text-xs mt-1">Awaiting review</p>
                    </div>
                    <div class="bg-white bg-opacity-20 p-3 rounded-lg">
                        <i class="fas fa-clock text-4xl"></i>
                    </div>
                </div>
            </div>
            
            <div class="bg-gradient-to-br from-green-500 to-green-600 p-6 rounded-xl shadow-md text-white">
                <div class="flex items-center justify-between">
                    <div>
                        <p class="text-green-100 text-sm">Approved</p>
                        <p class="text-3xl font-bold">${approvedCount}</p>
                        <p class="text-green-100 text-xs mt-1">Successfully processed</p>
                    </div>
                    <div class="bg-white bg-opacity-20 p-3 rounded-lg">
                        <i class="fas fa-check-circle text-4xl"></i>
                    </div>
                </div>
            </div>
            
            <div class="bg-gradient-to-br from-red-500 to-red-600 p-6 rounded-xl shadow-md text-white">
                <div class="flex items-center justify-between">
                    <div>
                        <p class="text-red-100 text-sm">Rejected</p>
                        <p class="text-3xl font-bold">${rejectedCount}</p>
                        <p class="text-red-100 text-xs mt-1">Not feasible</p>
                    </div>
                    <div class="bg-white bg-opacity-20 p-3 rounded-lg">
                        <i class="fas fa-times-circle text-4xl"></i>
                    </div>
                </div>
            </div>
        </div>
        
        <div class="bg-white rounded-xl shadow-md overflow-hidden">
            <div class="p-6 border-b flex justify-between items-center">
                <h3 class="text-xl font-semibold text-gray-800">All Room Change Requests</h3>
                <div class="flex space-x-2">
                    <button onclick="window.filterRequests('all')" class="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition text-sm font-medium">All</button>
                    <button onclick="window.filterRequests('pending')" class="px-4 py-2 bg-yellow-100 text-yellow-700 rounded-lg hover:bg-yellow-200 transition text-sm font-medium">Pending</button>
                    <button onclick="window.filterRequests('approved')" class="px-4 py-2 bg-green-100 text-green-700 rounded-lg hover:bg-green-200 transition text-sm font-medium">Approved</button>
                    <button onclick="window.filterRequests('rejected')" class="px-4 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition text-sm font-medium">Rejected</button>
                </div>
            </div>
            <div class="overflow-x-auto">
                <table class="w-full">
                    <thead class="bg-gray-50">
                        <tr>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Request ID</th>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Student</th>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Contact</th>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Current Room</th>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Requested Room</th>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Reason</th>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Status</th>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Actions</th>
                        </tr>
                    </thead>
                    <tbody id="requestsTableBody" class="divide-y divide-gray-200">
                        ${window.generateRoomChangeRequestRows(requests)}
                    </tbody>
                </table>
            </div>
        </div>
        
        <!-- Request Details Modal -->
        <div id="requestDetailsModal" class="hidden fixed inset-0 bg-black bg-opacity-50 z-[100] flex items-center justify-center">
            <div class="bg-white rounded-xl shadow-2xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
                <div class="p-6 border-b flex justify-between items-center">
                    <h3 class="text-2xl font-bold text-gray-800">Request Details</h3>
                    <button onclick="window.closeRequestDetails()" class="text-gray-600 hover:text-gray-800">
                        <i class="fas fa-times text-xl"></i>
                    </button>
                </div>
                <div id="requestDetailsContent" class="p-6">
                    <!-- Content will be loaded dynamically -->
                </div>
            </div>
        </div>
        `;
    } catch(e) {
        return `<div class="bg-red-50 p-4 rounded text-red-700">Error loading warden requests: ${e.message}</div>`;
    }
};

window.generateRoomChangeRequestRows = function(requests) {
    if (!requests || requests.length === 0) {
        return '<tr><td colspan="8" class="px-6 py-4 text-center text-gray-500">No requests found.</td></tr>';
    }
    return requests.map(request => {
        const statusClass = request.status.toLowerCase() === 'pending' 
            ? 'bg-yellow-100 text-yellow-800' 
            : request.status.toLowerCase() === 'approved' 
            ? 'bg-green-100 text-green-800' 
            : 'bg-red-100 text-red-800';
            
        // Escape JSON for onclick
        const escapedRequest = encodeURIComponent(JSON.stringify(request));
        
        return `
            <tr class="hover:bg-gray-50 transition request-row" data-status="${request.status.toLowerCase()}">
                <td class="px-6 py-4 text-sm font-semibold text-gray-900">${request.id}</td>
                <td class="px-6 py-4 text-sm text-gray-900">${request.studentName}</td>
                <td class="px-6 py-4 text-sm text-gray-700">${request.contact}</td>
                <td class="px-6 py-4 text-sm text-gray-900">Room ${request.currentRoomNumber}</td>
                <td class="px-6 py-4 text-sm text-gray-900">Room ${request.requestedRoomNumber}</td>
                <td class="px-6 py-4 text-sm text-gray-700 max-w-xs truncate">${request.reason}</td>
                <td class="px-6 py-4"><span class="px-3 py-1 rounded-full text-xs font-semibold ${statusClass}">${request.status}</span></td>
                <td class="px-6 py-4 space-x-2">
                    <button onclick='window.viewRequestDetails(decodeURIComponent("${escapedRequest}"))' class="bg-indigo-500 text-white px-3 py-1.5 rounded-lg hover:bg-indigo-600 text-xs font-medium transition">
                        <i class="fas fa-eye mr-1"></i>View
                    </button>
                    ${request.status.toLowerCase() === 'pending' ? `
                        <button onclick='window.approveRequest("${request.id}", "${request.studentName}", "${request.currentRoomNumber}", "${request.requestedRoomNumber}")' class="bg-green-500 text-white px-3 py-1.5 rounded-lg hover:bg-green-600 text-xs font-medium transition">
                            <i class="fas fa-check mr-1"></i>Approve
                        </button>
                        <button onclick='window.rejectRequest("${request.id}", "${request.studentName}")' class="bg-red-500 text-white px-3 py-1.5 rounded-lg hover:bg-red-600 text-xs font-medium transition">
                            <i class="fas fa-times mr-1"></i>Reject
                        </button>
                    ` : ''}
                </td>
            </tr>
        `;
    }).join('');
};

window.viewRequestDetails = function(requestStr) {
    const request = JSON.parse(requestStr);
    const modal = document.getElementById('requestDetailsModal');
    const content = document.getElementById('requestDetailsContent');
    
    const statusClass = request.status.toLowerCase() === 'pending' 
        ? 'bg-yellow-50 border-yellow-200 text-yellow-800' 
        : request.status.toLowerCase() === 'approved' 
        ? 'bg-green-50 border-green-200 text-green-800' 
        : 'bg-red-50 border-red-200 text-red-800';
    
    content.innerHTML = `
        <div class="space-y-6">
            <div class="grid grid-cols-2 gap-4">
                <div class="bg-gray-50 p-4 rounded-lg">
                    <p class="text-sm text-gray-600 font-medium">Request ID</p>
                    <p class="text-lg font-bold text-gray-900">${request.id}</p>
                </div>
                <div class="bg-gray-50 p-4 rounded-lg">
                    <p class="text-sm text-gray-600 font-medium">Request Date</p>
                    <p class="text-lg font-bold text-gray-900">${request.requestDate}</p>
                </div>
            </div>
            
            <div class="border-t pt-4">
                <h4 class="text-lg font-semibold text-gray-800 mb-3">Student Information</h4>
                <div class="grid grid-cols-2 gap-4">
                    <div>
                        <p class="text-sm text-gray-600">Name</p>
                        <p class="font-semibold text-gray-900">${request.studentName}</p>
                    </div>
                    <div>
                        <p class="text-sm text-gray-600">Contact</p>
                        <p class="font-semibold text-gray-900">${request.contact}</p>
                    </div>
                </div>
            </div>
            
            <div class="border-t pt-4">
                <h4 class="text-lg font-semibold text-gray-800 mb-3">Room Change Details</h4>
                <div class="grid grid-cols-2 gap-4">
                    <div class="bg-red-50 p-4 rounded-lg border border-red-200">
                        <p class="text-sm text-red-600 font-medium">Current Room</p>
                        <p class="text-2xl font-bold text-red-900">Room ${request.currentRoomNumber}</p>
                    </div>
                    <div class="bg-green-50 p-4 rounded-lg border border-green-200">
                        <p class="text-sm text-green-600 font-medium">Requested Room</p>
                        <p class="text-2xl font-bold text-green-900">Room ${request.requestedRoomNumber}</p>
                    </div>
                </div>
            </div>
            
            <div class="border-t pt-4">
                <h4 class="text-lg font-semibold text-gray-800 mb-2">Reason for Change</h4>
                <p class="text-gray-700 bg-gray-50 p-4 rounded-lg whitespace-pre-line">${request.reason}</p>
            </div>
            
            <div class="border-t pt-4">
                <h4 class="text-lg font-semibold text-gray-800 mb-2">Status</h4>
                <div class="${statusClass} border p-4 rounded-lg">
                    <p class="font-semibold text-lg">${request.status}</p>
                </div>
            </div>
            
            ${request.status.toLowerCase() === 'pending' ? `
                <div class="flex space-x-3 pt-4">
                    <button onclick='window.approveRequest("${request.id}", "${request.studentName}", "${request.currentRoomNumber}", "${request.requestedRoomNumber}")' class="flex-1 bg-green-500 text-white py-3 rounded-lg hover:bg-green-600 transition font-semibold">
                        <i class="fas fa-check mr-2"></i>Approve Request
                    </button>
                    <button onclick='window.rejectRequest("${request.id}", "${request.studentName}")' class="flex-1 bg-red-500 text-white py-3 rounded-lg hover:bg-red-600 transition font-semibold">
                        <i class="fas fa-times mr-2"></i>Reject Request
                    </button>
                </div>
            ` : ''}
        </div>
    `;
    
    modal.classList.remove('hidden');
};

window.closeRequestDetails = function() {
    document.getElementById('requestDetailsModal').classList.add('hidden');
};

window.approveRequest = async function(requestId, studentName, currentRoom, requestedRoom) {
    if (confirm(`Approve room change request?\\n\\nStudent: ${studentName}\\nFrom: Room ${currentRoom}\\nTo: Room ${requestedRoom}\\n\\nThis will move the student to the new room immediately.`)) {
        try {
            const res = await apiCall(`${API_CONFIG.ENDPOINTS.WARDEN_ROOM_CHANGE_REQUESTS}/${requestId}/approve/${currentUser.userId}`, 'POST');
            if(res.status === 200) {
                alert(`✓ Request Approved!\\n\\n${studentName} has been moved from Room ${currentRoom} to Room ${requestedRoom}.`);
                window.closeRequestDetails();
                loadPanel('room-change-requests');
            }
        } catch(e) {
            alert('Error approving request: ' + e.message);
        }
    }
};

window.rejectRequest = async function(requestId, studentName) {
    const reason = prompt(`Reject room change request for ${studentName}?\\n\\nPlease provide a reason for rejection:`);
    if (reason !== null) {
        try {
            const res = await apiCall(`${API_CONFIG.ENDPOINTS.WARDEN_ROOM_CHANGE_REQUESTS}/${requestId}/reject/${currentUser.userId}`, 'POST', { reason });
            if(res.status === 200) {
                alert(`Request Rejected\\n\\nStudent: ${studentName}\\nReason: ${reason}`);
                window.closeRequestDetails();
                loadPanel('room-change-requests');
            }
        } catch(e) {
            alert('Error rejecting request: ' + e.message);
        }
    }
};

// ============================================
// STUDENT: Payments Panel (Integrated)
// ============================================

async function loadStudentPaymentsPanel() {
    const userId = currentUser.userId;
    const mainContent = document.getElementById('mainContent');

    try {
        // Fetch student profile to get room + fee info
        const profileRes = await apiCall(`${API_CONFIG.ENDPOINTS.STUDENT_PROFILE}/${userId}`);
        const profile = profileRes.data;

        if (!profile.hasRoomAllocation) {
            mainContent.innerHTML = `
                <div class="mb-6">
                    <h2 class="text-3xl font-bold text-gray-800">Make Payment</h2>
                    <p class="text-gray-600 mt-2">Submit your hostel fee payment</p>
                </div>
                <div class="bg-yellow-50 border-l-4 border-yellow-400 p-6 rounded-lg">
                    <div class="flex items-center">
                        <i class="fas fa-exclamation-triangle text-yellow-600 text-3xl mr-4"></i>
                        <div>
                            <h3 class="text-lg font-semibold text-yellow-800">No Room Allocated</h3>
                            <p class="text-yellow-700 mt-1">You must be allocated a room before making payments. Please contact your warden.</p>
                        </div>
                    </div>
                </div>`;
            return;
        }

        // Fetch fee config based on room capacity
        const capacity = profile.roomCapacity;
        const feeRes = await apiCall(`${API_CONFIG.ENDPOINTS.FEE_CONFIG}/${capacity}`);
        const fee = feeRes.data;

        mainContent.innerHTML = getStudentPaymentFormHTML(profile, fee);
        setupPaymentFormListeners(userId, fee);

    } catch (error) {
        console.error('Error loading payments panel:', error);
        mainContent.innerHTML = `<div class="p-6 text-red-600">Failed to load payment details: ${error.message}</div>`;
    }
}

function getStudentPaymentFormHTML(profile, fee) {
    const today = new Date().toISOString().split('T')[0];
    const minDate = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const dailyFee = Math.ceil(fee.monthlyFee / 30);
    const monthlyFee = Number(fee.monthlyFee);

    return `
        <div class="mb-6">
            <h2 class="text-3xl font-bold text-gray-800">Make Payment</h2>
            <p class="text-gray-600 mt-2">Submit your hostel fee payment</p>
        </div>

        <!-- Fee Info Banner -->
        <div class="bg-indigo-50 border border-indigo-200 rounded-xl p-4 mb-6 flex items-center gap-4">
            <div class="w-12 h-12 bg-indigo-600 text-white rounded-xl flex items-center justify-center flex-shrink-0">
                <i class="fas fa-door-open text-xl"></i>
            </div>
            <div>
                <p class="font-semibold text-indigo-800">Room ${profile.roomNumber} — ${profile.blockName}</p>
                <p class="text-sm text-indigo-600">${fee.sharingType} sharing &nbsp;|&nbsp; ₹${monthlyFee.toLocaleString()}/month &nbsp;|&nbsp; ₹${dailyFee}/day</p>
                <p class="text-xs text-indigo-500 mt-0.5">Select number of days → amount is calculated automatically</p>
            </div>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <!-- Bank Details -->
            <div class="bg-white p-6 rounded-xl shadow-md">
                <h3 class="text-xl font-semibold mb-4 text-gray-800">Payment Details</h3>
                <div class="space-y-3 mb-5">
                    <div class="flex justify-between"><span class="text-gray-600">UPI ID:</span><span class="font-semibold text-indigo-700">jogashashi2710@ybl</span></div>
                    <div class="flex justify-between"><span class="text-gray-600">Payee Name:</span><span class="font-semibold">HostelStay</span></div>
                </div>
                <div class="bg-gray-50 p-4 rounded-lg text-center">
                    <p class="text-sm text-gray-600 mb-1">Scan to Pay</p>
                    <p id="qrAmountLabel" class="text-xs text-gray-400 mb-3">Enter number of days to generate QR</p>
                    <div id="paymentQRCode" class="bg-white p-3 inline-block rounded-xl border-2 border-gray-200 min-h-[160px] flex items-center justify-center">
                        <i class="fas fa-qrcode text-5xl text-gray-300"></i>
                    </div>
                    <p class="text-xs text-gray-400 mt-2">Scan with GPay, PhonePe, Paytm or any UPI app</p>
                    <div id="upiAppButtons" class="hidden"></div>
                </div>
            </div>

            <!-- Payment Form -->
            <div class="bg-white p-6 rounded-xl shadow-md">
                <h3 class="text-xl font-semibold mb-4 text-gray-800">Submit Payment</h3>
                <form id="paymentSubmitForm" class="space-y-4">
                    <div>
                        <label class="block text-gray-700 mb-1 font-medium text-sm">Number of Days</label>
                        <input type="number" id="payDays" min="1" max="365" required
                            class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            placeholder="Enter number of days (e.g. 30)">
                        <div id="paymentCoverage" class="hidden mt-2 p-3 bg-indigo-50 border border-indigo-200 rounded-lg text-sm">
                            <div class="flex justify-between items-center">
                                <span class="text-indigo-700 font-medium">Amount to Pay:</span>
                                <span id="calculatedAmount" class="text-xl font-bold text-indigo-800">₹0</span>
                            </div>
                            <p id="coverageText" class="text-xs text-indigo-600 mt-1"></p>
                        </div>
                        <input type="hidden" id="payAmount">
                    </div>

                    <!-- Partial reason — shown automatically if days < 30 -->
                    <div id="partialReasonDiv" class="hidden">
                        <label class="block text-gray-700 mb-1 font-medium text-sm">Reason for Partial Payment <span class="text-red-500">*</span></label>
                        <textarea id="partialReason" rows="2"
                            class="w-full px-4 py-2 border border-orange-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-400 text-sm"
                            placeholder="Please explain why you are making a partial payment..."></textarea>
                    </div>

                    <div>
                        <label class="block text-gray-700 mb-1 font-medium text-sm">Payment Method</label>
                        <select id="payMethod" required class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white">
                            <option value="UPI">UPI</option>
                            <option value="BANK_TRANSFER">Bank Transfer</option>
                            <option value="CASH">Cash</option>
                        </select>
                    </div>

                    <div>
                        <label class="block text-gray-700 mb-1 font-medium text-sm">UTR Number</label>
                        <input type="text" id="payUtr" required
                            class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            placeholder="Enter UTR / transaction reference number">
                    </div>

                    <div>
                        <label class="block text-gray-700 mb-1 font-medium text-sm">Payment Date</label>
                        <input type="date" id="payDate" required max="${today}" min="${minDate}"
                            class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            value="${today}">
                    </div>

                    <div>
                        <label class="block text-gray-700 mb-1 font-medium text-sm">Upload Screenshot (optional)</label>
                        <input type="file" id="payScreenshot" accept="image/*"
                            class="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm">
                    </div>

                    <button type="submit" id="paySubmitBtn"
                        class="w-full bg-indigo-600 text-white py-3 rounded-lg hover:bg-indigo-700 transition font-semibold">
                        <i class="fas fa-paper-plane mr-2"></i>Submit Payment
                    </button>
                </form>
            </div>
        </div>`;
}

function setupPaymentFormListeners(userId, fee) {
    const daysInput = document.getElementById('payDays');
    const coverageDiv = document.getElementById('paymentCoverage');
    const calculatedAmountEl = document.getElementById('calculatedAmount');
    const coverageTextEl = document.getElementById('coverageText');
    const partialDiv = document.getElementById('partialReasonDiv');
    const hiddenAmountInput = document.getElementById('payAmount');
    const monthlyFee = Math.round(Number(fee.monthlyFee));
    const dailyFee = Math.ceil(Number(fee.monthlyFee) / 30);

    // Live amount calculation from days
    daysInput.addEventListener('input', () => {
        const days = parseInt(daysInput.value);
        if (!days || days <= 0) {
            coverageDiv.classList.add('hidden');
            partialDiv.classList.add('hidden');
            hiddenAmountInput.value = '';
            return;
        }

        const amount = days * dailyFee;
        hiddenAmountInput.value = amount;

        const months = Math.floor(days / 30);
        const remDays = days % 30;
        const coverageStr = months > 0
            ? `${months} month${months > 1 ? 's' : ''}${remDays > 0 ? ` ${remDays} day${remDays > 1 ? 's' : ''}` : ''}`
            : `${days} day${days !== 1 ? 's' : ''}`;

        const isAdvance = days > 30;
        calculatedAmountEl.textContent = `₹${amount.toLocaleString()}`;
        coverageTextEl.innerHTML = `Covers ${coverageStr} at ₹${dailyFee}/day${isAdvance ? ' &nbsp;<span class="bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full text-xs font-semibold">Advance Payment</span>' : ''}`;
        coverageDiv.classList.remove('hidden');

        // Show partial reason if less than 30 days (partial month)
        if (days < 30) {
            partialDiv.classList.remove('hidden');
        } else {
            partialDiv.classList.add('hidden');
        }

        // Generate UPI QR code
        const qrContainer = document.getElementById('paymentQRCode');
        const qrLabel = document.getElementById('qrAmountLabel');
        const upiAppButtons = document.getElementById('upiAppButtons');
        const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
        const upiUrl = `upi://pay?pa=jogashashi2710@ybl&pn=HostelStay&am=${amount}&cu=INR&tn=Room+Fee+${days}+days`;

        if (qrContainer && typeof QRCode !== 'undefined') {
            qrContainer.innerHTML = '';
            new QRCode(qrContainer, {
                text: upiUrl,
                width: 160,
                height: 160,
                colorDark: '#1e1b4b',
                colorLight: '#ffffff',
                correctLevel: QRCode.CorrectLevel.M
            });
            if (qrLabel) qrLabel.textContent = `₹${amount.toLocaleString()} for ${days} day${days !== 1 ? 's' : ''}`;
        }

        // Show UPI app buttons only on mobile
        if (upiAppButtons) {
            if (isMobile) {
                upiAppButtons.innerHTML = `
                    <p class="text-xs text-gray-500 mt-4 mb-2 font-medium">Or pay directly with:</p>
                    <div class="flex gap-2 flex-wrap justify-center">
                        <a href="tez://upi/pay?pa=jogashashi2710@ybl&pn=HostelStay&am=${amount}&cu=INR&tn=Room+Fee+${days}+days"
                            class="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-xl shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50 transition">
                            <img src="https://upload.wikimedia.org/wikipedia/commons/thumb/f/f2/Google_Pay_Logo.svg/512px-Google_Pay_Logo.svg.png" class="w-5 h-5 object-contain"> GPay
                        </a>
                        <a href="phonepe://pay?pa=jogashashi2710@ybl&pn=HostelStay&am=${amount}&cu=INR&tn=Room+Fee+${days}+days"
                            class="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-xl shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50 transition">
                            <img src="https://upload.wikimedia.org/wikipedia/commons/thumb/5/5f/PhonePe_Logo.png/512px-PhonePe_Logo.png" class="w-5 h-5 object-contain"> PhonePe
                        </a>
                        <a href="paytmmp://pay?pa=jogashashi2710@ybl&pn=HostelStay&am=${amount}&cu=INR&tn=Room+Fee+${days}+days"
                            class="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-xl shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50 transition">
                            <img src="https://upload.wikimedia.org/wikipedia/commons/thumb/2/24/Paytm_Logo_%28standalone%29.svg/512px-Paytm_Logo_%28standalone%29.svg.png" class="w-5 h-5 object-contain"> Paytm
                        </a>
                    </div>`;
                upiAppButtons.classList.remove('hidden');
            } else {
                upiAppButtons.classList.add('hidden');
            }
        }
    });

    // Form submission
    document.getElementById('paymentSubmitForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = document.getElementById('paySubmitBtn');
        const days = parseInt(daysInput.value);
        const amount = days * dailyFee;

        if (!days || days <= 0) {
            alert('Please enter the number of days.');
            return;
        }

        const partialReason = document.getElementById('partialReason').value.trim();
        if (days < 30 && !partialReason) {
            alert('Please provide a reason for partial payment (less than 30 days).');
            return;
        }

        btn.disabled = true;
        btn.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i>Submitting...';

        try {
            const formData = new FormData();
            formData.append('amount', amount);
            formData.append('paymentMethod', document.getElementById('payMethod').value);
            formData.append('utrNumber', document.getElementById('payUtr').value.trim());
            formData.append('paymentDate', document.getElementById('payDate').value);
            if (partialReason) formData.append('partialReason', partialReason);

            const screenshot = document.getElementById('payScreenshot').files[0];
            if (screenshot) formData.append('screenshot', screenshot);

            const res = await apiCall(`${API_CONFIG.ENDPOINTS.PAYMENT_SUBMIT}/${userId}`, 'POST', formData, true);

            if (res.status === 200) {
                alert('✅ Payment submitted successfully! Awaiting admin approval.');
                loadPanel('payment-history');
            }
        } catch (error) {
            alert('Failed to submit payment: ' + error.message);
            btn.disabled = false;
            btn.innerHTML = '<i class="fas fa-paper-plane mr-2"></i>Submit Payment';
        }
    });
}

// ============================================
// STUDENT: Payment History Panel (Integrated)
// ============================================
async function loadStudentPaymentHistory() {
    const userId = currentUser.userId;
    const mainContent = document.getElementById('mainContent');

    try {
        const res = await apiCall(`${API_CONFIG.ENDPOINTS.PAYMENT_HISTORY}/${userId}`);
        const payments = res.data || [];

        mainContent.innerHTML = `
            <div class="mb-6">
                <h2 class="text-3xl font-bold text-gray-800">Payment History</h2>
                <p class="text-gray-600 mt-2">View all your payment records</p>
            </div>
            <div class="bg-white rounded-xl shadow-md overflow-hidden">
                <div class="overflow-x-auto">
                    <table class="w-full">
                        <thead class="bg-gray-50">
                            <tr>
                                <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">ID</th>
                                <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Amount</th>
                                <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Days Covered</th>
                                <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Period</th>
                                <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">UTR</th>
                                <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Status</th>
                                <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Note</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-gray-200">
                            ${payments.length === 0 ? `
                                <tr><td colspan="7" class="px-6 py-8 text-center text-gray-500">No payment records found.</td></tr>
                            ` : payments.map(p => {
                                const statusClass = p.status === 'APPROVED' ? 'bg-green-100 text-green-800'
                                    : p.status === 'REJECTED' ? 'bg-red-100 text-red-800'
                                    : 'bg-yellow-100 text-yellow-800';
                                const note = p.status === 'REJECTED' && p.rejectionReason
                                    ? `<span class="text-red-600 text-xs">${p.rejectionReason}</span>`
                                    : p.isPartial ? `<span class="text-orange-600 text-xs">Partial: ${p.partialReason}</span>`
                                    : p.isAdvance ? `<span class="text-blue-600 text-xs">Advance</span>` : '-';
                                return `
                                <tr class="hover:bg-gray-50 transition">
                                    <td class="px-6 py-4 text-sm font-semibold text-gray-900">#PAY${String(p.paymentId).padStart(3,'0')}</td>
                                    <td class="px-6 py-4 text-sm text-gray-900">₹${Number(p.amount).toLocaleString()}</td>
                                    <td class="px-6 py-4 text-sm text-gray-700">${p.daysCovered} days</td>
                                    <td class="px-6 py-4 text-sm text-gray-700">${p.periodFrom} → ${p.periodTo}</td>
                                    <td class="px-6 py-4 text-sm text-gray-700">${p.utrNumber}</td>
                                    <td class="px-6 py-4"><span class="px-3 py-1 rounded-full text-xs font-semibold ${statusClass}">${p.status}</span></td>
                                    <td class="px-6 py-4 text-sm">${note}</td>
                                </tr>`;
                            }).join('')}
                        </tbody>
                    </table>
                </div>
            </div>`;
    } catch (error) {
        console.error('Error loading payment history:', error);
        mainContent.innerHTML = `<div class="p-6 text-red-600">Failed to load payment history: ${error.message}</div>`;
    }
}

// ============================================
// ADMIN: Payments Verification Panel (Integrated)
// ============================================

async function loadAdminPaymentsVerification() {
    const mainContent = document.getElementById('mainContent');
    try {
        const [pendingRes, allRes] = await Promise.all([
            apiCall(API_CONFIG.ENDPOINTS.ADMIN_PAYMENTS_PENDING),
            apiCall(API_CONFIG.ENDPOINTS.ADMIN_PAYMENTS_ALL)
        ]);
        const pending = pendingRes.data || [];
        const all = allRes.data || [];
        mainContent.innerHTML = getAdminPaymentsVerificationHTML(pending, all);
    } catch (error) {
        console.error('Error loading payments verification:', error);
        mainContent.innerHTML = `<div class="p-6 text-red-600">Failed to load payments: ${error.message}</div>`;
    }
}

function getAdminPaymentsVerificationHTML(pending, all) {
    const approved = all.filter(p => p.status === 'APPROVED').length;
    const rejected = all.filter(p => p.status === 'REJECTED').length;

    return `
        <div class="mb-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
                <h2 class="text-3xl font-bold text-gray-800">Payments Verification</h2>
                <p class="text-gray-600 mt-1">Approve or reject student payments</p>
            </div>
            <button onclick="loadAdminPaymentsVerification()" class="flex items-center gap-2 bg-white border border-gray-300 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-50 transition text-sm font-medium shadow-sm">
                <i class="fas fa-sync-alt"></i> Refresh
            </button>
        </div>

        <!-- Summary Cards -->
        <div class="grid grid-cols-3 gap-5 mb-6">
            <div class="bg-gradient-to-br from-yellow-400 to-yellow-500 text-white p-5 rounded-2xl shadow-md">
                <div class="flex items-center justify-between mb-2">
                    <div class="bg-white bg-opacity-20 rounded-xl p-2"><i class="fas fa-clock text-xl"></i></div>
                    <span class="text-yellow-100 text-xs uppercase font-medium">Pending</span>
                </div>
                <p class="text-4xl font-bold">${pending.length}</p>
                <p class="text-yellow-100 text-sm mt-1">Awaiting review</p>
            </div>
            <div class="bg-gradient-to-br from-emerald-500 to-emerald-600 text-white p-5 rounded-2xl shadow-md">
                <div class="flex items-center justify-between mb-2">
                    <div class="bg-white bg-opacity-20 rounded-xl p-2"><i class="fas fa-check-circle text-xl"></i></div>
                    <span class="text-emerald-100 text-xs uppercase font-medium">Approved</span>
                </div>
                <p class="text-4xl font-bold">${approved}</p>
                <p class="text-emerald-100 text-sm mt-1">Total approved</p>
            </div>
            <div class="bg-gradient-to-br from-red-500 to-red-600 text-white p-5 rounded-2xl shadow-md">
                <div class="flex items-center justify-between mb-2">
                    <div class="bg-white bg-opacity-20 rounded-xl p-2"><i class="fas fa-times-circle text-xl"></i></div>
                    <span class="text-red-100 text-xs uppercase font-medium">Rejected</span>
                </div>
                <p class="text-4xl font-bold">${rejected}</p>
                <p class="text-red-100 text-sm mt-1">Total rejected</p>
            </div>
        </div>

        <!-- Tabs -->
        <div class="flex gap-2 mb-4">
            <button onclick="switchPaymentTab('pending')" id="tabPending"
                class="px-5 py-2 rounded-lg text-sm font-medium bg-indigo-600 text-white transition">
                Pending Review (${pending.length})
            </button>
            <button onclick="switchPaymentTab('all')" id="tabAll"
                class="px-5 py-2 rounded-lg text-sm font-medium bg-white border border-gray-300 text-gray-700 hover:bg-gray-50 transition">
                All Payments (${all.length})
            </button>
        </div>

        <!-- Pending Tab -->
        <div id="paymentTabPending">
            ${renderPaymentsTable(pending, true)}
        </div>

        <!-- All Tab (hidden by default) -->
        <div id="paymentTabAll" class="hidden">
            ${renderPaymentsTable(all, false)}
        </div>`;
}

function renderPaymentsTable(payments, showActions) {
    if (payments.length === 0) {
        return `<div class="bg-white rounded-xl shadow-md p-8 text-center text-gray-500">
            <i class="fas fa-check-circle text-4xl text-green-400 mb-3"></i>
            <p class="font-medium">${showActions ? 'No pending payments to review.' : 'No payment records found.'}</p>
        </div>`;
    }

    return `
        <div class="bg-white rounded-xl shadow-md overflow-hidden">
            <div class="overflow-x-auto">
                <table class="w-full">
                    <thead class="bg-gray-50">
                        <tr>
                            <th class="px-5 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Student</th>
                            <th class="px-5 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Room</th>
                            <th class="px-5 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Amount</th>
                            <th class="px-5 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Days</th>
                            <th class="px-5 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Period</th>
                            <th class="px-5 py-4 text-left text-xs font-semibold text-gray-600 uppercase">UTR</th>
                            <th class="px-5 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Screenshot</th>
                            <th class="px-5 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Status</th>
                            <th class="px-5 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Actions</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-gray-200">
                        ${payments.map(p => {
                            const statusClass = p.status === 'APPROVED' ? 'bg-green-100 text-green-800'
                                : p.status === 'REJECTED' ? 'bg-red-100 text-red-800'
                                : 'bg-yellow-100 text-yellow-800';
                            const partialBadge = p.isPartial
                                ? `<span class="ml-1 px-1.5 py-0.5 bg-orange-100 text-orange-700 rounded text-xs">Partial</span>` : '';
                            const advanceBadge = p.isAdvance
                                ? `<span class="ml-1 px-1.5 py-0.5 bg-blue-100 text-blue-700 rounded text-xs">Advance</span>` : '';
                            const screenshotBtn = p.screenshotPath
                                ? `<a href="http://localhost:8080/${p.screenshotPath}" target="_blank" class="text-indigo-600 hover:text-indigo-800 text-sm font-medium"><i class="fas fa-eye mr-1"></i>View</a>`
                                : `<span class="text-gray-400 text-xs">None</span>`;
                            const rejNote = p.status === 'REJECTED' && p.rejectionReason
                                ? `<p class="text-xs text-red-500 mt-1">Reason: ${p.rejectionReason}</p>` : '';
                            const partialNote = p.isPartial && p.partialReason
                                ? `<p class="text-xs text-orange-500 mt-1">Partial: ${p.partialReason}</p>` : '';

                            return `
                            <tr class="hover:bg-gray-50 transition">
                                <td class="px-5 py-4">
                                    <p class="text-sm font-semibold text-gray-900">${p.studentName}</p>
                                    ${partialNote}${rejNote}
                                </td>
                                <td class="px-5 py-4 text-sm text-gray-700">${p.roomNumber}<br><span class="text-xs text-gray-500">${p.blockName}</span></td>
                                <td class="px-5 py-4 text-sm font-semibold text-gray-900">₹${Number(p.amount).toLocaleString()}${partialBadge}${advanceBadge}</td>
                                <td class="px-5 py-4 text-sm text-gray-700">${p.daysCovered}d</td>
                                <td class="px-5 py-4 text-xs text-gray-700">${p.periodFrom}<br>→ ${p.periodTo}</td>
                                <td class="px-5 py-4 text-sm text-gray-700 font-mono">${p.utrNumber}</td>
                                <td class="px-5 py-4">${screenshotBtn}</td>
                                <td class="px-5 py-4"><span class="px-3 py-1 rounded-full text-xs font-semibold ${statusClass}">${p.status}</span></td>
                                <td class="px-5 py-4 space-x-2">
                                    ${showActions ? `
                                    <button onclick="adminApprovePayment(${p.paymentId})"
                                        class="bg-green-500 text-white px-3 py-1.5 rounded-lg hover:bg-green-600 text-xs font-medium transition">
                                        <i class="fas fa-check mr-1"></i>Approve
                                    </button>
                                    <button onclick="adminRejectPayment(${p.paymentId}, '${p.studentName.replace(/'/g, "\\'")}')"
                                        class="bg-red-500 text-white px-3 py-1.5 rounded-lg hover:bg-red-600 text-xs font-medium transition">
                                        <i class="fas fa-times mr-1"></i>Reject
                                    </button>
                                    ` : `
                                    <button onclick="adminSendPaymentReminder(${p.studentUserId}, '${p.studentName.replace(/'/g, "\\'")}')"
                                        class="bg-yellow-500 text-white px-3 py-1.5 rounded-lg hover:bg-yellow-600 text-xs font-medium transition flex items-center justify-center min-w-[120px]">
                                        <i class="fas fa-bell mr-1"></i>Send Reminder
                                    </button>
                                    `}
                                </td>
                            </tr>`;
                        }).join('')}
                    </tbody>
                </table>
            </div>
        </div>`;
}

window.switchPaymentTab = function(tab) {
    document.getElementById('paymentTabPending').classList.toggle('hidden', tab !== 'pending');
    document.getElementById('paymentTabAll').classList.toggle('hidden', tab !== 'all');
    document.getElementById('tabPending').className = tab === 'pending'
        ? 'px-5 py-2 rounded-lg text-sm font-medium bg-indigo-600 text-white transition'
        : 'px-5 py-2 rounded-lg text-sm font-medium bg-white border border-gray-300 text-gray-700 hover:bg-gray-50 transition';
    document.getElementById('tabAll').className = tab === 'all'
        ? 'px-5 py-2 rounded-lg text-sm font-medium bg-indigo-600 text-white transition'
        : 'px-5 py-2 rounded-lg text-sm font-medium bg-white border border-gray-300 text-gray-700 hover:bg-gray-50 transition';
};

window.adminApprovePayment = async function(paymentId) {
    if (!confirm('Approve this payment?')) return;
    try {
        const adminUserId = currentUser.userId;
        await apiCall(`${API_CONFIG.ENDPOINTS.ADMIN_PAYMENT_REVIEW}/${paymentId}?adminUserId=${adminUserId}`,
            'PUT', { status: 'APPROVED' });
        alert('✅ Payment approved successfully.');
        await loadAdminPaymentsVerification();
    } catch (error) {
        alert('Failed to approve: ' + error.message);
    }
};

window.adminRejectPayment = async function(paymentId, studentName) {
    const reason = prompt(`Reject payment from ${studentName}?\n\nPlease provide a reason for rejection:`);
    if (!reason || !reason.trim()) return;
    try {
        const adminUserId = currentUser.userId;
        await apiCall(`${API_CONFIG.ENDPOINTS.ADMIN_PAYMENT_REVIEW}/${paymentId}?adminUserId=${adminUserId}`,
            'PUT', { status: 'REJECTED', rejectionReason: reason.trim() });
        alert('Payment rejected.');
        await loadAdminPaymentsVerification();
    } catch (error) {
        alert('Failed to reject: ' + error.message);
    }
};

window.adminSendPaymentReminder = async function(studentId, studentName) {
    const title = 'Fee Payment Reminder';
    const message = prompt(`Send Fee Reminder to ${studentName}?\n\nPlease enter the message:`, `Dear ${studentName}, please clear your pending hostel fees at the earliest to avoid late fines.`);
    
    if (!message || !message.trim()) return;
    
    try {
        const adminUserId = currentUser.userId;
        await apiCall(API_CONFIG.ENDPOINTS.NOTIFICATIONS_SEND, 'POST', {
            studentUserId: studentId,
            adminUserId: adminUserId,
            title: title,
            message: message.trim()
        });
        alert(`✅ Reminder sent successfully to ${studentName}.`);
    } catch (error) {
        alert('Failed to send reminder: ' + error.message);
    }
};

// ============================================
// NOTIFICATIONS: Login Popup + Bell Badge
// ============================================

// Called from showDashboard — fetch unread notifications for students
async function checkAndShowNotifications() {
    if (currentRole !== 'student') return;
    const userId = currentUser.userId;

    try {
        const [notifRes, countRes] = await Promise.all([
            apiCall(`${API_CONFIG.ENDPOINTS.NOTIFICATIONS}/${userId}`),
            apiCall(`${API_CONFIG.ENDPOINTS.NOTIFICATIONS_COUNT}/${userId}`)
        ]);

        const notifications = notifRes.data || [];
        const count = countRes.data?.count || 0;

        // Update bell badge
        updateBellBadge(count);

        // Show popup if there are unread notifications
        if (notifications.length > 0) {
            showNotificationPopup(notifications);
        }
    } catch (error) {
        console.error('Error fetching notifications:', error);
    }
}

function updateBellBadge(count) {
    const badge = document.getElementById('bellBadge');
    if (!badge) return;
    if (count > 0) {
        badge.textContent = count > 9 ? '9+' : count;
        badge.classList.remove('hidden');
    } else {
        badge.classList.add('hidden');
    }
}

function showNotificationPopup(notifications) {
    const existingModal = document.getElementById('notificationPopup');
    if (existingModal) existingModal.remove();

    const notifHTML = notifications.map(n => `
        <div class="p-4 border-b border-gray-100 last:border-0" data-notif-id="${n.notificationId}">
            <div class="flex items-start gap-3">
                <div class="w-9 h-9 bg-yellow-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <i class="fas fa-bell text-yellow-600"></i>
                </div>
                <div class="flex-1">
                    <p class="font-semibold text-gray-800 text-sm">${n.title}</p>
                    <p class="text-gray-600 text-sm mt-0.5">${n.message}</p>
                    <p class="text-gray-400 text-xs mt-1">${new Date(n.createdAt).toLocaleDateString()}</p>
                </div>
            </div>
        </div>
    `).join('');

    const modal = `
    <div id="notificationPopup" class="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4 fade-in">
        <div class="bg-white rounded-2xl shadow-2xl max-w-md w-full slide-in">
            <div class="p-5 border-b flex items-center justify-between">
                <div class="flex items-center gap-3">
                    <div class="w-10 h-10 bg-yellow-100 rounded-xl flex items-center justify-center">
                        <i class="fas fa-bell text-yellow-600 text-lg"></i>
                    </div>
                    <div>
                        <h3 class="text-lg font-bold text-gray-800">You have ${notifications.length} reminder${notifications.length > 1 ? 's' : ''}</h3>
                        <p class="text-xs text-gray-500">From hostel administration</p>
                    </div>
                </div>
            </div>
            <div class="max-h-72 overflow-y-auto">
                ${notifHTML}
            </div>
            <div class="p-4 bg-gray-50 rounded-b-2xl">
                <button onclick="dismissAllNotifications()" 
                    class="w-full bg-indigo-600 text-white py-2.5 rounded-xl hover:bg-indigo-700 transition font-semibold text-sm">
                    <i class="fas fa-check mr-2"></i>Dismiss All
                </button>
            </div>
        </div>
    </div>`;

    document.body.insertAdjacentHTML('beforeend', modal);
}

window.dismissAllNotifications = async function() {
    const userId = currentUser.userId;
    try {
        const res = await apiCall(`${API_CONFIG.ENDPOINTS.NOTIFICATIONS}/${userId}`);
        const notifications = res.data || [];

        // Mark all as read
        await Promise.all(notifications.map(n =>
            apiCall(`${API_CONFIG.ENDPOINTS.NOTIFICATIONS_READ}/${n.notificationId}`, 'PUT')
        ));

        document.getElementById('notificationPopup')?.remove();
        updateBellBadge(0);
    } catch (error) {
        console.error('Error dismissing notifications:', error);
        document.getElementById('notificationPopup')?.remove();
    }
};

// Hook into showDashboard — override to add notification check
const _origShowDashboard = window.showDashboard;
if (typeof showDashboard === 'function') {
    const origRef = showDashboard;
    window.showDashboard = function() {
        origRef();
        setTimeout(() => checkAndShowNotifications(), 1000);
    };
}

// Also hook via DOMContentLoaded as fallback
document.addEventListener('DOMContentLoaded', () => {
    const bellBtn = document.getElementById('bellBtn');
    if (bellBtn) {
        bellBtn.addEventListener('click', async () => {
            if (currentRole === 'student' && currentUser) {
                const res = await apiCall(`${API_CONFIG.ENDPOINTS.NOTIFICATIONS}/${currentUser.userId}`);
                const notifications = res.data || [];
                if (notifications.length > 0) {
                    showNotificationPopup(notifications);
                } else {
                    alert('No new notifications.');
                }
            }
        });
    }
});

// ============================================
// STUDENT DASHBOARD — Real Data Integration
// ============================================

async function loadStudentDashboard() {
    const userId = currentUser.userId;
    const mainContent = document.getElementById('mainContent');

    try {
        const [profileRes, paymentsRes, complaintsRes] = await Promise.all([
            apiCall(`${API_CONFIG.ENDPOINTS.STUDENT_PROFILE}/${userId}`),
            apiCall(`${API_CONFIG.ENDPOINTS.PAYMENT_HISTORY}/${userId}`).catch(() => ({ data: [] })),
            apiCall(`${API_CONFIG.ENDPOINTS.COMPLAINTS_STUDENT}/${userId}`).catch(() => ({ data: [] }))
        ]);

        const profile = profileRes.data;
        const payments = Array.isArray(paymentsRes.data) ? paymentsRes.data : [];
        const complaints = Array.isArray(complaintsRes.data) ? complaintsRes.data : [];

        console.log('Dashboard data:', { profile, payments, complaints });

        // Payment status calculation
        const approvedPayments = payments.filter(p => p.status === 'APPROVED');
        const lastApproved = approvedPayments[0];
        const paidUpTo = lastApproved ? new Date(lastApproved.periodTo) : null;
        const today = new Date();
        const hasPending = payments.some(p => p.status === 'PENDING');

        let paymentStatus, paymentStatusClass, paymentStatusIcon, paymentBannerMsg;
        if (!profile.hasRoomAllocation) {
            paymentStatus = 'No Room';
            paymentStatusClass = 'bg-gray-100 text-gray-600';
            paymentStatusIcon = 'fa-door-closed';
            paymentBannerMsg = 'You have not been allocated a room yet.';
        } else if (hasPending) {
            paymentStatus = 'Pending Review';
            paymentStatusClass = 'bg-yellow-100 text-yellow-800';
            paymentStatusIcon = 'fa-clock';
            paymentBannerMsg = 'You have a payment awaiting admin approval.';
        } else if (!paidUpTo) {
            paymentStatus = 'Unpaid';
            paymentStatusClass = 'bg-red-100 text-red-800';
            paymentStatusIcon = 'fa-exclamation-circle';
            paymentBannerMsg = 'No payment on record. Please make a payment.';
        } else if (paidUpTo >= today) {
            paymentStatus = 'Paid';
            paymentStatusClass = 'bg-green-100 text-green-800';
            paymentStatusIcon = 'fa-check-circle';
            paymentBannerMsg = `Paid up to ${paidUpTo.toLocaleDateString()}.`;
        } else {
            const overdueDays = Math.ceil((today - paidUpTo) / (1000 * 60 * 60 * 24));
            paymentStatus = 'Overdue';
            paymentStatusClass = 'bg-red-100 text-red-800';
            paymentStatusIcon = 'fa-exclamation-triangle';
            paymentBannerMsg = `Payment overdue by ${overdueDays} days. Please pay immediately.`;
        }

        // Complaint stats
        const pendingComplaints = complaints.filter(c => c.status === 'PENDING' || c.status === 'UNDER_REVIEW').length;
        const resolvedComplaints = complaints.filter(c => c.status === 'RESOLVED' || c.status === 'CLOSED').length;

        // Monthly fee from room capacity
        let monthlyFee = null;
        if (profile.hasRoomAllocation && profile.roomCapacity) {
            try {
                const feeRes = await apiCall(`${API_CONFIG.ENDPOINTS.FEE_CONFIG}/${profile.roomCapacity}`);
                monthlyFee = feeRes.data;
            } catch(e) {}
        }

        mainContent.innerHTML = `
            <div class="mb-6">
                <h2 class="text-3xl font-bold text-gray-800">Welcome, ${profile.fullName}!</h2>
                <p class="text-gray-500 mt-1">Here's your hostel overview</p>
            </div>

            <!-- Stat Cards -->
            <div class="grid grid-cols-2 lg:grid-cols-4 gap-5 mb-6">
                <div class="bg-white p-5 rounded-2xl shadow-md">
                    <p class="text-gray-500 text-sm">Room</p>
                    <p class="text-2xl font-bold text-indigo-600 mt-1">${profile.hasRoomAllocation ? profile.roomNumber : '—'}</p>
                    <p class="text-xs text-gray-400 mt-1">${profile.hasRoomAllocation ? profile.blockName : 'Not allocated'}</p>
                </div>
                <div class="bg-white p-5 rounded-2xl shadow-md">
                    <p class="text-gray-500 text-sm">Warden</p>
                    <p class="text-lg font-bold text-green-600 mt-1">${profile.hasRoomAllocation ? profile.wardenName : '—'}</p>
                    <p class="text-xs text-gray-400 mt-1">${profile.hasRoomAllocation ? profile.wardenPhone : ''}</p>
                </div>
                <div class="bg-white p-5 rounded-2xl shadow-md">
                    <p class="text-gray-500 text-sm">Payment Status</p>
                    <span class="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold ${paymentStatusClass} mt-2">
                        <i class="fas ${paymentStatusIcon}"></i>${paymentStatus}
                    </span>
                    <p class="text-xs text-gray-400 mt-1">${paymentBannerMsg}</p>
                </div>
                <div class="bg-white p-5 rounded-2xl shadow-md">
                    <p class="text-gray-500 text-sm">Active Complaints</p>
                    <p class="text-2xl font-bold ${pendingComplaints > 0 ? 'text-yellow-600' : 'text-green-600'} mt-1">${pendingComplaints}</p>
                    <p class="text-xs text-gray-400 mt-1">${resolvedComplaints} resolved</p>
                </div>
            </div>

            <!-- Payment Summary + Quick Actions -->
            <div class="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-6">
                <div class="lg:col-span-2 bg-gradient-to-br from-indigo-500 to-purple-600 text-white p-6 rounded-2xl shadow-lg">
                    <div class="flex items-center justify-between mb-4">
                        <h3 class="text-lg font-bold">Payment Summary</h3>
                        <i class="fas fa-rupee-sign text-2xl opacity-40"></i>
                    </div>
                    ${monthlyFee ? `
                    <div class="grid grid-cols-2 gap-4 mb-4">
                        <div class="bg-white bg-opacity-20 p-3 rounded-xl">
                            <p class="text-indigo-100 text-xs">Monthly Fee</p>
                            <p class="text-xl font-bold">₹${monthlyFee.monthlyFee != null ? Number(monthlyFee.monthlyFee).toLocaleString() : '—'}</p>
                            <p class="text-indigo-200 text-xs">${monthlyFee.sharingType} sharing</p>
                        </div>
                        <div class="bg-white bg-opacity-20 p-3 rounded-xl">
                            <p class="text-indigo-100 text-xs">Daily Rate</p>
                            <p class="text-xl font-bold">₹${monthlyFee.dailyFee != null ? Number(monthlyFee.dailyFee).toLocaleString() : '—'}</p>
                            <p class="text-indigo-200 text-xs">per day</p>
                        </div>
                    </div>` : ''}
                    <div class="bg-white bg-opacity-20 p-3 rounded-xl">
                        <p class="text-indigo-100 text-xs mb-1">Paid Up To</p>
                        <p class="font-semibold">${paidUpTo ? paidUpTo.toLocaleDateString() : 'No payments yet'}</p>
                    </div>
                    <button onclick="loadPanel('payments')" class="mt-4 w-full bg-white text-indigo-600 py-2 rounded-xl font-semibold hover:bg-indigo-50 transition text-sm">
                        <i class="fas fa-credit-card mr-2"></i>Make Payment
                    </button>
                </div>

                <div class="bg-white p-6 rounded-2xl shadow-md">
                    <h3 class="text-lg font-semibold text-gray-800 mb-4">Quick Actions</h3>
                    <div class="space-y-3">
                        <button onclick="loadPanel('complaints')" class="w-full flex items-center gap-3 p-3 bg-yellow-50 hover:bg-yellow-100 text-yellow-700 rounded-xl transition text-sm font-medium">
                            <i class="fas fa-exclamation-circle w-5"></i> Raise Complaint
                        </button>
                        <button onclick="loadPanel('payment-history')" class="w-full flex items-center gap-3 p-3 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl transition text-sm font-medium">
                            <i class="fas fa-history w-5"></i> Payment History
                        </button>
                        <button onclick="loadPanel('room-change-request')" class="w-full flex items-center gap-3 p-3 bg-green-50 hover:bg-green-100 text-green-700 rounded-xl transition text-sm font-medium">
                            <i class="fas fa-exchange-alt w-5"></i> Room Change Request
                        </button>
                        <button onclick="loadPanel('profile')" class="w-full flex items-center gap-3 p-3 bg-gray-50 hover:bg-gray-100 text-gray-700 rounded-xl transition text-sm font-medium">
                            <i class="fas fa-user w-5"></i> View Profile
                        </button>
                    </div>
                </div>
            </div>

            <!-- Recent Payments -->
            ${payments.length > 0 ? `
            <div class="bg-white rounded-2xl shadow-md p-6">
                <div class="flex items-center justify-between mb-4">
                    <h3 class="text-lg font-semibold text-gray-800">Recent Payments</h3>
                    <button onclick="loadPanel('payment-history')" class="text-indigo-600 text-sm hover:underline">View All</button>
                </div>
                <div class="space-y-2">
                    ${payments.slice(0, 3).map(p => {
                        const sc = p.status === 'APPROVED' ? 'bg-green-100 text-green-800' : p.status === 'REJECTED' ? 'bg-red-100 text-red-800' : 'bg-yellow-100 text-yellow-800';
                        return `<div class="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                            <div>
                                <p class="text-sm font-semibold text-gray-800">₹${p.amount != null ? Number(p.amount).toLocaleString() : '—'}</p>
                                <p class="text-xs text-gray-500">${p.periodFrom || '—'} → ${p.periodTo || '—'}</p>
                            </div>
                            <span class="px-2 py-1 rounded-full text-xs font-semibold ${sc}">${p.status}</span>
                        </div>`;
                    }).join('')}
                </div>
            </div>` : ''}
        `;
    } catch (error) {
        console.error('Error loading student dashboard:', error);
    }
}

// ============================================
// WARDEN DASHBOARD — Real Data Integration
// ============================================
async function loadWardenDashboard() {
    const userId = currentUser.userId;
    const mainContent = document.getElementById('mainContent');

    try {
        const [blockRes, complaintsRes] = await Promise.all([
            apiCall(`${API_CONFIG.ENDPOINTS.WARDEN_ASSIGNED_BLOCK}/${userId}`).catch(() => ({ data: { assigned: false } })),
            apiCall(`${API_CONFIG.ENDPOINTS.COMPLAINTS_WARDEN}/${userId}`).catch(() => ({ data: [] }))
        ]);

        const blockData = blockRes.data;
        const complaints = complaintsRes.data || [];

        const pendingComplaints = complaints.filter(c => c.status === 'PENDING').length;
        const underReviewComplaints = complaints.filter(c => c.status === 'UNDER_REVIEW').length;
        const escalatedComplaints = complaints.filter(c => c.status === 'ESCALATED').length;
        const resolvedComplaints = complaints.filter(c => c.status === 'RESOLVED' || c.status === 'CLOSED').length;

        // Get students in block
        let totalStudents = 0;
        let allocatedRooms = 0;
        if (blockData.assigned) {
            try {
                const roomsRes = await apiCall(`${API_CONFIG.ENDPOINTS.ROOMS_BY_BLOCK}/${blockData.blockId}`);
                const rooms = roomsRes.data || [];
                allocatedRooms = rooms.filter(r => r.currentOccupancy > 0).length;
                totalStudents = rooms.reduce((sum, r) => sum + (r.currentOccupancy || 0), 0);
            } catch(e) {}
        }

        const recentComplaints = complaints.slice(0, 4);

        mainContent.innerHTML = `
            <div class="mb-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div>
                    <h2 class="text-3xl font-bold text-gray-800">Warden Dashboard</h2>
                    <p class="text-gray-500 mt-1">${blockData.assigned ? `Managing <span class="font-semibold text-indigo-600">${blockData.blockName}</span>` : 'Not assigned to a block yet'}</p>
                </div>
                <button onclick="loadPanel('complaints-management')" class="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition text-sm font-medium shadow">
                    <i class="fas fa-clipboard-list"></i> View All Complaints
                    ${pendingComplaints > 0 ? `<span class="bg-red-500 text-white text-xs rounded-full px-2 py-0.5">${pendingComplaints}</span>` : ''}
                </button>
            </div>

            <!-- Stat Cards -->
            <div class="grid grid-cols-2 lg:grid-cols-4 gap-5 mb-6">
                <div class="bg-gradient-to-br from-indigo-500 to-indigo-700 text-white p-5 rounded-2xl shadow-md cursor-pointer hover:from-indigo-600 hover:to-indigo-800 transition" onclick="loadPanel('student-list')">
                    <div class="flex items-center justify-between mb-2">
                        <div class="bg-white bg-opacity-20 rounded-xl p-2"><i class="fas fa-users text-xl"></i></div>
                    </div>
                    <p class="text-3xl font-bold">${totalStudents}</p>
                    <p class="text-indigo-200 text-sm mt-1">Students in block <i class="fas fa-arrow-right text-xs ml-1"></i></p>
                </div>

                <div class="bg-gradient-to-br from-emerald-500 to-emerald-700 text-white p-5 rounded-2xl shadow-md cursor-pointer hover:from-emerald-600 hover:to-emerald-800 transition" onclick="loadPanel('room-allocation')">
                    <div class="flex items-center justify-between mb-2">
                        <div class="bg-white bg-opacity-20 rounded-xl p-2"><i class="fas fa-door-open text-xl"></i></div>
                    </div>
                    <p class="text-3xl font-bold">${allocatedRooms}</p>
                    <p class="text-emerald-200 text-sm mt-1">Occupied rooms <i class="fas fa-arrow-right text-xs ml-1"></i></p>
                </div>

                <div class="bg-gradient-to-br from-yellow-500 to-yellow-600 text-white p-5 rounded-2xl shadow-md cursor-pointer hover:from-yellow-600 hover:to-yellow-700 transition" onclick="loadPanel('complaints-management')">
                    <div class="flex items-center justify-between mb-2">
                        <div class="bg-white bg-opacity-20 rounded-xl p-2"><i class="fas fa-exclamation-triangle text-xl"></i></div>
                    </div>
                    <p class="text-3xl font-bold">${pendingComplaints + underReviewComplaints}</p>
                    <p class="text-yellow-100 text-sm mt-1">Active complaints <i class="fas fa-arrow-right text-xs ml-1"></i></p>
                </div>

                <div class="bg-gradient-to-br from-red-500 to-red-600 text-white p-5 rounded-2xl shadow-md cursor-pointer hover:from-red-600 hover:to-red-700 transition" onclick="loadPanel('complaints-management')">
                    <div class="flex items-center justify-between mb-2">
                        <div class="bg-white bg-opacity-20 rounded-xl p-2"><i class="fas fa-arrow-up text-xl"></i></div>
                    </div>
                    <p class="text-3xl font-bold">${escalatedComplaints}</p>
                    <p class="text-red-100 text-sm mt-1">Escalated to admin <i class="fas fa-arrow-right text-xs ml-1"></i></p>
                </div>
            </div>

            <!-- Recent Complaints + Quick Actions -->
            <div class="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <div class="lg:col-span-2 bg-white rounded-2xl shadow-md p-6">
                    <div class="flex items-center justify-between mb-4">
                        <h3 class="text-lg font-semibold text-gray-800">Recent Complaints</h3>
                        <button onclick="loadPanel('complaints-management')" class="text-indigo-600 text-sm hover:underline">View All</button>
                    </div>
                    ${recentComplaints.length === 0 ? `
                        <div class="text-center py-8 text-gray-400">
                            <i class="fas fa-check-circle text-4xl mb-2 text-green-400"></i>
                            <p>No complaints in your block.</p>
                        </div>
                    ` : recentComplaints.map(c => {
                        const sc = c.status === 'PENDING' ? 'bg-yellow-100 text-yellow-800'
                            : c.status === 'ESCALATED' ? 'bg-red-100 text-red-800'
                            : c.status === 'RESOLVED' ? 'bg-green-100 text-green-800'
                            : 'bg-blue-100 text-blue-800';
                        return `<div class="flex items-center justify-between p-3 bg-gray-50 rounded-xl mb-2 hover:bg-indigo-50 transition cursor-pointer" onclick="loadPanel('complaints-management')">
                            <div>
                                <p class="text-sm font-semibold text-gray-800">${c.studentName} — Room ${c.roomNumber}</p>
                                <p class="text-xs text-gray-500">${c.category}: ${c.description.substring(0, 50)}${c.description.length > 50 ? '...' : ''}</p>
                            </div>
                            <span class="px-2 py-1 rounded-full text-xs font-semibold ${sc} ml-3 whitespace-nowrap">${c.status}</span>
                        </div>`;
                    }).join('')}
                </div>

                <div class="bg-white rounded-2xl shadow-md p-6">
                    <h3 class="text-lg font-semibold text-gray-800 mb-4">Quick Actions</h3>
                    <div class="space-y-3">
                        <button onclick="loadPanel('room-allocation')" class="w-full flex items-center gap-3 p-3 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl transition text-sm font-medium">
                            <i class="fas fa-door-open w-5"></i> Room Allocation
                        </button>
                        <button onclick="loadPanel('student-list')" class="w-full flex items-center gap-3 p-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-xl transition text-sm font-medium">
                            <i class="fas fa-users w-5"></i> Student List
                        </button>
                        <button onclick="loadPanel('complaints-management')" class="w-full flex items-center gap-3 p-3 bg-yellow-50 hover:bg-yellow-100 text-yellow-700 rounded-xl transition text-sm font-medium">
                            <i class="fas fa-clipboard-list w-5"></i>
                            <span class="flex-1 text-left">Complaints</span>
                            ${pendingComplaints > 0 ? `<span class="bg-red-500 text-white text-xs rounded-full px-2 py-0.5">${pendingComplaints}</span>` : ''}
                        </button>
                        <button onclick="loadPanel('room-change-requests')" class="w-full flex items-center gap-3 p-3 bg-gray-50 hover:bg-gray-100 text-gray-700 rounded-xl transition text-sm font-medium">
                            <i class="fas fa-exchange-alt w-5"></i> Room Change Requests
                        </button>
                    </div>

                    <!-- Complaint Summary -->
                    <div class="mt-5 pt-4 border-t border-gray-100">
                        <p class="text-xs text-gray-500 uppercase font-semibold mb-3">Complaint Summary</p>
                        <div class="space-y-2">
                            <div class="flex justify-between text-sm"><span class="text-gray-600">Pending</span><span class="font-semibold text-yellow-600">${pendingComplaints}</span></div>
                            <div class="flex justify-between text-sm"><span class="text-gray-600">Under Review</span><span class="font-semibold text-blue-600">${underReviewComplaints}</span></div>
                            <div class="flex justify-between text-sm"><span class="text-gray-600">Escalated</span><span class="font-semibold text-red-600">${escalatedComplaints}</span></div>
                            <div class="flex justify-between text-sm"><span class="text-gray-600">Resolved</span><span class="font-semibold text-green-600">${resolvedComplaints}</span></div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    } catch (error) {
        console.error('Error loading warden dashboard:', error);
    }
}

// ============================================
// NOTICE BOARD — Home Page + Admin Panel
// ============================================

// Load notices on home page (called on page load)
async function loadHomePageNotices() {
    const container = document.getElementById('noticesList');
    if (!container) return;
    try {
        const res = await apiCall(API_CONFIG.ENDPOINTS.NOTICES_PUBLIC);
        const notices = res.data || [];
        if (notices.length === 0) {
            container.innerHTML = `<div class="col-span-full text-center py-8 text-gray-400">
                <i class="fas fa-clipboard text-3xl mb-2"></i><p>No notices at this time.</p>
            </div>`;
            return;
        }
        container.innerHTML = notices.map(n => renderNoticeCard(n)).join('');
    } catch (e) {
        container.innerHTML = `<div class="col-span-full text-center py-4 text-gray-400">Unable to load notices.</div>`;
    }
}

function renderNoticeCard(n) {
    const catColors = {
        URGENT: 'bg-red-100 text-red-800 border-red-300',
        FEES: 'bg-blue-100 text-blue-800 border-blue-300',
        MESS: 'bg-green-100 text-green-800 border-green-300',
        MAINTENANCE: 'bg-yellow-100 text-yellow-800 border-yellow-300',
        GENERAL: 'bg-gray-100 text-gray-800 border-gray-300'
    };
    const catIcons = {
        URGENT: 'fa-exclamation-triangle', FEES: 'fa-rupee-sign',
        MESS: 'fa-utensils', MAINTENANCE: 'fa-tools', GENERAL: 'fa-info-circle'
    };
    const color = catColors[n.category] || catColors.GENERAL;
    const icon = catIcons[n.category] || catIcons.GENERAL;
    const date = new Date(n.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

    return `
        <div class="bg-white rounded-xl shadow-sm border border-amber-100 p-5 hover:shadow-md transition">
            <div class="flex items-center justify-between mb-3">
                <span class="px-2.5 py-1 rounded-full text-xs font-semibold border ${color}">
                    <i class="fas ${icon} mr-1"></i>${n.category}
                </span>
                <span class="text-xs text-gray-400">${date}</span>
            </div>
            <h3 class="font-bold text-gray-900 mb-2">${n.title}</h3>
            <p class="text-sm text-gray-600 leading-relaxed">${n.content}</p>
        </div>`;
}

// Load notices when landing page is shown
document.addEventListener('DOMContentLoaded', () => {
    loadHomePageNotices();
});

// ============================================
// ADMIN: Notice Board Panel
// ============================================

async function loadAdminNoticeBoard() {
    const mainContent = document.getElementById('mainContent');
    try {
        const res = await apiCall(API_CONFIG.ENDPOINTS.ADMIN_NOTICES);
        const notices = res.data || [];
        mainContent.innerHTML = getAdminNoticeBoardHTML(notices);
    } catch (e) {
        mainContent.innerHTML = `<div class="p-6 text-red-600">Failed to load notices: ${e.message}</div>`;
    }
}

function getAdminNoticeBoardHTML(notices) {
    return `
        <div class="mb-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
                <h2 class="text-3xl font-bold text-gray-800">Notice Board</h2>
                <p class="text-gray-500 mt-1">Manage announcements displayed on the home page</p>
            </div>
            <button onclick="showNoticeForm()" class="flex items-center gap-2 bg-indigo-600 text-white px-5 py-2.5 rounded-lg hover:bg-indigo-700 transition text-sm font-medium shadow">
                <i class="fas fa-plus"></i> Add Notice
            </button>
        </div>

        <div id="noticeFormContainer"></div>

        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            ${notices.length === 0 ? `
                <div class="col-span-full text-center py-12 text-gray-400 bg-white rounded-2xl shadow-sm">
                    <i class="fas fa-bullhorn text-4xl mb-3"></i>
                    <p>No notices yet. Add one to display on the home page.</p>
                </div>
            ` : notices.map(n => {
                const catColors = {
                    URGENT: 'bg-red-100 text-red-800', FEES: 'bg-blue-100 text-blue-800',
                    MESS: 'bg-green-100 text-green-800', MAINTENANCE: 'bg-yellow-100 text-yellow-800',
                    GENERAL: 'bg-gray-100 text-gray-800'
                };
                const color = catColors[n.category] || catColors.GENERAL;
                const date = new Date(n.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
                return `
                <div class="bg-white rounded-2xl shadow-sm border ${n.isActive ? 'border-green-200' : 'border-gray-200 opacity-60'} p-5">
                    <div class="flex items-center justify-between mb-3">
                        <span class="px-2.5 py-1 rounded-full text-xs font-semibold ${color}">${n.category}</span>
                        <div class="flex items-center gap-2">
                            <span class="text-xs ${n.isActive ? 'text-green-600 font-semibold' : 'text-gray-400'}">${n.isActive ? '● Live' : '○ Hidden'}</span>
                        </div>
                    </div>
                    <h3 class="font-bold text-gray-900 mb-1">${n.title}</h3>
                    <p class="text-sm text-gray-600 mb-3 line-clamp-3">${n.content}</p>
                    <p class="text-xs text-gray-400 mb-4">${date}</p>
                    <div class="flex gap-2">
                        <button onclick="showNoticeForm(${JSON.stringify(n).replace(/"/g, '&quot;')})"
                            class="flex-1 bg-indigo-50 text-indigo-700 py-1.5 rounded-lg text-xs font-medium hover:bg-indigo-100 transition">
                            <i class="fas fa-edit mr-1"></i>Edit
                        </button>
                        <button onclick="toggleNotice(${n.noticeId}, ${n.isActive})"
                            class="flex-1 ${n.isActive ? 'bg-yellow-50 text-yellow-700 hover:bg-yellow-100' : 'bg-green-50 text-green-700 hover:bg-green-100'} py-1.5 rounded-lg text-xs font-medium transition">
                            <i class="fas ${n.isActive ? 'fa-eye-slash' : 'fa-eye'} mr-1"></i>${n.isActive ? 'Hide' : 'Show'}
                        </button>
                        <button onclick="deleteNotice(${n.noticeId})"
                            class="bg-red-50 text-red-600 py-1.5 px-3 rounded-lg text-xs font-medium hover:bg-red-100 transition">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>`;
            }).join('')}
        </div>`;
}

window.showNoticeForm = function(notice = null) {
    const isEdit = notice !== null;
    const container = document.getElementById('noticeFormContainer');
    container.innerHTML = `
        <div class="bg-white rounded-2xl shadow-md p-6 mb-6 border border-indigo-100">
            <h3 class="text-lg font-semibold text-gray-800 mb-4">${isEdit ? 'Edit Notice' : 'Add New Notice'}</h3>
            <form id="noticeForm" class="space-y-4">
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-1">Title</label>
                    <input type="text" id="noticeTitle" required maxlength="200"
                        value="${isEdit ? notice.title : ''}"
                        class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        placeholder="e.g. Mess timing change for Diwali">
                </div>
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-1">Category</label>
                    <select id="noticeCategory" class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white">
                        ${['GENERAL','FEES','MESS','MAINTENANCE','URGENT'].map(c =>
                            `<option value="${c}" ${isEdit && notice.category === c ? 'selected' : ''}>${c}</option>`
                        ).join('')}
                    </select>
                </div>
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-1">Content</label>
                    <textarea id="noticeContent" required maxlength="2000" rows="4"
                        class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        placeholder="Write the full announcement here...">${isEdit ? notice.content : ''}</textarea>
                </div>
                <div class="flex gap-3">
                    <button type="submit" class="bg-indigo-600 text-white px-6 py-2 rounded-lg hover:bg-indigo-700 transition font-medium text-sm">
                        <i class="fas fa-save mr-2"></i>${isEdit ? 'Update Notice' : 'Publish Notice'}
                    </button>
                    <button type="button" onclick="document.getElementById('noticeFormContainer').innerHTML=''"
                        class="bg-gray-100 text-gray-700 px-6 py-2 rounded-lg hover:bg-gray-200 transition font-medium text-sm">
                        Cancel
                    </button>
                </div>
            </form>
        </div>`;

    document.getElementById('noticeForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const data = {
            title: document.getElementById('noticeTitle').value.trim(),
            content: document.getElementById('noticeContent').value.trim(),
            category: document.getElementById('noticeCategory').value,
            isActive: true
        };
        try {
            if (isEdit) {
                await apiCall(`${API_CONFIG.ENDPOINTS.ADMIN_NOTICES}/${notice.noticeId}?adminUserId=${currentUser.userId}`, 'PUT', data);
                alert('Notice updated successfully.');
            } else {
                await apiCall(`${API_CONFIG.ENDPOINTS.ADMIN_NOTICES}?adminUserId=${currentUser.userId}`, 'POST', data);
                alert('Notice published successfully.');
            }
            await loadAdminNoticeBoard();
        } catch (err) {
            alert('Failed: ' + err.message);
        }
    });
};

window.toggleNotice = async function(noticeId, currentlyActive) {
    try {
        await apiCall(`${API_CONFIG.ENDPOINTS.ADMIN_NOTICE_TOGGLE}/${noticeId}/toggle?adminUserId=${currentUser.userId}`, 'PUT');
        await loadAdminNoticeBoard();
    } catch (err) {
        alert('Failed to toggle: ' + err.message);
    }
};

window.deleteNotice = async function(noticeId) {
    if (!confirm('Delete this notice? It will be removed from the home page immediately.')) return;
    try {
        await apiCall(`${API_CONFIG.ENDPOINTS.ADMIN_NOTICES}/${noticeId}?adminUserId=${currentUser.userId}`, 'DELETE');
        await loadAdminNoticeBoard();
    } catch (err) {
        alert('Failed to delete: ' + err.message);
    }
};

// ============================================
// ATTENDANCE — Student, Warden, Admin Panels
// ============================================

// ── STUDENT ──────────────────────────────────────────────────────────────────

async function loadStudentAttendance() {
    const userId = currentUser.userId;
    const mainContent = document.getElementById('mainContent');

    try {
        const summaryRes = await apiCall(`${API_CONFIG.ENDPOINTS.ATTENDANCE_SUMMARY}/${userId}`);
        const summary = summaryRes.data;

        const historyRes = await apiCall(`${API_CONFIG.ENDPOINTS.ATTENDANCE_MY}/${userId}`);
        const history = historyRes.data || [];

        const statusColor = summary.todayStatus === 'PRESENT' ? 'bg-green-100 text-green-800 border-green-300'
            : summary.todayStatus === 'LATE' ? 'bg-yellow-100 text-yellow-800 border-yellow-300'
            : 'bg-red-100 text-red-800 border-red-300';

        const now = new Date();
        const hour = now.getHours();
        const inWindow = hour >= 22 && hour < 23;
        const windowMsg = inWindow
            ? '<span class="text-green-600 font-semibold">Attendance window is OPEN (10 PM – 11 PM)</span>'
            : '<span class="text-gray-500">Attendance window: 10:00 PM – 11:00 PM</span>';

        mainContent.innerHTML = `
            <div class="mb-6">
                <h2 class="text-3xl font-bold text-gray-800">Attendance</h2>
                <p class="text-gray-500 mt-1">${windowMsg}</p>
            </div>

            <!-- Summary Cards -->
            <div class="grid grid-cols-2 lg:grid-cols-4 gap-5 mb-6">
                <div class="bg-white p-5 rounded-2xl shadow-md text-center">
                    <p class="text-gray-500 text-sm mb-2">Today</p>
                    <span class="px-3 py-1.5 rounded-full text-sm font-semibold border ${statusColor}">${summary.todayStatus}</span>
                </div>
                <div class="bg-white p-5 rounded-2xl shadow-md text-center">
                    <p class="text-gray-500 text-sm">Present Days</p>
                    <p class="text-3xl font-bold text-indigo-600 mt-1">${summary.totalPresentDays}</p>
                </div>
                <div class="bg-white p-5 rounded-2xl shadow-md text-center">
                    <p class="text-gray-500 text-sm">Total Days</p>
                    <p class="text-3xl font-bold text-gray-700 mt-1">${summary.totalDaysSinceJoining}</p>
                </div>
                <div class="bg-white p-5 rounded-2xl shadow-md text-center">
                    <p class="text-gray-500 text-sm">Attendance %</p>
                    <p class="text-3xl font-bold ${summary.attendancePercentage >= 75 ? 'text-green-600' : 'text-red-600'} mt-1">${summary.attendancePercentage}%</p>
                </div>
            </div>

            <!-- Mark Attendance Button -->
            ${!summary.markedToday ? `
            <div class="bg-white rounded-2xl shadow-md p-6 mb-6 text-center">
                <i class="fas fa-map-marker-alt text-4xl text-indigo-400 mb-3"></i>
                <h3 class="text-lg font-semibold text-gray-800 mb-2">Mark Today's Attendance</h3>
                <p class="text-sm text-gray-500 mb-4">Make sure you are connected to hostel WiFi and allow location access.</p>
                <button id="markAttendanceBtn" onclick="markStudentAttendance(${userId})"
                    class="bg-indigo-600 text-white px-8 py-3 rounded-xl hover:bg-indigo-700 transition font-semibold shadow-md">
                    <i class="fas fa-check-circle mr-2"></i>Mark Attendance
                </button>
                <p id="attendanceMsg" class="mt-3 text-sm hidden"></p>
            </div>
            ` : `
            <div class="bg-green-50 border border-green-200 rounded-2xl p-6 mb-6 text-center">
                <i class="fas fa-check-circle text-4xl text-green-500 mb-2"></i>
                <p class="text-green-700 font-semibold">Attendance marked for today!</p>
            </div>
            `}

            <!-- History Table -->
            <div class="bg-white rounded-2xl shadow-md overflow-hidden">
                <div class="p-5 border-b flex items-center justify-between">
                    <h3 class="text-lg font-semibold text-gray-800">Attendance History (Last 30 Days)</h3>
                </div>
                <div class="overflow-x-auto">
                    <table class="w-full">
                        <thead class="bg-gray-50">
                            <tr>
                                <th class="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Date</th>
                                <th class="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Day</th>
                                <th class="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Status</th>
                                <th class="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Marked At</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-gray-100">
                            ${history.map(r => {
                                const sc = r.status === 'PRESENT' ? 'bg-green-100 text-green-800'
                                    : r.status === 'LATE' ? 'bg-yellow-100 text-yellow-800'
                                    : 'bg-red-100 text-red-800';
                                const d = new Date(r.date);
                                const dayName = d.toLocaleDateString('en-IN', { weekday: 'short' });
                                return `<tr class="hover:bg-gray-50">
                                    <td class="px-6 py-3 text-sm text-gray-800">${r.date}</td>
                                    <td class="px-6 py-3 text-sm text-gray-500">${dayName}</td>
                                    <td class="px-6 py-3"><span class="px-2.5 py-1 rounded-full text-xs font-semibold ${sc}">${r.status}</span></td>
                                    <td class="px-6 py-3 text-sm text-gray-500">${r.markedAt ? new Date(r.markedAt).toLocaleTimeString('en-IN', {hour:'2-digit', minute:'2-digit'}) : '—'}</td>
                                </tr>`;
                            }).join('')}
                        </tbody>
                    </table>
                </div>
            </div>`;
    } catch (e) {
        mainContent.innerHTML = `<div class="p-6 text-red-500">Failed to load attendance: ${e.message}</div>`;
    }
}

window.markStudentAttendance = async function(userId) {
    const btn = document.getElementById('markAttendanceBtn');
    const msg = document.getElementById('attendanceMsg');
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i>Getting location...';

    if (!navigator.geolocation) {
        msg.textContent = 'Geolocation is not supported by your browser.';
        msg.className = 'mt-3 text-sm text-red-600';
        msg.classList.remove('hidden');
        btn.disabled = false;
        btn.innerHTML = '<i class="fas fa-check-circle mr-2"></i>Mark Attendance';
        return;
    }

    navigator.geolocation.getCurrentPosition(
        async (position) => {
            try {
                btn.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i>Marking...';
                const res = await apiCall(
                    `${API_CONFIG.ENDPOINTS.ATTENDANCE_MARK}/${userId}`,
                    'POST',
                    { latitude: position.coords.latitude, longitude: position.coords.longitude }
                );
                if (res.status === 200) {
                    await loadStudentAttendance();
                }
            } catch (e) {
                msg.textContent = e.message;
                msg.className = 'mt-3 text-sm text-red-600';
                msg.classList.remove('hidden');
                btn.disabled = false;
                btn.innerHTML = '<i class="fas fa-check-circle mr-2"></i>Mark Attendance';
            }
        },
        (error) => {
            msg.textContent = 'Location access denied. Please allow location to mark attendance.';
            msg.className = 'mt-3 text-sm text-red-600';
            msg.classList.remove('hidden');
            btn.disabled = false;
            btn.innerHTML = '<i class="fas fa-check-circle mr-2"></i>Mark Attendance';
        },
        { enableHighAccuracy: true, timeout: 10000 }
    );
};

// ── WARDEN ────────────────────────────────────────────────────────────────────

async function loadWardenAttendance() {
    const mainContent = document.getElementById('mainContent');
    mainContent.innerHTML = getAttendanceSearchUI('warden');
    await runAttendanceSearch('warden');
}

// ── ADMIN ─────────────────────────────────────────────────────────────────────

async function loadAdminAttendanceReports() {
    const mainContent = document.getElementById('mainContent');
    mainContent.innerHTML = getAttendanceSearchUI('admin');
    await runAttendanceSearch('admin');
}

function getAttendanceSearchUI(role) {
    const today = new Date().toISOString().split('T')[0];
    const thirtyDaysAgo = new Date(Date.now() - 29 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const title = role === 'admin' ? 'Attendance Reports' : 'Attendance Management';

    return `
        <div class="mb-6">
            <h2 class="text-3xl font-bold text-gray-800">${title}</h2>
            <p class="text-gray-500 mt-1">Search and filter attendance records</p>
        </div>

        <!-- Search Filters -->
        <div class="bg-white rounded-2xl shadow-md p-6 mb-6">
            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-1">Room Number</label>
                    <input type="text" id="attRoomFilter" placeholder="e.g. 101"
                        class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm">
                </div>
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-1">Student Name</label>
                    <input type="text" id="attNameFilter" placeholder="Partial name..."
                        class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm">
                </div>
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-1">From Date</label>
                    <input type="date" id="attDateFrom" value="${thirtyDaysAgo}" max="${today}"
                        class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm">
                </div>
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-1">To Date</label>
                    <input type="date" id="attDateTo" value="${today}" max="${today}"
                        class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm">
                </div>
            </div>
            <div class="flex gap-3 mt-4">
                <button onclick="runAttendanceSearch('${role}')"
                    class="bg-indigo-600 text-white px-6 py-2 rounded-lg hover:bg-indigo-700 transition text-sm font-medium">
                    <i class="fas fa-search mr-2"></i>Search
                </button>
                <button onclick="clearAttendanceFilters('${role}')"
                    class="bg-gray-100 text-gray-700 px-6 py-2 rounded-lg hover:bg-gray-200 transition text-sm font-medium">
                    <i class="fas fa-times mr-2"></i>Clear
                </button>
            </div>
        </div>

        <!-- Results -->
        <div id="attendanceResults">
            <div class="text-center py-8 text-gray-400"><i class="fas fa-spinner fa-spin text-2xl"></i></div>
        </div>`;
}

window.runAttendanceSearch = async function(role) {
    const resultsDiv = document.getElementById('attendanceResults');
    if (!resultsDiv) return;

    resultsDiv.innerHTML = '<div class="text-center py-8 text-gray-400"><i class="fas fa-spinner fa-spin text-2xl"></i></div>';

    const roomNumber = document.getElementById('attRoomFilter')?.value.trim() || '';
    const name = document.getElementById('attNameFilter')?.value.trim() || '';
    const dateFrom = document.getElementById('attDateFrom')?.value || '';
    const dateTo = document.getElementById('attDateTo')?.value || '';

    // Validate future dates
    const today = new Date().toISOString().split('T')[0];
    if (dateTo && dateTo > today) {
        resultsDiv.innerHTML = '<div class="p-4 text-red-500">Date cannot be in the future.</div>';
        return;
    }

    try {
        let url = `${API_CONFIG.ENDPOINTS.ATTENDANCE_REPORT}?userId=${currentUser.userId}&role=${role.toUpperCase()}`;
        if (roomNumber) url += `&roomNumber=${encodeURIComponent(roomNumber)}`;
        if (name) url += `&name=${encodeURIComponent(name)}`;
        if (dateFrom) url += `&dateFrom=${dateFrom}`;
        if (dateTo) url += `&dateTo=${dateTo}`;

        const res = await apiCall(url);
        const records = res.data || [];

        if (records.length === 0) {
            resultsDiv.innerHTML = `<div class="bg-white rounded-2xl shadow-sm p-8 text-center text-gray-400">
                <i class="fas fa-search text-3xl mb-2"></i><p>No records found for the selected filters.</p>
            </div>`;
            return;
        }

        const presentCount = records.filter(r => r.status === 'PRESENT' || r.status === 'LATE').length;
        const absentCount = records.filter(r => r.status === 'ABSENT').length;

        resultsDiv.innerHTML = `
            <div class="flex gap-4 mb-4">
                <div class="bg-green-50 border border-green-200 rounded-xl px-5 py-3 text-center">
                    <p class="text-2xl font-bold text-green-600">${presentCount}</p>
                    <p class="text-xs text-green-700">Present</p>
                </div>
                <div class="bg-red-50 border border-red-200 rounded-xl px-5 py-3 text-center">
                    <p class="text-2xl font-bold text-red-600">${absentCount}</p>
                    <p class="text-xs text-red-700">Absent</p>
                </div>
                <div class="bg-gray-50 border border-gray-200 rounded-xl px-5 py-3 text-center">
                    <p class="text-2xl font-bold text-gray-700">${records.length}</p>
                    <p class="text-xs text-gray-600">Total Records</p>
                </div>
            </div>
            <div class="bg-white rounded-2xl shadow-md overflow-hidden">
                <div class="overflow-x-auto">
                    <table class="w-full">
                        <thead class="bg-gray-50">
                            <tr>
                                <th class="px-5 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Student</th>
                                <th class="px-5 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Room</th>
                                <th class="px-5 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Block</th>
                                <th class="px-5 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Date</th>
                                <th class="px-5 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Status</th>
                                <th class="px-5 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Marked At</th>
                            ${role === 'warden' ? '<th class="px-5 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Override</th>' : ''}
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-gray-100">
                            ${records.map(r => {
                                const sc = r.status === 'PRESENT' ? 'bg-green-100 text-green-800'
                                    : r.status === 'LATE' ? 'bg-yellow-100 text-yellow-800'
                                    : 'bg-red-100 text-red-800';
                                const now = new Date();
                                const hour = now.getHours();
                                const isToday = r.date === now.toISOString().split('T')[0];
                                const inOverrideWindow = hour === 23; // 11 PM - 12 AM
                                const canOverride = role === 'warden' && isToday && inOverrideWindow;
                                return `<tr class="hover:bg-gray-50">
                                    <td class="px-5 py-3 text-sm font-medium text-gray-900">${r.studentName}</td>
                                    <td class="px-5 py-3 text-sm text-gray-600">${r.roomNumber || '—'}</td>
                                    <td class="px-5 py-3 text-sm text-gray-600">${r.blockName || '—'}</td>
                                    <td class="px-5 py-3 text-sm text-gray-600">${r.date}</td>
                                    <td class="px-5 py-3"><span class="px-2.5 py-1 rounded-full text-xs font-semibold ${sc}">${r.status}</span></td>
                                    <td class="px-5 py-3 text-sm text-gray-500">${r.markedAt ? new Date(r.markedAt).toLocaleTimeString('en-IN', {hour:'2-digit', minute:'2-digit'}) : '—'}</td>
                                    ${role === 'warden' ? `<td class="px-5 py-3">
                                        ${canOverride ? `<button onclick="showOverrideModal(${r.studentId}, '${r.date}', '${r.status}', '${r.studentName}')"
                                            class="bg-orange-500 text-white px-3 py-1 rounded-lg text-xs hover:bg-orange-600 transition font-medium">
                                            <i class="fas fa-edit mr-1"></i>Override
                                        </button>` : `<span class="text-xs text-gray-400">${isToday ? 'Window closed' : '—'}</span>`}
                                    </td>` : ''}
                                </tr>`;
                            }).join('')}
                        </tbody>
                    </table>
                </div>
            </div>`;
    } catch (e) {
        resultsDiv.innerHTML = `<div class="p-4 text-red-500">Failed to load: ${e.message}</div>`;
    }
};

window.clearAttendanceFilters = function(role) {
    const today = new Date().toISOString().split('T')[0];
    const thirtyDaysAgo = new Date(Date.now() - 29 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    document.getElementById('attRoomFilter').value = '';
    document.getElementById('attNameFilter').value = '';
    document.getElementById('attDateFrom').value = thirtyDaysAgo;
    document.getElementById('attDateTo').value = today;
    runAttendanceSearch(role);
};

// ============================================
// ATTENDANCE OVERRIDE MODAL (Warden)
// ============================================
window.showOverrideModal = function(studentId, date, currentStatus, studentName) {
    const existingModal = document.getElementById('overrideModal');
    if (existingModal) existingModal.remove();

    const newStatus = currentStatus === 'PRESENT' || currentStatus === 'LATE' ? 'ABSENT' : 'PRESENT';
    const actionLabel = newStatus === 'ABSENT' ? 'Mark Absent (Proxy Detected)' : 'Mark Present (Late Arrival)';
    const actionColor = newStatus === 'ABSENT' ? 'bg-red-600 hover:bg-red-700' : 'bg-green-600 hover:bg-green-700';

    document.body.insertAdjacentHTML('beforeend', `
        <div id="overrideModal" class="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4 fade-in">
            <div class="bg-white rounded-2xl shadow-2xl max-w-md w-full slide-in">
                <div class="p-5 border-b">
                    <h3 class="text-lg font-bold text-gray-800">Override Attendance</h3>
                    <p class="text-sm text-gray-500 mt-1">${studentName} — ${date}</p>
                </div>
                <div class="p-5 space-y-4">
                    <div class="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
                        <span class="text-sm text-gray-600">Current Status:</span>
                        <span class="px-2.5 py-1 rounded-full text-xs font-semibold ${currentStatus === 'PRESENT' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}">${currentStatus}</span>
                        <span class="text-gray-400">→</span>
                        <span class="px-2.5 py-1 rounded-full text-xs font-semibold ${newStatus === 'PRESENT' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}">${newStatus}</span>
                    </div>
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-1">Reason <span class="text-red-500">*</span></label>
                        <textarea id="overrideReason" rows="3" required
                            class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-400 text-sm"
                            placeholder="${newStatus === 'ABSENT' ? 'e.g. Proxy attendance detected — student was not present' : 'e.g. Student was present but forgot to mark attendance'}"></textarea>
                    </div>
                </div>
                <div class="p-5 border-t flex gap-3">
                    <button onclick="submitOverride(${studentId}, '${date}', '${newStatus}')"
                        class="flex-1 ${actionColor} text-white py-2.5 rounded-xl font-semibold transition text-sm">
                        <i class="fas fa-check mr-2"></i>${actionLabel}
                    </button>
                    <button onclick="document.getElementById('overrideModal').remove()"
                        class="flex-1 bg-gray-100 text-gray-700 py-2.5 rounded-xl font-semibold hover:bg-gray-200 transition text-sm">
                        Cancel
                    </button>
                </div>
            </div>
        </div>`);
};

window.submitOverride = async function(studentId, date, newStatus) {
    const reason = document.getElementById('overrideReason').value.trim();
    if (!reason) {
        alert('Please provide a reason for the override.');
        return;
    }
    try {
        await apiCall(
            `${API_CONFIG.ENDPOINTS.ATTENDANCE_OVERRIDE}/${studentId}/${date}?wardenUserId=${currentUser.userId}`,
            'PUT',
            { status: newStatus, reason }
        );
        document.getElementById('overrideModal').remove();
        alert(`✅ Attendance updated to ${newStatus}.`);
        await runAttendanceSearch('warden');
    } catch (e) {
        alert('Failed to override: ' + e.message);
    }
};


// ============================================
// ADMIN: Student Management (Req 1 — Delete Student)
// ============================================

window.loadAdminStudentManagement = async function () {
    const mainContent = document.getElementById('mainContent');
    mainContent.innerHTML = `
        <div class="mb-6">
            <h2 class="text-3xl font-bold text-gray-800">Student Management</h2>
            <p class="text-gray-500 mt-1">View and manage all registered students</p>
        </div>
        <div id="studentMgmtContent">
            <div class="text-center py-12 text-gray-400">
                <i class="fas fa-spinner fa-spin text-3xl"></i>
            </div>
        </div>`;
    await renderStudentManagementTable();
};

async function renderStudentManagementTable() {
    const container = document.getElementById('studentMgmtContent');
    try {
        const res = await apiCall(API_CONFIG.ENDPOINTS.ADMIN_STUDENTS);
        const students = res.data || [];

        if (students.length === 0) {
            container.innerHTML = `
                <div class="bg-white rounded-2xl shadow-sm p-12 text-center text-gray-400">
                    <i class="fas fa-users text-4xl mb-3"></i>
                    <p class="text-lg">No students registered yet.</p>
                </div>`;
            return;
        }

        const unseenCount = students.filter(s => !s.adminSeen).length;

        container.innerHTML = `
            ${unseenCount > 0 ? `
            <div class="mb-4 flex items-center gap-2 bg-red-50 border border-red-200 rounded-xl px-4 py-2.5 text-sm text-red-700 w-fit">
                <span class="w-2.5 h-2.5 bg-red-500 rounded-full inline-block"></span>
                <span><strong>${unseenCount}</strong> new student${unseenCount > 1 ? 's' : ''} not yet reviewed</span>
            </div>` : ''}
            <div class="bg-white rounded-2xl shadow-md overflow-hidden">
                <div class="overflow-x-auto">
                    <table class="w-full">
                        <thead class="bg-gray-50">
                            <tr>
                                <th class="px-5 py-3 text-left text-xs font-semibold text-gray-600 uppercase">#</th>
                                <th class="px-5 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Name</th>
                                <th class="px-5 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Username</th>
                                <th class="px-5 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Email</th>
                                <th class="px-5 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Phone</th>
                                <th class="px-5 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Gender</th>
                                <th class="px-5 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Room</th>
                                <th class="px-5 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Joined</th>
                                <th class="px-5 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Actions</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-gray-100" id="studentTableBody">
                            ${students.map((s, i) => `
                                <tr id="student-row-${s.studentId}" class="hover:bg-gray-50 transition ${!s.adminSeen ? 'bg-red-50' : ''}">
                                    <td class="px-5 py-3 text-sm text-gray-500">${i + 1}</td>
                                    <td class="px-5 py-3 text-sm font-semibold text-gray-900">
                                        <div class="flex items-center gap-2">
                                            ${!s.adminSeen ? `<span id="dot-${s.studentId}" class="w-2.5 h-2.5 bg-red-500 rounded-full flex-shrink-0" title="New — not yet reviewed"></span>` : `<span class="w-2.5 h-2.5 flex-shrink-0"></span>`}
                                            ${s.fullName}
                                        </div>
                                    </td>
                                    <td class="px-5 py-3 text-sm text-gray-600">${s.username}</td>
                                    <td class="px-5 py-3 text-sm text-gray-600">${s.email}</td>
                                    <td class="px-5 py-3 text-sm text-gray-600">${s.phone}</td>
                                    <td class="px-5 py-3 text-sm text-gray-600">${s.gender}</td>
                                    <td class="px-5 py-3 text-sm">
                                        ${s.hasRoom
                                            ? `<span class="px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs font-medium">${s.blockName} - ${s.roomNumber}</span>`
                                            : `<span class="px-2 py-1 bg-yellow-100 text-yellow-700 rounded-full text-xs font-medium">Not Allocated</span>`}
                                    </td>
                                    <td class="px-5 py-3 text-sm text-gray-500">
                                        ${s.createdAt ? new Date(s.createdAt).toLocaleDateString('en-IN') : '—'}
                                    </td>
                                    <td class="px-5 py-3">
                                        <div class="flex items-center gap-2">
                                            <button onclick="viewStudentFullProfile(${s.studentId})"
                                                class="bg-indigo-500 hover:bg-indigo-600 text-white px-3 py-1.5 rounded-lg text-xs font-medium transition flex items-center gap-1" title="View Profile">
                                                <i class="fas fa-eye"></i> View
                                            </button>
                                            <button onclick="adminSendPaymentReminder(${s.userId}, '${s.fullName.replace(/'/g, "\\'")}')"
                                                class="bg-yellow-500 hover:bg-yellow-600 text-white px-3 py-1.5 rounded-lg text-xs font-medium transition flex items-center gap-1" title="Send Fee Reminder">
                                                <i class="fas fa-bell"></i> Remind
                                            </button>
                                            <button onclick="confirmDeleteStudent(${s.studentId}, '${s.fullName.replace(/'/g, "\\'")}')"
                                                class="bg-red-500 hover:bg-red-600 text-white px-3 py-1.5 rounded-lg text-xs font-medium transition flex items-center gap-1" title="Delete Student">
                                                <i class="fas fa-trash-alt"></i> Delete
                                            </button>
                                        </div>
                                    </td>
                                </tr>`).join('')}
                        </tbody>
                    </table>
                </div>
            </div>`;
    } catch (e) {
        container.innerHTML = `<div class="p-6 text-red-500">Failed to load students: ${e.message}</div>`;
    }
}

window.confirmDeleteStudent = function (studentId, studentName) {
    const existingModal = document.getElementById('deleteStudentModal');
    if (existingModal) existingModal.remove();

    document.body.insertAdjacentHTML('beforeend', `
        <div id="deleteStudentModal" class="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4 fade-in">
            <div class="bg-white rounded-2xl shadow-2xl max-w-md w-full slide-in">
                <div class="p-6">
                    <div class="flex items-center justify-center w-14 h-14 bg-orange-100 rounded-full mx-auto mb-4">
                        <i class="fas fa-user-slash text-orange-600 text-2xl"></i>
                    </div>
                    <h3 class="text-xl font-bold text-gray-900 text-center mb-2">Deactivate Student</h3>
                    <p class="text-gray-600 text-center text-sm mb-1">
                        You are about to deactivate:
                    </p>
                    <p class="text-center font-semibold text-gray-900 mb-4">${studentName}</p>
                    <div class="bg-orange-50 border border-orange-200 rounded-xl p-3 mb-6 text-sm text-orange-700">
                        <i class="fas fa-info-circle mr-1"></i>
                        Login will be blocked and their room will be freed. All records (payments, attendance, complaints) are safely preserved.
                    </div>
                    <div class="flex gap-3">
                        <button onclick="executeDeleteStudent(${studentId})"
                            class="flex-1 bg-orange-600 hover:bg-orange-700 text-white py-2.5 rounded-xl font-semibold transition text-sm">
                            <i class="fas fa-user-slash mr-2"></i>Yes, Deactivate
                        </button>
                        <button onclick="document.getElementById('deleteStudentModal').remove()"
                            class="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 py-2.5 rounded-xl font-semibold transition text-sm">
                            Cancel
                        </button>
                    </div>
                </div>
            </div>
        </div>`);
};

window.executeDeleteStudent = async function (studentId) {
    document.getElementById('deleteStudentModal').remove();
    try {
        await apiCall(`${API_CONFIG.ENDPOINTS.ADMIN_STUDENTS}/${studentId}`, 'DELETE');
        // Remove the row from the table without full reload
        const row = document.getElementById(`student-row-${studentId}`);
        if (row) {
            row.style.transition = 'opacity 0.3s';
            row.style.opacity = '0';
            setTimeout(() => row.remove(), 300);
        }
        // Show success toast
        showToast('Student deactivated. Login blocked, room freed, all records preserved.', 'success');
    } catch (e) {
        showToast('Failed to delete student: ' + e.message, 'error');
    }
};

window.markStudentSeenAndAck = async function (studentId) {
    try {
        await apiCall(`${API_CONFIG.ENDPOINTS.ADMIN_STUDENT_MARK_SEEN}/${studentId}/mark-seen`, 'POST');
        // Remove red dot
        const dot = document.getElementById(`dot-${studentId}`);
        if (dot) dot.remove();
        // Remove row highlight
        const row = document.getElementById(`student-row-${studentId}`);
        if (row) row.classList.remove('bg-red-50');
        // Hide the mark-seen button
        const btn = document.getElementById(`seen-btn-${studentId}`);
        if (btn) btn.classList.add('hidden');
        // Update the banner count
        updateUnseenBanner();
    } catch (e) {
        console.error('Failed to mark student as seen:', e);
        showToast('Failed to mark as seen: ' + e.message, 'error');
    }
};

function updateUnseenBanner() {
    const remainingDots = document.querySelectorAll('[id^="dot-"]');
    const banner = document.querySelector('.bg-red-50.border.border-red-200.rounded-xl');
    if (banner) {
        if (remainingDots.length === 0) {
            banner.remove();
        } else {
            const countEl = banner.querySelector('strong');
            if (countEl) countEl.textContent = remainingDots.length;
            const label = banner.querySelector('span:last-child');
            if (label) label.innerHTML = `<strong>${remainingDots.length}</strong> new student${remainingDots.length > 1 ? 's' : ''} not yet reviewed`;
        }
    }
}

function showToast(message, type = 'success') {
    const existing = document.getElementById('adminToast');
    if (existing) existing.remove();
    const color = type === 'success' ? 'bg-green-600' : 'bg-red-600';
    document.body.insertAdjacentHTML('beforeend', `
        <div id="adminToast" class="fixed bottom-6 right-6 ${color} text-white px-5 py-3 rounded-xl shadow-lg z-50 text-sm font-medium fade-in flex items-center gap-2">
            <i class="fas ${type === 'success' ? 'fa-check-circle' : 'fa-times-circle'}"></i>
            ${message}
        </div>`);
    setTimeout(() => {
        const t = document.getElementById('adminToast');
        if (t) t.remove();
    }, 3500);
}

// ============================================
// STUDENT: Passport Photo Upload from Profile
// ============================================

window.previewProfilePhoto = function(input) {
    const previewBox = document.getElementById('profilePhotoPreviewBox');
    const previewImg = document.getElementById('profilePhotoPreviewImg');
    const previewName = document.getElementById('profilePhotoPreviewName');
    const errorEl = document.getElementById('profilePhotoError');

    errorEl.classList.add('hidden');

    if (input.files && input.files[0]) {
        const file = input.files[0];
        const sizeMB = file.size / 1024 / 1024;

        if (sizeMB > 2) {
            errorEl.textContent = 'Photo must be less than 2MB.';
            errorEl.classList.remove('hidden');
            input.value = '';
            previewBox.classList.add('hidden');
            return;
        }
        if (!file.type.startsWith('image/')) {
            errorEl.textContent = 'Only image files (JPG, PNG) are accepted.';
            errorEl.classList.remove('hidden');
            input.value = '';
            previewBox.classList.add('hidden');
            return;
        }

        const reader = new FileReader();
        reader.onload = e => {
            previewImg.src = e.target.result;
            previewName.textContent = `${file.name} (${sizeMB.toFixed(2)} MB)`;
            previewBox.classList.remove('hidden');
        };
        reader.readAsDataURL(file);
    }
};

window.submitProfilePhoto = async function(studentId) {
    const input = document.getElementById('profilePhotoInput');
    const errorEl = document.getElementById('profilePhotoError');
    const file = input.files[0];

    if (!file) {
        errorEl.textContent = 'Please select a photo first.';
        errorEl.classList.remove('hidden');
        return;
    }

    try {
        const formData = new FormData();
        formData.append('photo', file);
        await apiCall(`${API_CONFIG.ENDPOINTS.STUDENT_UPLOAD_PHOTO}/${currentUser.userId}`, 'POST', formData, true);
        showToast('Passport photo updated successfully.', 'success');
        // Reload the profile panel to show the new photo
        setTimeout(() => loadPanel('profile'), 800);
    } catch (e) {
        errorEl.textContent = 'Upload failed: ' + e.message;
        errorEl.classList.remove('hidden');
    }
};

// ============================================
// WARDEN: Limited Student Profile Modal (Req 6)
// ============================================

window.viewStudentLimitedProfile = async function(studentId, showAllocateBtn = false) {
    // Show loading modal first
    const existing = document.getElementById('studentLimitedProfileModal');
    if (existing) existing.remove();

    document.body.insertAdjacentHTML('beforeend', `
        <div id="studentLimitedProfileModal" class="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4 fade-in">
            <div class="bg-white rounded-2xl shadow-2xl max-w-md w-full slide-in">
                <div class="p-6 text-center">
                    <i class="fas fa-spinner fa-spin text-indigo-500 text-2xl"></i>
                    <p class="text-gray-500 mt-2 text-sm">Loading student details...</p>
                </div>
            </div>
        </div>`);

    try {
        const res = await apiCall(`${API_CONFIG.ENDPOINTS.WARDEN_STUDENT_PROFILE}/${studentId}/profile`);
        const p = res.data;

        const photoHtml = p.photoPath
            ? `<img src="${API_CONFIG.BASE_URL.replace('/api','')}/api/files/${p.photoPath}"
                    onerror="this.src='https://ui-avatars.com/api/?name=${encodeURIComponent(p.fullName)}&background=4F46E5&color=fff&size=128'"
                    class="w-28 h-28 rounded-full mx-auto object-cover border-4 border-indigo-100 mb-3">`
            : `<img src="https://ui-avatars.com/api/?name=${encodeURIComponent(p.fullName)}&background=4F46E5&color=fff&size=128"
                    class="w-28 h-28 rounded-full mx-auto border-4 border-indigo-100 mb-3">`;

        const roomHtml = p.hasRoom
            ? `<span class="px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs font-medium">${p.blockName} — Room ${p.roomNumber}</span>`
            : `<span class="px-2 py-1 bg-yellow-100 text-yellow-700 rounded-full text-xs font-medium">No room allocated</span>`;

        document.getElementById('studentLimitedProfileModal').innerHTML = `
            <div class="bg-white rounded-2xl shadow-2xl max-w-md w-full slide-in">
                <div class="flex items-center justify-between px-6 pt-5 pb-3 border-b">
                    <h3 class="text-lg font-bold text-gray-800">Student Details</h3>
                    <button onclick="document.getElementById('studentLimitedProfileModal').remove()"
                        class="text-gray-400 hover:text-gray-700 transition">
                        <i class="fas fa-times text-xl"></i>
                    </button>
                </div>
                <div class="p-6">
                    <div class="text-center mb-5">
                        ${photoHtml}
                        <h4 class="text-xl font-bold text-gray-900">${p.fullName}</h4>
                        <span class="inline-block mt-1 px-3 py-1 ${p.gender === 'MALE' ? 'bg-blue-100 text-blue-800' : 'bg-pink-100 text-pink-800'} rounded-full text-xs font-semibold">
                            ${p.gender}
                        </span>
                    </div>
                    <div class="space-y-3 text-sm">
                        <div class="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
                            <i class="fas fa-phone text-indigo-500 w-4"></i>
                            <div>
                                <p class="text-xs text-gray-500">Phone</p>
                                <p class="font-medium text-gray-900">${p.phone}</p>
                            </div>
                        </div>
                        <div class="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
                            <i class="fas fa-graduation-cap text-indigo-500 w-4"></i>
                            <div>
                                <p class="text-xs text-gray-500">University</p>
                                <p class="font-medium text-gray-900">${p.university || 'N/A'}</p>
                            </div>
                        </div>
                        <div class="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
                            <i class="fas fa-book text-indigo-500 w-4"></i>
                            <div>
                                <p class="text-xs text-gray-500">Course</p>
                                <p class="font-medium text-gray-900">${p.course || 'N/A'}</p>
                            </div>
                        </div>
                        <div class="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
                            <i class="fas fa-door-open text-indigo-500 w-4"></i>
                            <div>
                                <p class="text-xs text-gray-500">Room Status</p>
                                ${roomHtml}
                            </div>
                        </div>
                    </div>
                    ${showAllocateBtn ? `
                    <button onclick="selectStudentForAllocation(${p.studentId}, '${p.fullName.replace(/'/g, "\\'")}', '${p.gender}'); document.getElementById('studentLimitedProfileModal').remove();"
                        class="w-full mt-5 bg-indigo-600 hover:bg-indigo-700 text-white py-2.5 rounded-xl font-semibold transition text-sm">
                        <i class="fas fa-check mr-2"></i>Select for Room Allocation
                    </button>` : ''}
                </div>
            </div>`;
    } catch (e) {
        document.getElementById('studentLimitedProfileModal').innerHTML = `
            <div class="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6">
                <p class="text-red-500 text-center">Failed to load student details: ${e.message}</p>
                <button onclick="document.getElementById('studentLimitedProfileModal').remove()"
                    class="w-full mt-4 bg-gray-100 text-gray-700 py-2 rounded-xl text-sm">Close</button>
            </div>`;
    }
};

// ============================================
// WARDEN: Student List — Block Students with View Button
// ============================================

async function getWardenStudentList() {
    const userId = currentUser.userId;
    const mainContent = document.getElementById('mainContent');

    mainContent.innerHTML = `
        <div class="mb-6">
            <h2 class="text-3xl font-bold text-gray-800">Student List</h2>
            <p class="text-gray-500 mt-1">Students allocated in your block</p>
        </div>
        <div class="text-center py-12 text-gray-400">
            <i class="fas fa-spinner fa-spin text-3xl"></i>
        </div>`;

    try {
        const res = await apiCall(`${API_CONFIG.ENDPOINTS.WARDEN_BLOCK_STUDENTS}/${userId}`);
        const students = res.data || [];

        if (students.length === 0) {
            mainContent.innerHTML = `
                <div class="mb-6">
                    <h2 class="text-3xl font-bold text-gray-800">Student List</h2>
                    <p class="text-gray-500 mt-1">Students allocated in your block</p>
                </div>
                <div class="bg-white rounded-2xl shadow-sm p-12 text-center text-gray-400">
                    <i class="fas fa-users text-4xl mb-3"></i>
                    <p>No students allocated in your block yet.</p>
                </div>`;
            return;
        }

        mainContent.innerHTML = `
            <div class="mb-6">
                <h2 class="text-3xl font-bold text-gray-800">Student List</h2>
                <p class="text-gray-500 mt-1">${students.length} student${students.length > 1 ? 's' : ''} in your block</p>
            </div>
            <div class="bg-white rounded-2xl shadow-md overflow-hidden">
                <div class="overflow-x-auto">
                    <table class="w-full">
                        <thead class="bg-gray-50">
                            <tr>
                                <th class="px-5 py-3 text-left text-xs font-semibold text-gray-600 uppercase">#</th>
                                <th class="px-5 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Name</th>
                                <th class="px-5 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Room</th>
                                <th class="px-5 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Phone</th>
                                <th class="px-5 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Gender</th>
                                <th class="px-5 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Course</th>
                                <th class="px-5 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Actions</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-gray-100">
                            ${students.map((s, i) => `
                                <tr class="hover:bg-gray-50 transition">
                                    <td class="px-5 py-3 text-sm text-gray-500">${i + 1}</td>
                                    <td class="px-5 py-3 text-sm font-semibold text-gray-900">
                                        <div class="flex items-center gap-2">
                                            ${s.photoPath
                                                ? `<img src="${API_CONFIG.BASE_URL.replace('/api','')}/api/files/${s.photoPath}"
                                                        class="w-8 h-8 rounded-full object-cover border border-gray-200"
                                                        onerror="this.style.display='none'">`
                                                : `<div class="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 text-xs font-bold">${s.fullName.charAt(0)}</div>`
                                            }
                                            ${s.fullName}
                                        </div>
                                    </td>
                                    <td class="px-5 py-3 text-sm text-gray-600">
                                        <span class="px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs font-medium">${s.blockName} - ${s.roomNumber}</span>
                                    </td>
                                    <td class="px-5 py-3 text-sm text-gray-600">${s.phone}</td>
                                    <td class="px-5 py-3 text-sm">
                                        <span class="px-2 py-1 ${s.gender === 'MALE' ? 'bg-blue-100 text-blue-700' : 'bg-pink-100 text-pink-700'} rounded-full text-xs font-medium">${s.gender}</span>
                                    </td>
                                    <td class="px-5 py-3 text-sm text-gray-600">${s.course || '—'}</td>
                                    <td class="px-5 py-3">
                                        <button onclick="viewStudentLimitedProfile(${s.studentId})"
                                            class="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 px-3 py-1.5 rounded-lg text-xs font-medium transition border border-indigo-200">
                                            <i class="fas fa-eye mr-1"></i>View
                                        </button>
                                    </td>
                                </tr>`).join('')}
                        </tbody>
                    </table>
                </div>
            </div>`;
    } catch (e) {
        mainContent.innerHTML = `<div class="p-6 text-red-500">Failed to load students: ${e.message}</div>`;
    }
}

window.getWardenStudentList = getWardenStudentList;

// ============================================
// ADMIN: Full Student Profile Modal (Req 7)
// ============================================

window.viewStudentFullProfile = async function(studentId) {
    const existing = document.getElementById('studentFullProfileModal');
    if (existing) existing.remove();

    document.body.insertAdjacentHTML('beforeend', `
        <div id="studentFullProfileModal" class="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4 fade-in">
            <div class="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto slide-in">
                <div class="p-6 text-center">
                    <i class="fas fa-spinner fa-spin text-indigo-500 text-2xl"></i>
                    <p class="text-gray-500 mt-2 text-sm">Loading full profile...</p>
                </div>
            </div>
        </div>`);

    try {
        const res = await apiCall(`${API_CONFIG.ENDPOINTS.ADMIN_STUDENT_FULL_PROFILE}/${studentId}/full-profile`);
        const p = res.data;

        // Clear red dot since viewing marks as seen
        const dot = document.getElementById(`dot-${studentId}`);
        if (dot) dot.remove();
        const row = document.getElementById(`student-row-${studentId}`);
        if (row) row.classList.remove('bg-red-50');
        updateUnseenBanner();

        const baseUrl = API_CONFIG.BASE_URL.replace('/api', '');

        const photoHtml = p.photoPath
            ? `<img src="${baseUrl}/api/files/${p.photoPath}"
                    onerror="this.src='https://ui-avatars.com/api/?name=${encodeURIComponent(p.fullName)}&background=4F46E5&color=fff&size=128'"
                    class="w-32 h-32 rounded-full mx-auto object-cover border-4 border-indigo-100 mb-3">`
            : `<img src="https://ui-avatars.com/api/?name=${encodeURIComponent(p.fullName)}&background=4F46E5&color=fff&size=128"
                    class="w-32 h-32 rounded-full mx-auto border-4 border-indigo-100 mb-3">`;

        const idProofHtml = p.idProofPath
            ? (p.idProofPath.endsWith('.pdf')
                ? `<a href="${baseUrl}/api/files/${p.idProofPath}" target="_blank"
                        class="inline-flex items-center gap-2 px-4 py-2 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm hover:bg-red-100 transition">
                        <i class="fas fa-file-pdf"></i> View PDF
                    </a>`
                : `<img src="${baseUrl}/api/files/${p.idProofPath}"
                        onerror="this.alt='Failed to load'"
                        class="max-w-full max-h-48 rounded-lg border border-gray-200 object-contain">`)
            : `<span class="text-gray-400 text-sm italic">Not uploaded</span>`;

        const roomHtml = p.hasRoom
            ? `<div class="grid grid-cols-2 gap-3">
                <div class="bg-green-50 border border-green-200 p-3 rounded-xl">
                    <p class="text-xs text-green-600">Block</p>
                    <p class="font-bold text-green-800">${p.blockName} (${p.blockType})</p>
                </div>
                <div class="bg-blue-50 border border-blue-200 p-3 rounded-xl">
                    <p class="text-xs text-blue-600">Room</p>
                    <p class="font-bold text-blue-800">${p.roomNumber}</p>
                </div>
                <div class="bg-gray-50 p-3 rounded-xl">
                    <p class="text-xs text-gray-500">Warden</p>
                    <p class="font-medium text-gray-800">${p.wardenName || '—'}</p>
                </div>
                <div class="bg-gray-50 p-3 rounded-xl">
                    <p class="text-xs text-gray-500">Allocated On</p>
                    <p class="font-medium text-gray-800">${p.allocationDate ? new Date(p.allocationDate).toLocaleDateString('en-IN') : '—'}</p>
                </div>
               </div>`
            : `<div class="bg-yellow-50 border border-yellow-200 rounded-xl p-3 text-sm text-yellow-700">
                <i class="fas fa-exclamation-circle mr-1"></i> No room allocated yet
               </div>`;

        document.getElementById('studentFullProfileModal').innerHTML = `
            <div class="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto slide-in">
                <div class="flex items-center justify-between px-6 pt-5 pb-3 border-b sticky top-0 bg-white z-10">
                    <h3 class="text-lg font-bold text-gray-800">Full Student Profile</h3>
                    <button onclick="document.getElementById('studentFullProfileModal').remove()"
                        class="text-gray-400 hover:text-gray-700 transition">
                        <i class="fas fa-times text-xl"></i>
                    </button>
                </div>
                <div class="p-6 space-y-6">
                    <!-- Photo & Name -->
                    <div class="text-center">
                        ${photoHtml}
                        <h4 class="text-2xl font-bold text-gray-900">${p.fullName}</h4>
                        <p class="text-gray-500 text-sm">@${p.username}</p>
                        <span class="inline-block mt-2 px-3 py-1 ${p.gender === 'MALE' ? 'bg-blue-100 text-blue-800' : 'bg-pink-100 text-pink-800'} rounded-full text-xs font-semibold">
                            ${p.gender}
                        </span>
                    </div>

                    <!-- Personal Info -->
                    <div>
                        <h5 class="text-sm font-semibold text-gray-500 uppercase mb-3">Personal Information</h5>
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                            <div class="bg-gray-50 p-3 rounded-xl">
                                <p class="text-xs text-gray-500">Email</p>
                                <p class="font-medium text-gray-900">${p.email}</p>
                            </div>
                            <div class="bg-gray-50 p-3 rounded-xl">
                                <p class="text-xs text-gray-500">Phone</p>
                                <p class="font-medium text-gray-900">${p.phone}</p>
                            </div>
                            <div class="bg-gray-50 p-3 rounded-xl">
                                <p class="text-xs text-gray-500">University</p>
                                <p class="font-medium text-gray-900">${p.university || '—'}</p>
                            </div>
                            <div class="bg-gray-50 p-3 rounded-xl">
                                <p class="text-xs text-gray-500">Course</p>
                                <p class="font-medium text-gray-900">${p.course || '—'}</p>
                            </div>
                            <div class="bg-gray-50 p-3 rounded-xl md:col-span-2">
                                <p class="text-xs text-gray-500">Address</p>
                                <p class="font-medium text-gray-900">${p.address || '—'}</p>
                            </div>
                            <div class="bg-gray-50 p-3 rounded-xl">
                                <p class="text-xs text-gray-500">Registered On</p>
                                <p class="font-medium text-gray-900">${p.registeredAt ? new Date(p.registeredAt).toLocaleDateString('en-IN') : '—'}</p>
                            </div>
                        </div>
                    </div>

                    <!-- Room Allocation -->
                    <div>
                        <h5 class="text-sm font-semibold text-gray-500 uppercase mb-3">Room Allocation</h5>
                        ${roomHtml}
                    </div>

                    <!-- ID Proof -->
                    <div>
                        <h5 class="text-sm font-semibold text-gray-500 uppercase mb-3">ID Proof</h5>
                        ${idProofHtml}
                    </div>
                </div>
            </div>`;
    } catch (e) {
        document.getElementById('studentFullProfileModal').innerHTML = `
            <div class="bg-white rounded-2xl shadow-2xl max-w-2xl w-full p-6">
                <p class="text-red-500 text-center">Failed to load profile: ${e.message}</p>
                <button onclick="document.getElementById('studentFullProfileModal').remove()"
                    class="w-full mt-4 bg-gray-100 text-gray-700 py-2 rounded-xl text-sm">Close</button>
            </div>`;
    }
};

// ============================================
// Override panel functions to use real backend data
// ============================================

// Admin: Student Management — block-based flow with New Users tab
window.getAdminStudentManagement = async function() {
    try {
        // Fetch both blocks and pending students in parallel
        const [blocksRes, pendingRes] = await Promise.all([
            apiCall(API_CONFIG.ENDPOINTS.ADMIN_BLOCKS_STATS),
            apiCall(API_CONFIG.ENDPOINTS.ADMIN_STUDENTS_PENDING)
        ]);
        const blocks = blocksRes.data || [];
        const pending = pendingRes.data || [];
        const pendingCount = pending.length;

        return `
            <div class="mb-6">
                <h2 class="text-3xl font-bold text-gray-800">Student Management</h2>
                <p class="text-gray-500 mt-1">Manage student approvals and view students by block</p>
            </div>

            <!-- Tabs -->
            <div class="flex gap-2 mb-6 border-b border-gray-200">
                <button id="tab-new-users" onclick="switchStudentMgmtTab('new-users')"
                    class="px-5 py-2.5 text-sm font-semibold rounded-t-lg border-b-2 border-indigo-600 text-indigo-600 bg-white flex items-center gap-2">
                    New Users
                    ${pendingCount > 0 ? `<span class="bg-red-500 text-white text-xs px-2 py-0.5 rounded-full">${pendingCount}</span>` : ''}
                </button>
                <button id="tab-existing" onclick="switchStudentMgmtTab('existing')"
                    class="px-5 py-2.5 text-sm font-semibold rounded-t-lg border-b-2 border-transparent text-gray-500 hover:text-gray-700 bg-white">
                    Existing Students
                </button>
            </div>

            <!-- New Users Panel -->
            <div id="panel-new-users">
                ${pendingCount === 0 ? `
                    <div class="bg-white rounded-2xl shadow-sm p-12 text-center text-gray-400">
                        <i class="fas fa-user-check text-4xl mb-3 text-green-400"></i>
                        <p class="text-lg font-medium text-gray-600">No pending approvals</p>
                        <p class="text-sm mt-1">All new registrations have been reviewed.</p>
                    </div>` : `
                    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                        ${pending.map(s => {
                            const baseUrl = API_CONFIG.BASE_URL.replace('/api', '');
                            const photoHtml = s.photoPath
                                ? `<img src="${baseUrl}/api/files/${s.photoPath}" class="w-20 h-20 rounded-full object-cover border-4 border-white shadow" onerror="this.src='https://ui-avatars.com/api/?name=${encodeURIComponent(s.fullName)}&background=4F46E5&color=fff&size=80'">`
                                : `<img src="https://ui-avatars.com/api/?name=${encodeURIComponent(s.fullName)}&background=4F46E5&color=fff&size=80" class="w-20 h-20 rounded-full border-4 border-white shadow">`;
                            return `
                            <div class="bg-white rounded-2xl shadow-md overflow-hidden">
                                <div class="bg-gradient-to-r from-indigo-500 to-purple-600 h-16 relative">
                                    <div class="absolute -bottom-10 left-1/2 transform -translate-x-1/2">
                                        ${photoHtml}
                                    </div>
                                </div>
                                <div class="pt-12 pb-5 px-5 text-center">
                                    <h4 class="text-lg font-bold text-gray-900">${s.fullName}</h4>
                                    <p class="text-xs text-gray-500">@${s.username}</p>
                                    <span class="inline-block mt-1 px-2 py-0.5 ${s.gender === 'MALE' ? 'bg-blue-100 text-blue-700' : 'bg-pink-100 text-pink-700'} rounded-full text-xs font-medium">${s.gender}</span>
                                    <div class="mt-3 text-sm text-gray-600 space-y-1 text-left">
                                        <p><i class="fas fa-envelope mr-2 text-gray-400"></i>${s.email}</p>
                                        <p><i class="fas fa-phone mr-2 text-gray-400"></i>${s.phone}</p>
                                        <p><i class="fas fa-graduation-cap mr-2 text-gray-400"></i>${s.university || '—'} · ${s.course || '—'}</p>
                                        <p><i class="fas fa-calendar mr-2 text-gray-400"></i>${s.registeredAt ? new Date(s.registeredAt).toLocaleDateString('en-IN') : '—'}</p>
                                    </div>
                                    <!-- ID Proof -->
                                    <div class="mt-3 text-left">
                                        <p class="text-xs font-semibold text-gray-500 mb-1">ID Proof</p>
                                        ${s.idProofPath
                                            ? (s.idProofPath.endsWith('.pdf')
                                                ? `<a href="${baseUrl}/api/files/${s.idProofPath}" target="_blank" class="text-xs text-blue-600 hover:underline"><i class="fas fa-file-pdf mr-1"></i>View PDF</a>`
                                                : `<a href="${baseUrl}/api/files/${s.idProofPath}" target="_blank" title="Click to view full image"><img src="${baseUrl}/api/files/${s.idProofPath}" class="w-full max-h-32 object-contain rounded-lg border border-gray-200 hover:opacity-80 transition cursor-pointer" onerror="this.alt='Failed to load'"></a>`)
                                            : `<span class="text-xs text-red-500 italic">Not uploaded</span>`}
                                    </div>
                                    <!-- Actions -->
                                    <div class="flex gap-2 mt-4">
                                        <button onclick="approveStudent(${s.studentId}, '${s.fullName.replace(/'/g, "\\'")}')"
                                            class="flex-1 bg-green-600 hover:bg-green-700 text-white py-2 rounded-xl text-sm font-semibold transition">
                                            <i class="fas fa-check mr-1"></i> Approve
                                        </button>
                                        <button onclick="confirmDeleteStudent(${s.studentId}, '${s.fullName.replace(/'/g, "\\'")}')"
                                            class="flex-1 bg-red-500 hover:bg-red-600 text-white py-2 rounded-xl text-sm font-semibold transition">
                                            <i class="fas fa-times mr-1"></i> Reject
                                        </button>
                                    </div>
                                </div>
                            </div>`;
                        }).join('')}
                    </div>`}
            </div>

            <!-- Existing Students Panel (hidden by default) -->
            <div id="panel-existing" class="hidden">
                ${blocks.length === 0 ? `
                    <div class="bg-white rounded-2xl shadow-sm p-12 text-center text-gray-400">
                        <i class="fas fa-building text-4xl mb-3"></i><p>No blocks found.</p>
                    </div>` : `
                    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                        ${blocks.map(b => `
                            <div onclick="loadAdminBlockStudents(${b.blockId}, '${b.blockName}', '${b.blockType}')"
                                class="bg-white rounded-2xl shadow-md p-6 cursor-pointer hover:shadow-lg hover:border-indigo-300 border-2 border-transparent transition">
                                <div class="flex items-center gap-4 mb-4">
                                    <div class="w-12 h-12 rounded-full flex items-center justify-center ${b.blockType === 'BOYS' ? 'bg-blue-100' : 'bg-pink-100'}">
                                        <i class="fas fa-building text-xl ${b.blockType === 'BOYS' ? 'text-blue-600' : 'text-pink-600'}"></i>
                                    </div>
                                    <div>
                                        <h3 class="text-lg font-bold text-gray-900">${b.blockName}</h3>
                                        <span class="text-xs px-2 py-0.5 rounded-full ${b.blockType === 'BOYS' ? 'bg-blue-100 text-blue-700' : 'bg-pink-100 text-pink-700'} font-medium">${b.blockType}</span>
                                    </div>
                                </div>
                                <div class="grid grid-cols-2 gap-4 mt-2 mb-2 pt-3 border-t border-gray-100">
                                    <div>
                                        <p class="text-[10px] text-gray-500 uppercase font-semibold">Total Students</p>
                                        <p class="text-sm font-bold text-gray-800">${b.totalStudents || 0} / ${b.totalCapacity || 0}</p>
                                    </div>
                                    <div>
                                        <p class="text-[10px] text-gray-500 uppercase font-semibold">Wardens</p>
                                        <p class="text-sm font-bold text-gray-800">${b.currentWardens || 0} / ${b.maxWardens || 0}</p>
                                    </div>
                                </div>
                                <div class="mt-3 text-indigo-600 text-sm font-medium flex items-center gap-1">
                                    View Students <i class="fas fa-arrow-right text-xs"></i>
                                </div>
                            </div>`).join('')}
                    </div>`}
            </div>`;
    } catch (e) {
        return `<div class="p-6 text-red-500">Failed to load: ${e.message}</div>`;
    }
};

window.switchStudentMgmtTab = function(tab) {
    document.getElementById('panel-new-users').classList.toggle('hidden', tab !== 'new-users');
    document.getElementById('panel-existing').classList.toggle('hidden', tab !== 'existing');
    document.getElementById('tab-new-users').className = tab === 'new-users'
        ? 'px-5 py-2.5 text-sm font-semibold rounded-t-lg border-b-2 border-indigo-600 text-indigo-600 bg-white flex items-center gap-2'
        : 'px-5 py-2.5 text-sm font-semibold rounded-t-lg border-b-2 border-transparent text-gray-500 hover:text-gray-700 bg-white flex items-center gap-2';
    document.getElementById('tab-existing').className = tab === 'existing'
        ? 'px-5 py-2.5 text-sm font-semibold rounded-t-lg border-b-2 border-indigo-600 text-indigo-600 bg-white'
        : 'px-5 py-2.5 text-sm font-semibold rounded-t-lg border-b-2 border-transparent text-gray-500 hover:text-gray-700 bg-white';
};

window.approveStudent = async function(studentId, studentName) {
    try {
        await apiCall(`${API_CONFIG.ENDPOINTS.ADMIN_STUDENT_APPROVE}/${studentId}/approve`, 'POST');
        showToast(`${studentName} approved successfully. They can now log in.`, 'success');
        // Reload the panel
        const html = await window.getAdminStudentManagement();
        document.getElementById('mainContent').innerHTML = html;
    } catch (e) {
        showToast(`Failed to approve ${studentName}: ${e.message}`, 'error');
    }
};

window.loadAdminBlockStudents = async function(blockId, blockName, blockType) {
    const mainContent = document.getElementById('mainContent');
    mainContent.innerHTML = `
        <div class="mb-6">
            <button onclick="loadPanel('student-management')" class="text-indigo-600 hover:text-indigo-800 text-sm font-medium mb-3 flex items-center gap-1">
                <i class="fas fa-arrow-left"></i> Back to Blocks
            </button>
            <h2 class="text-3xl font-bold text-gray-800">Students in ${blockName}</h2>
            <p class="text-gray-500 mt-1">View and manage residents in this specific block</p>
        </div>
        <div class="text-center py-12 text-gray-400"><i class="fas fa-spinner fa-spin text-3xl"></i></div>`;

    try {
        const res = await apiCall(`${API_CONFIG.ENDPOINTS.ADMIN_BLOCK_STUDENTS}/${blockId}/students`);
        const students = res.data || [];

        if (students.length === 0) {
            mainContent.querySelector('div:last-child').outerHTML = `
                <div class="bg-white rounded-2xl shadow-sm p-12 text-center text-gray-400">
                    <i class="fas fa-users text-4xl mb-3"></i><p>No students allocated in ${blockName} yet.</p>
                </div>`;
            return;
        }

        const unseenCount = students.filter(s => !s.adminSeen).length;

        const tableHtml = `
            ${unseenCount > 0 ? `
            <div class="mb-4 flex items-center gap-2 bg-red-50 border border-red-200 rounded-xl px-4 py-2.5 text-sm text-red-700 w-fit">
                <span class="w-2.5 h-2.5 bg-red-500 rounded-full inline-block"></span>
                <span><strong>${unseenCount}</strong> new student${unseenCount > 1 ? 's' : ''} not yet reviewed</span>
            </div>` : ''}
            <div class="bg-white rounded-2xl shadow-md overflow-hidden">
                <div class="overflow-x-auto">
                    <table class="w-full">
                        <thead class="bg-gray-50">
                            <tr>
                                <th class="px-5 py-3 text-left text-xs font-semibold text-gray-600 uppercase">#</th>
                                <th class="px-5 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Name</th>
                                <th class="px-5 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Room</th>
                                <th class="px-5 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Phone</th>
                                <th class="px-5 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Gender</th>
                                <th class="px-5 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Course</th>
                                <th class="px-5 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Actions</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-gray-100">
                            ${students.map((s, i) => `
                                <tr id="student-row-${s.studentId}" class="hover:bg-gray-50 transition ${!s.adminSeen ? 'bg-red-50' : ''}">
                                    <td class="px-5 py-3 text-sm text-gray-500">${i + 1}</td>
                                    <td class="px-5 py-3 text-sm font-semibold text-gray-900">
                                        <div class="flex items-center gap-2">
                                            ${!s.adminSeen ? `<span id="dot-${s.studentId}" class="w-2.5 h-2.5 bg-red-500 rounded-full flex-shrink-0"></span>` : `<span class="w-2.5 h-2.5 flex-shrink-0"></span>`}
                                            ${s.fullName || '—'}
                                        </div>
                                    </td>
                                    <td class="px-5 py-3 text-sm text-gray-600">
                                        <span class="px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs font-medium">${s.blockName || ''} - ${s.roomNumber || ''}</span>
                                    </td>
                                    <td class="px-5 py-3 text-sm text-gray-600">${s.phone || '—'}</td>
                                    <td class="px-5 py-3 text-sm">
                                        <span class="px-2 py-1 ${s.gender === 'MALE' ? 'bg-blue-100 text-blue-700' : 'bg-pink-100 text-pink-700'} rounded-full text-xs font-medium">${s.gender || '—'}</span>
                                    </td>
                                    <td class="px-5 py-3 text-sm text-gray-600">${s.course || '—'}</td>
                                    <td class="px-5 py-3">
                                        <div class="flex items-center gap-2">
                                            <button onclick="viewStudentFullProfile(${s.studentId})"
                                                class="bg-indigo-500 hover:bg-indigo-600 text-white px-3 py-1.5 rounded-lg text-xs font-medium transition flex items-center gap-1" title="View Profile">
                                                <i class="fas fa-eye"></i> View
                                            </button>
                                            <button onclick="adminSendPaymentReminder(${s.userId}, '${(s.fullName || '').replace(/'/g, "\\'")}')"
                                                class="bg-yellow-500 hover:bg-yellow-600 text-white px-3 py-1.5 rounded-lg text-xs font-medium transition flex items-center gap-1" title="Send Fee Reminder">
                                                <i class="fas fa-bell"></i> Remind
                                            </button>
                                            <button onclick="confirmDeleteStudent(${s.studentId}, '${(s.fullName || '').replace(/'/g, "\\'")}')"
                                                class="bg-red-500 hover:bg-red-600 text-white px-3 py-1.5 rounded-lg text-xs font-medium transition flex items-center gap-1" title="Delete Student">
                                                <i class="fas fa-trash-alt"></i> Delete
                                            </button>
                                        </div>
                                    </td>
                                </tr>`).join('')}
                        </tbody>
                    </table>
                </div>
            </div>`;

        mainContent.innerHTML = mainContent.innerHTML.replace(
            '<div class="text-center py-12 text-gray-400"><i class="fas fa-spinner fa-spin text-3xl"></i></div>',
            tableHtml
        );
    } catch (e) {
        mainContent.innerHTML += `<div class="p-6 text-red-500">Failed to load students: ${e.message}</div>`;
    }
};

// Warden: Student List — override to return Promise
window.getWardenStudentList = async function() {
    const userId = currentUser.userId;
    try {
        const res = await apiCall(`${API_CONFIG.ENDPOINTS.WARDEN_BLOCK_STUDENTS}/${userId}`);
        const students = res.data || [];

        if (students.length === 0) {
            return `
                <div class="mb-6">
                    <h2 class="text-3xl font-bold text-gray-800">Student List</h2>
                    <p class="text-gray-500 mt-1">Students allocated in your block</p>
                </div>
                <div class="bg-white rounded-2xl shadow-sm p-12 text-center text-gray-400">
                    <i class="fas fa-users text-4xl mb-3"></i>
                    <p>No students allocated in your block yet.</p>
                </div>`;
        }

        return `
            <div class="mb-6">
                <h2 class="text-3xl font-bold text-gray-800">Student List</h2>
                <p class="text-gray-500 mt-1">${students.length} student${students.length > 1 ? 's' : ''} in your block</p>
            </div>
            <div class="bg-white rounded-2xl shadow-md overflow-hidden">
                <div class="overflow-x-auto">
                    <table class="w-full">
                        <thead class="bg-gray-50">
                            <tr>
                                <th class="px-5 py-3 text-left text-xs font-semibold text-gray-600 uppercase">#</th>
                                <th class="px-5 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Name</th>
                                <th class="px-5 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Room</th>
                                <th class="px-5 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Phone</th>
                                <th class="px-5 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Gender</th>
                                <th class="px-5 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Course</th>
                                <th class="px-5 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Actions</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-gray-100">
                            ${students.map((s, i) => `
                                <tr class="hover:bg-gray-50 transition">
                                    <td class="px-5 py-3 text-sm text-gray-500">${i + 1}</td>
                                    <td class="px-5 py-3 text-sm font-semibold text-gray-900">
                                        <div class="flex items-center gap-2">
                                            ${s.photoPath
                                                ? `<img src="${API_CONFIG.BASE_URL.replace('/api','')}/api/files/${s.photoPath}"
                                                        class="w-8 h-8 rounded-full object-cover border border-gray-200"
                                                        onerror="this.style.display='none'">`
                                                : `<div class="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 text-xs font-bold">${s.fullName ? s.fullName.charAt(0) : '?'}</div>`
                                            }
                                            ${s.fullName || '—'}
                                        </div>
                                    </td>
                                    <td class="px-5 py-3 text-sm text-gray-600">
                                        <span class="px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs font-medium">${s.blockName || ''} - ${s.roomNumber || ''}</span>
                                    </td>
                                    <td class="px-5 py-3 text-sm text-gray-600">${s.phone || '—'}</td>
                                    <td class="px-5 py-3 text-sm">
                                        <span class="px-2 py-1 ${s.gender === 'MALE' ? 'bg-blue-100 text-blue-700' : 'bg-pink-100 text-pink-700'} rounded-full text-xs font-medium">${s.gender || '—'}</span>
                                    </td>
                                    <td class="px-5 py-3 text-sm text-gray-600">${s.course || '—'}</td>
                                    <td class="px-5 py-3">
                                        <button onclick="viewStudentLimitedProfile(${s.studentId})"
                                            class="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 px-3 py-1.5 rounded-lg text-xs font-medium transition border border-indigo-200">
                                            <i class="fas fa-eye mr-1"></i>View
                                        </button>
                                    </td>
                                </tr>`).join('')}
                        </tbody>
                    </table>
                </div>
            </div>`;
    } catch (e) {
        return `<div class="p-6 text-red-500">Failed to load students: ${e.message}</div>`;
    }
};

// ============================================
// ADMIN: Deactivate Warden
// ============================================

window.confirmDeactivateWarden = function(wardenId, wardenName) {
    const existing = document.getElementById('deactivateWardenModal');
    if (existing) existing.remove();

    document.body.insertAdjacentHTML('beforeend', `
        <div id="deactivateWardenModal" class="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4 fade-in">
            <div class="bg-white rounded-2xl shadow-2xl max-w-md w-full slide-in">
                <div class="p-6">
                    <div class="flex items-center justify-center w-14 h-14 bg-orange-100 rounded-full mx-auto mb-4">
                        <i class="fas fa-user-slash text-orange-600 text-2xl"></i>
                    </div>
                    <h3 class="text-xl font-bold text-gray-900 text-center mb-2">Deactivate Warden</h3>
                    <p class="text-gray-600 text-center text-sm mb-1">You are about to deactivate:</p>
                    <p class="text-center font-semibold text-gray-900 mb-4">${wardenName}</p>
                    <div class="bg-orange-50 border border-orange-200 rounded-xl p-3 mb-6 text-sm text-orange-700">
                        <i class="fas fa-info-circle mr-1"></i>
                        Login will be blocked and block assignment will be removed. All records are safely preserved.
                    </div>
                    <div class="flex gap-3">
                        <button onclick="executeDeactivateWarden(${wardenId})"
                            class="flex-1 bg-orange-600 hover:bg-orange-700 text-white py-2.5 rounded-xl font-semibold transition text-sm">
                            <i class="fas fa-user-slash mr-2"></i>Yes, Deactivate
                        </button>
                        <button onclick="document.getElementById('deactivateWardenModal').remove()"
                            class="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 py-2.5 rounded-xl font-semibold transition text-sm">
                            Cancel
                        </button>
                    </div>
                </div>
            </div>
        </div>`);
};

window.executeDeactivateWarden = async function(wardenId) {
    document.getElementById('deactivateWardenModal').remove();
    try {
        await apiCall(`${API_CONFIG.ENDPOINTS.ADMIN_WARDEN_DEACTIVATE}/${wardenId}/deactivate`, 'POST');
        showToast('Warden deactivated. Login blocked, block freed, all records preserved.', 'success');
        // Reload warden list
        await loadManageWardens();
    } catch (e) {
        showToast('Failed to deactivate warden: ' + e.message, 'error');
    }
};

// ============================================
// ADMIN: System Reports (Real Data)
// ============================================
async function loadAdminSystemReports() {
    const mainContent = document.getElementById('mainContent');
    mainContent.innerHTML = `
        <div class="mb-6">
            <h2 class="text-3xl font-bold text-gray-800">System Reports</h2>
            <p class="text-gray-500 mt-1">Overall system statistics and reports</p>
        </div>
        <div class="text-center py-16 text-gray-400">
            <i class="fas fa-spinner fa-spin text-3xl mb-3"></i>
            <p class="text-sm">Loading real-time statistics...</p>
        </div>`;

    try {
        // Fetch dashboard stats, payments, complaints, and students in parallel
        const [dashRes, paymentsRes, complaintsRes, studentsRes] = await Promise.allSettled([
            apiCall(API_CONFIG.ENDPOINTS.ADMIN_DASHBOARD_STATS),
            apiCall(API_CONFIG.ENDPOINTS.ADMIN_PAYMENTS_ALL),
            apiCall(API_CONFIG.ENDPOINTS.COMPLAINTS_ADMIN),
            apiCall(API_CONFIG.ENDPOINTS.ADMIN_STUDENTS)
        ]);

        // --- Dashboard stats (rooms, occupancy) ---
        const stats = dashRes.status === 'fulfilled' ? (dashRes.value.data || {}) : {};
        const totalRooms   = stats.totalRooms   || 0;
        const occupiedRooms = stats.occupiedRooms || 0;
        const availableRooms = totalRooms - occupiedRooms;
        const occupancyRate = totalRooms > 0 ? Math.round((occupiedRooms / totalRooms) * 100) : 0;

        // --- Payments ---
        const allPayments = paymentsRes.status === 'fulfilled' ? (paymentsRes.value.data || []) : [];
        const totalAmount   = allPayments.reduce((s, p) => s + (parseFloat(p.amount) || 0), 0);
        const approvedAmt   = allPayments.filter(p => p.status === 'APPROVED').reduce((s, p) => s + (parseFloat(p.amount) || 0), 0);
        const pendingAmt    = allPayments.filter(p => p.status === 'PENDING').reduce((s, p) => s + (parseFloat(p.amount) || 0), 0);
        const collectionRate = totalAmount > 0 ? Math.round((approvedAmt / totalAmount) * 100) : 0;
        const fmt = n => '₹' + n.toLocaleString('en-IN');

        // --- Complaints ---
        const complaints = complaintsRes.status === 'fulfilled' ? (complaintsRes.value.data || []) : [];
        const totalComplaints    = complaints.length;
        const resolvedComplaints = complaints.filter(c => c.status === 'RESOLVED').length;
        const pendingComplaints  = complaints.filter(c => c.status === 'OPEN' || c.status === 'IN_PROGRESS').length;
        const escalatedComplaints = complaints.filter(c => c.status === 'ESCALATED').length;

        // --- Students ---
        const students = studentsRes.status === 'fulfilled' ? (studentsRes.value.data || []) : [];
        const totalStudents    = students.length;
        const activeStudents   = students.filter(s => s.isActive !== false).length;
        const inactiveStudents = totalStudents - activeStudents;
        const allocatedStudents = students.filter(s => s.hasRoom).length;
        const allocationRate   = totalStudents > 0 ? Math.round((allocatedStudents / totalStudents) * 100) : 0;

        mainContent.innerHTML = `
        <div class="mb-6 flex items-center justify-between">
            <div>
                <h2 class="text-3xl font-bold text-gray-800">System Reports</h2>
                <p class="text-gray-500 mt-1">Live statistics — updated every visit</p>
            </div>
            <span class="text-xs text-gray-400 flex items-center gap-1">
                <i class="fas fa-circle text-green-400 text-[8px]"></i> Real-time data
            </span>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">

            <!-- Occupancy Report -->
            <div class="bg-white p-6 rounded-2xl shadow-md hover:shadow-lg transition border border-gray-100">
                <h3 class="text-lg font-semibold mb-4 text-gray-800 flex items-center gap-2">
                    <i class="fas fa-chart-pie text-indigo-600"></i> Occupancy Report
                </h3>
                <div class="space-y-3">
                    <div class="flex justify-between items-center">
                        <span class="text-gray-600">Total Rooms:</span>
                        <span class="font-semibold text-gray-900">${totalRooms}</span>
                    </div>
                    <div class="flex justify-between items-center">
                        <span class="text-gray-600">Occupied Rooms:</span>
                        <span class="font-semibold text-green-600">${occupiedRooms}</span>
                    </div>
                    <div class="flex justify-between items-center">
                        <span class="text-gray-600">Available Rooms:</span>
                        <span class="font-semibold text-blue-600">${availableRooms}</span>
                    </div>
                    <div class="w-full bg-gray-100 rounded-full h-2 mt-2">
                        <div class="bg-indigo-500 h-2 rounded-full transition-all" style="width:${occupancyRate}%"></div>
                    </div>
                    <div class="flex justify-between items-center pt-1 border-t">
                        <span class="text-gray-600">Occupancy Rate:</span>
                        <span class="font-bold text-indigo-600 text-lg">${occupancyRate}%</span>
                    </div>
                </div>
            </div>

            <!-- Payment Report -->
            <div class="bg-white p-6 rounded-2xl shadow-md hover:shadow-lg transition border border-gray-100">
                <h3 class="text-lg font-semibold mb-4 text-gray-800 flex items-center gap-2">
                    <i class="fas fa-rupee-sign text-green-600"></i> Payment Report
                </h3>
                <div class="space-y-3">
                    <div class="flex justify-between items-center">
                        <span class="text-gray-600">Total Collected:</span>
                        <span class="font-semibold text-gray-900">${fmt(totalAmount)}</span>
                    </div>
                    <div class="flex justify-between items-center">
                        <span class="text-gray-600">Approved:</span>
                        <span class="font-semibold text-green-600">${fmt(approvedAmt)}</span>
                    </div>
                    <div class="flex justify-between items-center">
                        <span class="text-gray-600">Pending Verification:</span>
                        <span class="font-semibold text-yellow-600">${fmt(pendingAmt)}</span>
                    </div>
                    <div class="flex justify-between items-center">
                        <span class="text-gray-600">Total Submissions:</span>
                        <span class="font-semibold text-gray-700">${allPayments.length}</span>
                    </div>
                    <div class="w-full bg-gray-100 rounded-full h-2 mt-2">
                        <div class="bg-green-500 h-2 rounded-full transition-all" style="width:${collectionRate}%"></div>
                    </div>
                    <div class="flex justify-between items-center pt-1 border-t">
                        <span class="text-gray-600">Approval Rate:</span>
                        <span class="font-bold text-green-600 text-lg">${collectionRate}%</span>
                    </div>
                </div>
            </div>

        </div>
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">

            <!-- Complaints Summary -->
            <div class="bg-white p-6 rounded-2xl shadow-md hover:shadow-lg transition border border-gray-100">
                <h3 class="text-lg font-semibold mb-4 text-gray-800 flex items-center gap-2">
                    <i class="fas fa-exclamation-circle text-yellow-600"></i> Complaints Summary
                </h3>
                <div class="space-y-3">
                    <div class="flex justify-between items-center">
                        <span class="text-gray-600">Total Complaints:</span>
                        <span class="font-semibold text-gray-900">${totalComplaints}</span>
                    </div>
                    <div class="flex justify-between items-center">
                        <span class="text-gray-600">Resolved:</span>
                        <span class="font-semibold text-green-600">${resolvedComplaints}</span>
                    </div>
                    <div class="flex justify-between items-center">
                        <span class="text-gray-600">Pending / In Progress:</span>
                        <span class="font-semibold text-yellow-600">${pendingComplaints}</span>
                    </div>
                    <div class="flex justify-between items-center pt-2 border-t">
                        <span class="text-gray-600">Escalated:</span>
                        <span class="font-semibold text-red-600">${escalatedComplaints}</span>
                    </div>
                </div>
            </div>

            <!-- Student Statistics -->
            <div class="bg-white p-6 rounded-2xl shadow-md hover:shadow-lg transition border border-gray-100">
                <h3 class="text-lg font-semibold mb-4 text-gray-800 flex items-center gap-2">
                    <i class="fas fa-users text-blue-600"></i> Student Statistics
                </h3>
                <div class="space-y-3">
                    <div class="flex justify-between items-center">
                        <span class="text-gray-600">Total Students:</span>
                        <span class="font-semibold text-gray-900">${totalStudents}</span>
                    </div>
                    <div class="flex justify-between items-center">
                        <span class="text-gray-600">Active:</span>
                        <span class="font-semibold text-green-600">${activeStudents}</span>
                    </div>
                    <div class="flex justify-between items-center">
                        <span class="text-gray-600">Inactive:</span>
                        <span class="font-semibold text-yellow-600">${inactiveStudents}</span>
                    </div>
                    <div class="flex justify-between items-center">
                        <span class="text-gray-600">Room Allocated:</span>
                        <span class="font-semibold text-indigo-600">${allocatedStudents} / ${totalStudents}</span>
                    </div>
                    <div class="w-full bg-gray-100 rounded-full h-2 mt-2">
                        <div class="bg-blue-500 h-2 rounded-full transition-all" style="width:${allocationRate}%"></div>
                    </div>
                    <div class="flex justify-between items-center pt-1 border-t">
                        <span class="text-gray-600">Allocation Rate:</span>
                        <span class="font-bold text-blue-600 text-lg">${allocationRate}%</span>
                    </div>
                </div>
            </div>

        </div>`;

    } catch (e) {
        mainContent.innerHTML += `<div class="p-6 text-red-500">Failed to load system reports: ${e.message}</div>`;
    }
}

