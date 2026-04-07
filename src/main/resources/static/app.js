// State management
let currentUser = null;
let currentRole = null;
let activePanel = 'dashboard';

// Mock data
const mockData = {
    student: {
        name: 'Rahul Kumar',
        id: 'STU001',
        room: '205',
        block: 'A Block',
        warden: 'Mr. Sharma',
        contact: '+91 9876543210',
        email: 'rahul@example.com',
        attendancePercentage: 92,
        joinDate: '2025-08-15', // Student joined date
        monthlyFee: 10000, // Monthly hostel fee
        totalPaid: 5000, // Total amount paid so far
        lastPaymentDate: '2026-02-15',
        nextDueDate: '2026-04-15' // Next payment due date
    },
    admin: {
        name: 'Admin User',
        contact: '+91 9876543212',
        email: 'admin@hostelstay.com',
        totalStudents: 250,
        totalBlocks: 5,
        availableRooms: 30,
        pendingPayments: 12,
        escalatedComplaints: 3
    },
    warden: {
        name: 'Mr. Sharma',
        block: 'A Block',
        contact: '+91 9876543211',
        email: 'sharma@hostelstay.com',
        totalStudents: 45,
        roomsOccupied: 22,
        complaintsPending: 5,
        attendanceToday: '42/45'
    }
};

// Sidebar menus
const sidebarMenus = {
    student: [
        { id: 'dashboard', icon: 'fa-home', label: 'Dashboard' },
        { id: 'attendance', icon: 'fa-calendar-check', label: 'Attendance' },
        { id: 'complaints', icon: 'fa-exclamation-circle', label: 'Complaints' },
        { id: 'room-change-request', icon: 'fa-exchange-alt', label: 'Room Change Request' },
        { id: 'payments', icon: 'fa-credit-card', label: 'Payments' },
        { id: 'payment-history', icon: 'fa-history', label: 'Payment History' },
        { id: 'profile', icon: 'fa-user', label: 'Profile' }
    ],
    admin: [
        { id: 'dashboard', icon: 'fa-home', label: 'Dashboard' },
        { id: 'manage-rooms', icon: 'fa-building', label: 'Manage Blocks & Rooms' },
        { id: 'manage-wardens', icon: 'fa-user-tie', label: 'Manage Wardens' },
        { id: 'warden-applications', icon: 'fa-user-clock', label: 'Warden Applications' },
        { id: 'student-management', icon: 'fa-user-graduate', label: 'Student Management' },
        { id: 'payments-verification', icon: 'fa-money-check', label: 'Payments Verification' },
        { id: 'complaints-management', icon: 'fa-clipboard-list', label: 'Complaints Management' },
        { id: 'notice-board', icon: 'fa-bullhorn', label: 'Notice Board' },
        { id: 'attendance-reports', icon: 'fa-chart-bar', label: 'Attendance Reports' },
        { id: 'system-reports', icon: 'fa-file-alt', label: 'System Reports' }
    ],
    warden: [
        { id: 'dashboard', icon: 'fa-home', label: 'Dashboard' },
        { id: 'student-list', icon: 'fa-users', label: 'Student List' },
        { id: 'attendance-management', icon: 'fa-clipboard-check', label: 'Attendance Management' },
        { id: 'complaints-management', icon: 'fa-tools', label: 'Complaints Management' },
        { id: 'room-allocation', icon: 'fa-door-open', label: 'Room Allocation' },
        { id: 'room-change-requests', icon: 'fa-exchange-alt', label: 'Room Change Requests' }
    ]
};

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    setupNavigation();
    setupLoginForm();
    setupProfileSidebar();
    setupLogout();
});

// Navigation between pages
function setupNavigation() {
    // Login button on landing page
    document.getElementById('loginNavBtn').addEventListener('click', () => {
        showLoginPage();
    });
    
    // Sign Up button on landing page
    document.getElementById('signUpNavBtn').addEventListener('click', () => {
        showSignUpModal();
    });
    
    // Close sign up modal
    document.getElementById('closeSignUpBtn').addEventListener('click', () => {
        closeSignUpModal();
    });
    
    // Back to home button on login page
    document.getElementById('backToHomeBtn').addEventListener('click', () => {
        showLandingPage();
    });
    
    // Sign up form submission
    document.getElementById('signUpForm').addEventListener('submit', handleSignUpSubmit);
    
    // Warden application form submission
    document.getElementById('wardenApplicationForm').addEventListener('submit', handleWardenApplicationSubmit);
}

function showSignUpModal() {
    document.getElementById('signUpModal').classList.remove('hidden');
}

function closeSignUpModal() {
    document.getElementById('signUpModal').classList.add('hidden');
    document.getElementById('signUpForm').reset();
    document.getElementById('fileNameDisplay').classList.add('hidden');
    // Clear all inline errors and highlights on close
    document.querySelectorAll('[id^="err-"]').forEach(el => {
        el.classList.add('hidden');
    });
    document.querySelectorAll('#signUpForm input, #signUpForm select, #signUpForm textarea').forEach(el => {
        el.classList.remove('border-red-400', 'border-green-400');
    });
    const preview = document.getElementById('passportPhotoPreview');
    if (preview) preview.classList.add('hidden');
    const photoBorder = document.getElementById('passportPhotoBorder');
    if (photoBorder) photoBorder.classList.remove('border-red-400');
    const idBorder = document.getElementById('idProofBorder');
    if (idBorder) idBorder.classList.remove('border-red-400');
}

// ── Inline validation helpers ─────────────────────────────────────────────────

function showFieldError(errId, message) {
    const el = document.getElementById(errId);
    if (!el) return;
    el.querySelector('span').textContent = message;
    el.classList.remove('hidden');
}

function clearFieldError(errId) {
    const el = document.getElementById(errId);
    if (el) el.classList.add('hidden');
}

function markFieldInvalid(inputId) {
    const el = document.getElementById(inputId);
    if (el) {
        el.classList.add('border-red-400');
        el.classList.remove('border-green-400');
    }
}

function markFieldValid(inputId) {
    const el = document.getElementById(inputId);
    if (el) {
        el.classList.remove('border-red-400');
        el.classList.add('border-green-400');
    }
}

// Validate a single field — returns true if valid
function validateField(id) {
    const el = document.getElementById(id);
    if (!el) return true;
    const val = el.value.trim();

    if (id === 'signupFullName') {
        if (!val) { showFieldError('err-fullName', 'Full name is required.'); markFieldInvalid(id); return false; }
        if (val.length < 2) { showFieldError('err-fullName', 'Full name must be at least 2 characters.'); markFieldInvalid(id); return false; }
        clearFieldError('err-fullName'); markFieldValid(id); return true;
    }
    if (id === 'signupEmail') {
        if (!val) { showFieldError('err-email', 'Email address is required.'); markFieldInvalid(id); return false; }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) { showFieldError('err-email', 'Invalid email format (e.g. name@domain.com).'); markFieldInvalid(id); return false; }
        clearFieldError('err-email'); markFieldValid(id); return true;
    }
    if (id === 'signupPhone') {
        if (!val) { showFieldError('err-phone', 'Phone number is required.'); markFieldInvalid(id); return false; }
        if (!/^[+]?[0-9]{10,15}$/.test(val.replace(/\s/g, ''))) {
            showFieldError('err-phone', 'Invalid phone number format. Use digits only (10–15 digits), e.g. 9876543210.');
            markFieldInvalid(id); return false;
        }
        clearFieldError('err-phone'); markFieldValid(id); return true;
    }
    if (id === 'signupGender') {
        if (!val) { showFieldError('err-gender', 'Please select a gender.'); markFieldInvalid(id); return false; }
        clearFieldError('err-gender'); markFieldValid(id); return true;
    }
    if (id === 'signupUsername') {
        if (!val) { showFieldError('err-username', 'Username is required.'); markFieldInvalid(id); return false; }
        if (val.length < 3) { showFieldError('err-username', 'Username must be at least 3 characters.'); markFieldInvalid(id); return false; }
        if (!/^[a-zA-Z0-9_]+$/.test(val)) { showFieldError('err-username', 'Username can only contain letters, numbers, and underscores.'); markFieldInvalid(id); return false; }
        clearFieldError('err-username'); markFieldValid(id); return true;
    }
    if (id === 'signupUniversity') {
        if (!val) { showFieldError('err-university', 'Please select your university.'); markFieldInvalid(id); return false; }
        clearFieldError('err-university'); markFieldValid(id); return true;
    }
    if (id === 'signupCourse') {
        if (!val) { showFieldError('err-course', 'Please select your course.'); markFieldInvalid(id); return false; }
        clearFieldError('err-course'); markFieldValid(id); return true;
    }
    if (id === 'signupAddress') {
        if (!val) { showFieldError('err-address', 'Address is required.'); markFieldInvalid(id); return false; }
        if (val.length < 10) { showFieldError('err-address', 'Please enter a complete address (at least 10 characters).'); markFieldInvalid(id); return false; }
        clearFieldError('err-address'); markFieldValid(id); return true;
    }
    if (id === 'signupPassword') {
        if (!val) { showFieldError('err-password', 'Password is required.'); markFieldInvalid(id); return false; }
        if (val.length < 8) { showFieldError('err-password', 'Password must be at least 8 characters.'); markFieldInvalid(id); return false; }
        clearFieldError('err-password'); markFieldValid(id); return true;
    }
    if (id === 'signupConfirmPassword') {
        const pwd = document.getElementById('signupPassword').value;
        if (!val) { showFieldError('err-confirmPassword', 'Please confirm your password.'); markFieldInvalid(id); return false; }
        if (val !== pwd) { showFieldError('err-confirmPassword', 'Passwords do not match.'); markFieldInvalid(id); return false; }
        clearFieldError('err-confirmPassword'); markFieldValid(id); return true;
    }
    return true;
}

// Attach blur listeners for real-time validation
function attachSignupValidation() {
    const fields = ['signupFullName','signupEmail','signupPhone','signupGender','signupUsername',
                    'signupUniversity','signupCourse','signupAddress','signupPassword','signupConfirmPassword'];
    fields.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('blur', () => validateField(id));
        // Re-validate confirm password when password changes
        if (id === 'signupPassword') {
            el.addEventListener('input', () => {
                const confirm = document.getElementById('signupConfirmPassword');
                if (confirm && confirm.value) validateField('signupConfirmPassword');
            });
        }
    });
}

// Call once DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', attachSignupValidation);
} else {
    attachSignupValidation();
}

function handleFileUpload(input) {
    const fileDisplay = document.getElementById('fileNameDisplay');
    const border = document.getElementById('idProofBorder');
    clearFieldError('err-idProof');

    if (input.files && input.files[0]) {
        const file = input.files[0];
        const fileSize = file.size / 1024 / 1024;

        if (fileSize > 5) {
            showFieldError('err-idProof', 'File too large. Maximum allowed size is 5MB.');
            if (border) border.classList.add('border-red-400');
            input.value = '';
            fileDisplay.classList.add('hidden');
            return;
        }

        const allowed = ['image/jpeg','image/png','image/jpg','application/pdf'];
        if (!allowed.includes(file.type)) {
            showFieldError('err-idProof', 'Invalid file type. Only JPG, PNG, or PDF files are accepted.');
            if (border) border.classList.add('border-red-400');
            input.value = '';
            fileDisplay.classList.add('hidden');
            return;
        }

        if (border) { border.classList.remove('border-red-400'); border.classList.add('border-green-400'); }
        fileDisplay.textContent = `✓ ${file.name} (${fileSize.toFixed(2)} MB)`;
        fileDisplay.classList.remove('hidden');
    }
}

function handlePassportPhotoUpload(input) {
    const preview = document.getElementById('passportPhotoPreview');
    const img = document.getElementById('passportPhotoImg');
    const nameEl = document.getElementById('passportPhotoName');
    const border = document.getElementById('passportPhotoBorder');
    clearFieldError('err-passportPhoto');

    if (input.files && input.files[0]) {
        const file = input.files[0];
        const fileSize = file.size / 1024 / 1024;

        if (fileSize > 2) {
            showFieldError('err-passportPhoto', 'Photo too large. Maximum allowed size is 2MB.');
            if (border) border.classList.add('border-red-400');
            input.value = '';
            preview.classList.add('hidden');
            return;
        }

        if (!file.type.startsWith('image/')) {
            showFieldError('err-passportPhoto', 'Invalid file type. Only image files (JPG, PNG) are accepted for passport photo.');
            if (border) border.classList.add('border-red-400');
            input.value = '';
            preview.classList.add('hidden');
            return;
        }

        if (border) { border.classList.remove('border-red-400'); border.classList.add('border-green-400'); }

        const reader = new FileReader();
        reader.onload = function(e) {
            img.src = e.target.result;
            nameEl.textContent = `✓ ${file.name} (${fileSize.toFixed(2)} MB)`;
            preview.classList.remove('hidden');
        };
        reader.readAsDataURL(file);
    }
}

async function handleSignUpSubmit(event) {
    event.preventDefault();

    // Run all field validations
    const fields = ['signupFullName','signupEmail','signupPhone','signupGender','signupUsername',
                    'signupUniversity','signupCourse','signupAddress','signupPassword','signupConfirmPassword'];
    let allValid = true;
    let firstInvalidEl = null;

    fields.forEach(id => {
        const valid = validateField(id);
        if (!valid) {
            allValid = false;
            if (!firstInvalidEl) firstInvalidEl = document.getElementById(id);
        }
    });

    // Validate passport photo
    const passportPhoto = document.getElementById('signupPassportPhoto').files[0];
    if (!passportPhoto) {
        showFieldError('err-passportPhoto', 'Passport photo is required. Please upload a clear photo.');
        document.getElementById('passportPhotoBorder').classList.add('border-red-400');
        allValid = false;
        if (!firstInvalidEl) firstInvalidEl = document.getElementById('signupPassportPhoto');
    }

    // Validate ID proof
    const idProof = document.getElementById('signupIdProof').files[0];
    if (!idProof) {
        showFieldError('err-idProof', 'ID proof is required. Please upload your Institute ID or Aadhaar.');
        document.getElementById('idProofBorder').classList.add('border-red-400');
        allValid = false;
        if (!firstInvalidEl) firstInvalidEl = document.getElementById('signupIdProof');
    }

    // Validate terms
    const termsAccepted = document.getElementById('signupTerms').checked;
    if (!termsAccepted) {
        allValid = false;
        if (!firstInvalidEl) firstInvalidEl = document.getElementById('signupTerms');
        // Scroll to terms
        document.getElementById('signupTerms').scrollIntoView({ behavior: 'smooth', block: 'center' });
        document.getElementById('signupTerms').focus();
        return;
    }

    if (!allValid) {
        // Scroll to first error
        if (firstInvalidEl) {
            firstInvalidEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
            firstInvalidEl.focus();
        }
        return;
    }

    const fullName = document.getElementById('signupFullName').value;
    const email = document.getElementById('signupEmail').value;
    const phone = document.getElementById('signupPhone').value.replace(/\s/g, '');
    const gender = document.getElementById('signupGender').value;
    const username = document.getElementById('signupUsername').value;
    const university = document.getElementById('signupUniversity').value;
    const course = document.getElementById('signupCourse').value;
    const address = document.getElementById('signupAddress').value;
    const password = document.getElementById('signupPassword').value;

    try {
        const formData = new FormData();
        formData.append('fullName', fullName);
        formData.append('username', username);
        formData.append('email', email);
        formData.append('phone', phone);
        formData.append('gender', gender);
        formData.append('password', password);
        formData.append('university', university);
        formData.append('course', course);
        formData.append('address', address);
        formData.append('idProof', idProof);
        formData.append('passportPhoto', passportPhoto);

        const response = await apiCall(API_CONFIG.ENDPOINTS.STUDENT_REGISTER, 'POST', formData, true);
        
        if (response.status === 200) {
            alert(`Registration Submitted!\n\nWelcome, ${fullName}!\n\nYour account is pending admin approval. You will be able to log in once the admin reviews and approves your registration.\n\nUsername: ${username}`);
            closeSignUpModal();
            showLoginPage();
        }
    } catch (error) {
        const msg = error.message || 'Registration failed.';
        // Map backend errors to inline field errors
        if (msg.toLowerCase().includes('username')) {
            showFieldError('err-username', msg);
            markFieldInvalid('signupUsername');
            document.getElementById('signupUsername').scrollIntoView({ behavior: 'smooth', block: 'center' });
        } else if (msg.toLowerCase().includes('email')) {
            showFieldError('err-email', msg);
            markFieldInvalid('signupEmail');
            document.getElementById('signupEmail').scrollIntoView({ behavior: 'smooth', block: 'center' });
        } else if (msg.toLowerCase().includes('phone')) {
            showFieldError('err-phone', msg);
            markFieldInvalid('signupPhone');
        } else if (msg.toLowerCase().includes('photo')) {
            showFieldError('err-passportPhoto', msg);
        } else if (msg.toLowerCase().includes('id proof') || msg.toLowerCase().includes('idproof')) {
            showFieldError('err-idProof', msg);
        } else {
            alert('Registration failed: ' + msg);
        }
        console.error('Registration error:', error);
    }
}

function showLandingPage() {
    document.getElementById('landingPage').classList.remove('hidden');
    document.getElementById('loginPage').classList.add('hidden');
    document.getElementById('dashboard').classList.add('hidden');
}

function showLoginPage() {
    document.getElementById('landingPage').classList.add('hidden');
    document.getElementById('loginPage').classList.remove('hidden');
    document.getElementById('dashboard').classList.add('hidden');
}

// Login and authentication
function setupLoginForm() {
    document.getElementById('loginForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const username = document.getElementById('username').value;
        const password = document.getElementById('password').value;
        
        try {
            // Call backend login API
            const response = await apiCall(API_CONFIG.ENDPOINTS.LOGIN, 'POST', {
                username: username,
                password: password
            });
            
            if (response.status === 200 && response.data) {
                // Store user data
                currentUser = {
                    userId: response.data.userId,
                    username: response.data.username,
                    role: response.data.role,
                    gender: response.data.gender // Store gender (MALE/FEMALE or null)
                };
                currentRole = response.data.role.toLowerCase();
                
                // Store in sessionStorage for persistence
                sessionStorage.setItem('currentUser', JSON.stringify(currentUser));
                sessionStorage.setItem('currentRole', currentRole);
                
                console.log('Login successful:', currentUser);
                showDashboard();
            }
        } catch (error) {
            alert('Login failed: ' + error.message);
            console.error('Login error:', error);
        }
    });
}

function showDashboard() {
    document.getElementById('landingPage').classList.add('hidden');
    document.getElementById('loginPage').classList.add('hidden');
    document.getElementById('dashboard').classList.remove('hidden');
    updateProfileImages();
    renderSidebar();
    
    // Call renderProfileSidebar (it's async now, but we don't need to await)
    if (window.renderProfileSidebar) {
        renderProfileSidebar();
    }

    loadPanel('dashboard');

    // Check notifications after login (students only)
    setTimeout(() => {
        if (typeof checkAndShowNotifications === 'function') {
            checkAndShowNotifications();
        }
    }, 1200);
}

function updateProfileImages() {
    const name = currentUser.username || currentUser.name || 'User';
    const imgUrl = `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=4F46E5&color=fff`;
    document.getElementById('topProfileImg').src = imgUrl;
    document.getElementById('profileImage').src = imgUrl;
}

// Sidebar rendering
function renderSidebar() {
    const menu = sidebarMenus[currentRole];
    const sidebarMenu = document.getElementById('sidebarMenu');
    sidebarMenu.innerHTML = menu.map(item => `
        <button onclick="loadPanel('${item.id}')" 
                data-panel="${item.id}"
                class="sidebar-item w-full text-left px-6 py-3 hover:bg-indigo-50 transition flex items-center space-x-3 text-gray-700 hover:text-indigo-600 ${item.id === 'dashboard' ? 'active' : ''}">
            <i class="fas ${item.icon} w-5"></i>
            <span>${item.label}</span>
        </button>
    `).join('');
}

// Profile sidebar
function setupProfileSidebar() {
    document.getElementById('profileBtn').addEventListener('click', openProfileSidebar);
    document.getElementById('closeProfileBtn').addEventListener('click', closeProfileSidebar);
    document.getElementById('overlay').addEventListener('click', closeProfileSidebar);
}

function openProfileSidebar() {
    document.getElementById('profileSidebar').classList.remove('translate-x-full');
    document.getElementById('profileSidebar').classList.add('slide-in');
    document.getElementById('overlay').classList.remove('hidden');
}

function closeProfileSidebar() {
    document.getElementById('profileSidebar').classList.add('translate-x-full');
    document.getElementById('overlay').classList.add('hidden');
}

function renderProfileSidebar() {
    document.getElementById('profileName').textContent = currentUser.name;
    document.getElementById('profileRole').textContent = currentRole.charAt(0).toUpperCase() + currentRole.slice(1);
    
    let details = `
        <div class="bg-gray-50 p-4 rounded-lg">
            <p class="text-sm text-gray-600 mb-2"><i class="fas fa-envelope mr-2"></i>${currentUser.email}</p>
            <p class="text-sm text-gray-600"><i class="fas fa-phone mr-2"></i>${currentUser.contact}</p>
    `;
    
    if (currentRole === 'student') {
        details += `
            <p class="text-sm text-gray-600 mt-2"><i class="fas fa-id-card mr-2"></i>${currentUser.id}</p>
            <p class="text-sm text-gray-600 mt-2"><i class="fas fa-door-open mr-2"></i>Room ${currentUser.room}</p>
            <p class="text-sm text-gray-600 mt-2"><i class="fas fa-building mr-2"></i>${currentUser.block}</p>
        `;
    } else if (currentRole === 'warden') {
        details += `<p class="text-sm text-gray-600 mt-2"><i class="fas fa-building mr-2"></i>${currentUser.block}</p>`;
    }
    
    details += `</div>`;
    document.getElementById('profileDetails').innerHTML = details;
}

// Logout
function setupLogout() {
    document.getElementById('logoutBtn').addEventListener('click', logout);
    document.getElementById('profileLogoutBtn').addEventListener('click', logout);
}

function logout() {
    currentUser = null;
    currentRole = null;
    activePanel = 'dashboard';
    document.getElementById('dashboard').classList.add('hidden');
    document.getElementById('loginPage').classList.add('hidden');
    document.getElementById('landingPage').classList.remove('hidden');
    closeProfileSidebar();
}

// Panel loading system
async function loadPanel(panelId) {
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
    
    setTimeout(async () => {
        const content = getPanelContent(panelId);
        // Handle both sync and async panel content
        if (content instanceof Promise) {
            mainContent.innerHTML = await content;
        } else {
            mainContent.innerHTML = content;
        }
        mainContent.classList.add('fade-in');
    }, 100);
}

function getPanelContent(panelId) {
    const panels = {
        student: {
            'dashboard': getStudentDashboard,
            'attendance': getStudentAttendance,
            'complaints': getStudentComplaints,
            'room-change-request': getStudentRoomChangeRequest,
            'payments': getStudentPayments,
            'payment-history': getStudentPaymentHistory,
            'profile': getStudentProfile
        },
        admin: {
            'dashboard': getAdminDashboard,
            'manage-blocks': getAdminManageBlocks,
            'manage-rooms': getAdminManageRooms,
            'manage-wardens': getAdminManageWardens,
            'warden-applications': getAdminWardenApplications,
            'student-management': () => window.getAdminStudentManagement(),
            'payments-verification': getAdminPaymentsVerification,
            'complaints-management': getAdminComplaintsManagement,
            'notice-board': getAdminNoticeBoard,
            'attendance-reports': getAdminAttendanceReports,
            'system-reports': getAdminSystemReports
        },
        warden: {
            'dashboard': getWardenDashboard,
            'student-list': () => window.getWardenStudentList(),
            'attendance-management': getWardenAttendanceManagement,
            'complaints-management': getWardenComplaintsManagement,
            'room-allocation': getWardenRoomAllocation,
            'room-change-requests': getWardenRoomChangeRequests
        }
    };
    
    return panels[currentRole][panelId]();
}

// ============================================
// ADMIN PANELS
// ============================================

function getAdminDashboard() {
    return `
        <div class="mb-6">
            <h2 class="text-3xl font-bold text-gray-800">Admin Dashboard</h2>
            <p class="text-gray-600 mt-2">System overview and statistics</p>
        </div>
        
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
            <div class="bg-white p-6 rounded-xl shadow-md hover:shadow-lg transition">
                <div class="flex items-center justify-between">
                    <div>
                        <p class="text-gray-600 text-sm">Total Students</p>
                        <p class="text-3xl font-bold text-indigo-600">${currentUser.totalStudents}</p>
                    </div>
                    <i class="fas fa-user-graduate text-4xl text-indigo-600"></i>
                </div>
            </div>
            
            <div class="bg-white p-6 rounded-xl shadow-md hover:shadow-lg transition">
                <div class="flex items-center justify-between">
                    <div>
                        <p class="text-gray-600 text-sm">Total Blocks</p>
                        <p class="text-3xl font-bold text-green-600">${currentUser.totalBlocks}</p>
                    </div>
                    <i class="fas fa-building text-4xl text-green-600"></i>
                </div>
            </div>
            
            <div class="bg-white p-6 rounded-xl shadow-md hover:shadow-lg transition">
                <div class="flex items-center justify-between">
                    <div>
                        <p class="text-gray-600 text-sm">Available Rooms</p>
                        <p class="text-3xl font-bold text-blue-600">${currentUser.availableRooms}</p>
                    </div>
                    <i class="fas fa-door-open text-4xl text-blue-600"></i>
                </div>
            </div>
            
            <div class="bg-white p-6 rounded-xl shadow-md hover:shadow-lg transition">
                <div class="flex items-center justify-between">
                    <div>
                        <p class="text-gray-600 text-sm">Pending Payments</p>
                        <p class="text-3xl font-bold text-yellow-600">${currentUser.pendingPayments}</p>
                    </div>
                    <i class="fas fa-money-bill-wave text-4xl text-yellow-600"></i>
                </div>
            </div>
            
            <div class="bg-white p-6 rounded-xl shadow-md hover:shadow-lg transition">
                <div class="flex items-center justify-between">
                    <div>
                        <p class="text-gray-600 text-sm">Escalated Complaints</p>
                        <p class="text-3xl font-bold text-red-600">${currentUser.escalatedComplaints}</p>
                    </div>
                    <i class="fas fa-exclamation-triangle text-4xl text-red-600"></i>
                </div>
            </div>
        </div>
    `;
}

function getAdminManageBlocks() {
    return `
        <div class="mb-6 flex justify-between items-center">
            <div>
                <h2 class="text-3xl font-bold text-gray-800">Manage Blocks</h2>
                <p class="text-gray-600 mt-2">Add and manage hostel blocks</p>
            </div>
            <button class="bg-indigo-600 text-white px-6 py-3 rounded-lg hover:bg-indigo-700 transition shadow-md">
                <i class="fas fa-plus mr-2"></i>Add Block
            </button>
        </div>
        
        <div class="bg-white rounded-xl shadow-md overflow-hidden">
            <div class="overflow-x-auto">
                <table class="w-full">
                    <thead class="bg-gray-50">
                        <tr>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Block Name</th>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Gender</th>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Assigned Warden</th>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Total Rooms</th>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Actions</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-gray-200">
                        <tr class="hover:bg-gray-50 transition">
                            <td class="px-6 py-4 text-sm font-semibold text-gray-900">A Block</td>
                            <td class="px-6 py-4 text-sm text-gray-700">Boys</td>
                            <td class="px-6 py-4 text-sm text-gray-700">Mr. Sharma</td>
                            <td class="px-6 py-4 text-sm text-gray-700">25</td>
                            <td class="px-6 py-4 space-x-3">
                                <button class="text-blue-600 hover:text-blue-800 transition"><i class="fas fa-edit"></i></button>
                                <button class="text-red-600 hover:text-red-800 transition"><i class="fas fa-trash"></i></button>
                            </td>
                        </tr>
                        <tr class="hover:bg-gray-50 transition">
                            <td class="px-6 py-4 text-sm font-semibold text-gray-900">B Block</td>
                            <td class="px-6 py-4 text-sm text-gray-700">Girls</td>
                            <td class="px-6 py-4 text-sm text-gray-700">Ms. Patel</td>
                            <td class="px-6 py-4 text-sm text-gray-700">20</td>
                            <td class="px-6 py-4 space-x-3">
                                <button class="text-blue-600 hover:text-blue-800 transition"><i class="fas fa-edit"></i></button>
                                <button class="text-red-600 hover:text-red-800 transition"><i class="fas fa-trash"></i></button>
                            </td>
                        </tr>
                        <tr class="hover:bg-gray-50 transition">
                            <td class="px-6 py-4 text-sm font-semibold text-gray-900">C Block</td>
                            <td class="px-6 py-4 text-sm text-gray-700">Boys</td>
                            <td class="px-6 py-4 text-sm text-gray-700">Mr. Kumar</td>
                            <td class="px-6 py-4 text-sm text-gray-700">30</td>
                            <td class="px-6 py-4 space-x-3">
                                <button class="text-blue-600 hover:text-blue-800 transition"><i class="fas fa-edit"></i></button>
                                <button class="text-red-600 hover:text-red-800 transition"><i class="fas fa-trash"></i></button>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>
    `;
}

function getAdminManageRooms() {
    return `
        <div class="mb-6 flex justify-between items-center">
            <div>
                <h2 class="text-3xl font-bold text-gray-800">Manage Rooms</h2>
                <p class="text-gray-600 mt-2">Add and manage hostel rooms</p>
            </div>
            <button class="bg-indigo-600 text-white px-6 py-3 rounded-lg hover:bg-indigo-700 transition shadow-md">
                <i class="fas fa-plus mr-2"></i>Add Room
            </button>
        </div>
        
        <div class="bg-white rounded-xl shadow-md overflow-hidden">
            <div class="overflow-x-auto">
                <table class="w-full">
                    <thead class="bg-gray-50">
                        <tr>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Room Number</th>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Block</th>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Room Type</th>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Capacity</th>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Occupied Count</th>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Status</th>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Actions</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-gray-200">
                        <tr class="hover:bg-gray-50 transition">
                            <td class="px-6 py-4 text-sm font-semibold text-gray-900">101</td>
                            <td class="px-6 py-4 text-sm text-gray-700">A Block</td>
                            <td class="px-6 py-4 text-sm text-gray-700">Single</td>
                            <td class="px-6 py-4 text-sm text-gray-700">1</td>
                            <td class="px-6 py-4 text-sm text-gray-700">1</td>
                            <td class="px-6 py-4"><span class="px-3 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-800">Full</span></td>
                            <td class="px-6 py-4 space-x-3">
                                <button class="text-blue-600 hover:text-blue-800 transition"><i class="fas fa-edit"></i></button>
                                <button class="text-red-600 hover:text-red-800 transition"><i class="fas fa-trash"></i></button>
                            </td>
                        </tr>
                        <tr class="hover:bg-gray-50 transition">
                            <td class="px-6 py-4 text-sm font-semibold text-gray-900">102</td>
                            <td class="px-6 py-4 text-sm text-gray-700">A Block</td>
                            <td class="px-6 py-4 text-sm text-gray-700">Double</td>
                            <td class="px-6 py-4 text-sm text-gray-700">2</td>
                            <td class="px-6 py-4 text-sm text-gray-700">2</td>
                            <td class="px-6 py-4"><span class="px-3 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-800">Full</span></td>
                            <td class="px-6 py-4 space-x-3">
                                <button class="text-blue-600 hover:text-blue-800 transition"><i class="fas fa-edit"></i></button>
                                <button class="text-red-600 hover:text-red-800 transition"><i class="fas fa-trash"></i></button>
                            </td>
                        </tr>
                        <tr class="hover:bg-gray-50 transition">
                            <td class="px-6 py-4 text-sm font-semibold text-gray-900">103</td>
                            <td class="px-6 py-4 text-sm text-gray-700">A Block</td>
                            <td class="px-6 py-4 text-sm text-gray-700">Triple</td>
                            <td class="px-6 py-4 text-sm text-gray-700">3</td>
                            <td class="px-6 py-4 text-sm text-gray-700">1</td>
                            <td class="px-6 py-4"><span class="px-3 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-800">Available</span></td>
                            <td class="px-6 py-4 space-x-3">
                                <button class="text-blue-600 hover:text-blue-800 transition"><i class="fas fa-edit"></i></button>
                                <button class="text-red-600 hover:text-red-800 transition"><i class="fas fa-trash"></i></button>
                            </td>
                        </tr>
                        <tr class="hover:bg-gray-50 transition">
                            <td class="px-6 py-4 text-sm font-semibold text-gray-900">201</td>
                            <td class="px-6 py-4 text-sm text-gray-700">B Block</td>
                            <td class="px-6 py-4 text-sm text-gray-700">Double</td>
                            <td class="px-6 py-4 text-sm text-gray-700">2</td>
                            <td class="px-6 py-4 text-sm text-gray-700">0</td>
                            <td class="px-6 py-4"><span class="px-3 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-800">Available</span></td>
                            <td class="px-6 py-4 space-x-3">
                                <button class="text-blue-600 hover:text-blue-800 transition"><i class="fas fa-edit"></i></button>
                                <button class="text-red-600 hover:text-red-800 transition"><i class="fas fa-trash"></i></button>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>
    `;
}

function getAdminManageWardens() {
    return ``;
}
function getAdminStudentManagement() {
    // Replaced by real implementation in app-integrated.js
    return `<div class="text-center py-12 text-gray-400"><i class="fas fa-spinner fa-spin text-3xl"></i></div>`;
}

window.filterAdminStudents = function() {};

function getAdminPaymentsVerification() {
    return `
        <div class="mb-6">
            <h2 class="text-3xl font-bold text-gray-800">Payments Verification</h2>
            <p class="text-gray-600 mt-2">Approve or reject student payments</p>
        </div>
        
        <div class="bg-white rounded-xl shadow-md overflow-hidden">
            <div class="overflow-x-auto">
                <table class="w-full">
                    <thead class="bg-gray-50">
                        <tr>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Student Name</th>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Amount</th>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Months Paid</th>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">UTR Number</th>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Payment Screenshot</th>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Status</th>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Actions</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-gray-200">
                        <tr class="hover:bg-gray-50 transition">
                            <td class="px-6 py-4 text-sm text-gray-900">Rahul Kumar</td>
                            <td class="px-6 py-4 text-sm text-gray-900">₹5,000</td>
                            <td class="px-6 py-4 text-sm text-gray-700">1 month</td>
                            <td class="px-6 py-4 text-sm text-gray-700">UTR987654321</td>
                            <td class="px-6 py-4">
                                <button class="text-indigo-600 hover:text-indigo-800 text-sm font-medium transition">
                                    <i class="fas fa-eye mr-1"></i>View
                                </button>
                            </td>
                            <td class="px-6 py-4"><span class="px-3 py-1 rounded-full text-xs font-semibold bg-yellow-100 text-yellow-800">Pending</span></td>
                            <td class="px-6 py-4 space-x-2">
                                <button class="bg-green-500 text-white px-4 py-1.5 rounded-lg hover:bg-green-600 text-xs font-medium transition">Approve</button>
                                <button class="bg-red-500 text-white px-4 py-1.5 rounded-lg hover:bg-red-600 text-xs font-medium transition">Reject</button>
                            </td>
                        </tr>
                        <tr class="hover:bg-gray-50 transition">
                            <td class="px-6 py-4 text-sm text-gray-900">Priya Sharma</td>
                            <td class="px-6 py-4 text-sm text-gray-900">₹15,000</td>
                            <td class="px-6 py-4 text-sm text-gray-700">3 months</td>
                            <td class="px-6 py-4 text-sm text-gray-700">UTR123456789</td>
                            <td class="px-6 py-4">
                                <button class="text-indigo-600 hover:text-indigo-800 text-sm font-medium transition">
                                    <i class="fas fa-eye mr-1"></i>View
                                </button>
                            </td>
                            <td class="px-6 py-4"><span class="px-3 py-1 rounded-full text-xs font-semibold bg-yellow-100 text-yellow-800">Pending</span></td>
                            <td class="px-6 py-4 space-x-2">
                                <button class="bg-green-500 text-white px-4 py-1.5 rounded-lg hover:bg-green-600 text-xs font-medium transition">Approve</button>
                                <button class="bg-red-500 text-white px-4 py-1.5 rounded-lg hover:bg-red-600 text-xs font-medium transition">Reject</button>
                            </td>
                        </tr>
                        <tr class="hover:bg-gray-50 transition">
                            <td class="px-6 py-4 text-sm text-gray-900">Amit Singh</td>
                            <td class="px-6 py-4 text-sm text-gray-900">₹10,000</td>
                            <td class="px-6 py-4 text-sm text-gray-700">2 months</td>
                            <td class="px-6 py-4 text-sm text-gray-700">UTR456789123</td>
                            <td class="px-6 py-4">
                                <button class="text-indigo-600 hover:text-indigo-800 text-sm font-medium transition">
                                    <i class="fas fa-eye mr-1"></i>View
                                </button>
                            </td>
                            <td class="px-6 py-4"><span class="px-3 py-1 rounded-full text-xs font-semibold bg-yellow-100 text-yellow-800">Pending</span></td>
                            <td class="px-6 py-4 space-x-2">
                                <button class="bg-green-500 text-white px-4 py-1.5 rounded-lg hover:bg-green-600 text-xs font-medium transition">Approve</button>
                                <button class="bg-red-500 text-white px-4 py-1.5 rounded-lg hover:bg-red-600 text-xs font-medium transition">Reject</button>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>
    `;
}

window.adminComplaintsList = [];

async function getAdminComplaintsManagement() {
    try {
        const _allComplaints = await apiCall(API_CONFIG.ENDPOINTS.COMPLAINTS_ADMIN);
        
        // Filter to only ESCALATED or EMERGENCY issues
        const complaints = _allComplaints.filter(c => c.status === 'ESCALATED' || c.isEmergency);
        window.adminComplaintsList = complaints;

        let tableHtml = `<div class="p-6 border-b flex justify-between items-center"><h3 class="text-xl font-semibold text-gray-800">Escalated Complaints</h3></div>
        <div class="overflow-x-auto"><table class="w-full"><thead class="bg-gray-50"><tr>
            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600">COMPLAINT ID</th>
            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600">STUDENT / ROOM</th>
            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600">ISSUE</th>
            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600">NOTES / ETA</th>
            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600">ACTIONS</th>
        </tr></thead><tbody class="divide-y divide-gray-200">`;

        if (complaints.length === 0) {
            tableHtml += `<tr><td colspan="5" class="px-6 py-12 text-center text-gray-500"><i class="fas fa-check-circle text-4xl text-green-400 mb-4 block"></i> No escalated complaints. All issues are being handled by wardens.</td></tr>`;
        } else {
            complaints.forEach(c => {
                let isEmergency = c.isEmergency;
                let isRecomplained = c.reopenCount >= 2;
                
                let tags = "";
                if (isEmergency) tags += `<div class="bg-red-500 text-white text-[10px] px-2 py-1 rounded-full font-bold shadow-lg animate-pulse mb-1"><i class="fas fa-siren"></i> CRITICAL EMERGENCY</div>`;
                if (isRecomplained) tags += `<div class="bg-orange-600 text-white text-[10px] px-2 py-1 rounded-full font-bold shadow-lg mb-1"><i class="fas fa-redo"></i> THRICE RECOMPLAINED</div>`;

                let notes = "";
                if (c.delayReason) notes += `<div class="text-[11px] text-blue-700 font-medium my-1"><i class="fas fa-clock"></i> Warden ETA: ${c.delayReason}</div>`;
                if (c.escalationNote) notes += `<div class="text-[11px] text-red-700 font-bold my-1 p-1 bg-red-50 border border-red-200 rounded"><i class="fas fa-exclamation-triangle"></i> Esc Note: ${c.escalationNote}</div>`;

                let formActions = `
                    <div class="space-y-2 mt-2">
                        <input type="text" id="adminActionNote_${c.complaintId}" class="w-full text-xs p-1.5 border border-gray-300 rounded shadow-sm focus:ring-1 focus:ring-indigo-500" placeholder="Executive note..." />
                        <div class="flex space-x-1">
                            <button onclick="processAdminComplaint(${c.complaintId}, 'RESOLVED', ${c.version})" class="flex-1 bg-green-600 text-white px-2 py-1.5 rounded text-[10px] hover:bg-green-700 font-bold shadow-sm"><i class="fas fa-gavel"></i> Override Fix</button>
                            <button onclick="processAdminComplaint(${c.complaintId}, 'PENDING', ${c.version})" class="flex-1 bg-blue-50 text-blue-600 px-2 py-1.5 rounded text-[10px] hover:bg-blue-100 border border-blue-200 font-bold shadow-sm" title="Return back to Warden"><i class="fas fa-undo"></i> De-Escalate</button>
                        </div>
                    </div>
                `;

                tableHtml += `
                    <tr class="hover:bg-red-50/30 transition border-l-4 ${isEmergency || isRecomplained ? 'border-red-600' : 'border-orange-400'}">
                        <td class="px-6 py-4">
                            <span class="text-sm font-bold text-gray-900 block mb-2">TKT-${c.complaintId}</span>
                            ${tags}
                        </td>
                        <td class="px-6 py-4">
                            <div class="text-sm font-bold text-indigo-700"><i class="fas fa-user-graduate mr-1"></i> Student ID: ${c.studentId}</div>
                            <div class="text-xs text-gray-600 mt-1"><i class="fas fa-building mr-1"></i> Block: ${c.blockId || 'Global'}</div>
                            <div class="text-xs text-gray-500"><i class="fas fa-door-closed mr-1"></i> Room: ${c.roomId || 'General Area'}</div>
                        </td>
                        <td class="px-6 py-4 max-w-xs">
                            <div class="text-sm font-bold text-gray-800">${c.category}</div>
                            <div class="text-xs text-gray-600 mt-1 truncate" title="${c.description}">${c.description}</div>
                            ${c.attachmentPath ? `<a href="http://localhost:8080/api/download/${encodeURIComponent(c.attachmentPath)}" class="text-[10px] text-blue-500 hover:underline mt-2 inline-block font-semibold" target="_blank"><i class="fas fa-paperclip"></i> Download Proof Archive</a>` : ''}
                        </td>
                        <td class="px-6 py-4 min-w-[200px]">${notes || '<span class="text-xs text-gray-400">No audit notes established.</span>'}</td>
                        <td class="px-6 py-4 min-w-[220px]">${formActions}</td>
                    </tr>
                `;
            });
        }
        tableHtml += `</tbody></table></div>`;

        return `
            <div class="mb-6 flex justify-between items-center">
                <div>
                    <h2 class="text-3xl font-bold text-gray-800">Complaints Management</h2>
                    <p class="text-gray-500 mt-1">Escalated complaints from wardens — review and take action.</p>
                </div>
                <div class="bg-red-50 border border-red-200 px-4 py-2 rounded-xl text-center">
                    <div class="text-2xl font-bold text-red-600">${complaints.length}</div>
                    <div class="text-xs text-red-500 font-medium">Escalated</div>
                </div>
            </div>
            
            <div class="bg-white rounded-xl shadow-md overflow-hidden">${tableHtml}</div>
        `;
    } catch (e) {
        return `<div class="p-8 text-red-500 bg-red-50 rounded-2xl border border-red-200"><h3 class="text-xl font-bold">API Sync Error</h3><p class="mt-2 text-sm">${e.message}</p></div>`;
    }
}

window.processAdminComplaint = async function(compId, actionType, currentVer) {
    const noteInput = document.getElementById('adminActionNote_' + compId).value.trim();
    
    if (!noteInput) {
        alert("EXECUTIVE REJECT: A resolution note is required to close the audit loop.");
        return;
    }
    
    // Build DTO
    let payload = { version: currentVer };
    if (actionType === 'RESOLVED') {
        payload.status = 'RESOLVED';
        payload.actionTaken = 'ADMIN OVERRIDE: ' + noteInput;
    } else if (actionType === 'PENDING') {
        payload.status = 'PENDING';
        payload.note = 'ADMIN DE-ESCALATION: ' + noteInput;
    }
    
    if (!confirm(`EXECUTING ADMIN AUTHORITY:\\n\\nTarget: TKT-${compId}\\nAction: ${actionType}\\nNote: ${noteInput}\\n\\nCommit Record to Database?`)) return;

    document.body.style.cursor = 'wait';
    try {
        await apiCall(API_CONFIG.ENDPOINTS.COMPLAINTS_UPDATE_STATUS + '/' + compId + '/status/' + currentUser.userId, 'PUT', payload);
        
        // Success Toast Notification
        const toast = document.createElement('div');
        toast.innerHTML = `<div class="fixed bottom-10 right-10 bg-green-600 text-white px-6 py-3 rounded-lg shadow-2xl z-50 font-bold"><i class="fas fa-gavel mr-2 animate-bounce"></i> Executive order executed. Ledger updated.</div>`;
        document.body.appendChild(toast);
        setTimeout(() => toast.remove(), 4000);
        
        loadPanel('complaints-management'); // Reload view
    } catch (e) {
        alert('Transaction Failed (Potentially 409 Conflict): ' + e.message);
        loadPanel('complaints-management'); // Force refresh state
    } finally {
        document.body.style.cursor = 'default';
    }
}

function getAdminNoticeBoard() {
    return `<div class="p-6 text-gray-400 text-center"><i class="fas fa-spinner fa-spin text-2xl"></i><p class="mt-2">Loading notice board...</p></div>`;
}

function getAdminAttendanceReports() {
    return `
        <div class="mb-6">
            <h2 class="text-3xl font-bold text-gray-800">Attendance Reports</h2>
            <p class="text-gray-600 mt-2">View attendance statistics by block</p>
        </div>
        
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div class="bg-white p-6 rounded-xl shadow-md hover:shadow-lg transition">
                <h3 class="text-xl font-semibold mb-4 text-gray-800 flex items-center">
                    <i class="fas fa-building text-indigo-600 mr-2"></i>
                    A Block
                </h3>
                <div class="space-y-3">
                    <div class="flex justify-between items-center">
                        <span class="text-gray-600">Total Students:</span>
                        <span class="font-semibold text-gray-900">45</span>
                    </div>
                    <div class="flex justify-between items-center">
                        <span class="text-gray-600">Present Today:</span>
                        <span class="font-semibold text-green-600">42</span>
                    </div>
                    <div class="flex justify-between items-center">
                        <span class="text-gray-600">Absent Today:</span>
                        <span class="font-semibold text-red-600">3</span>
                    </div>
                    <div class="flex justify-between items-center pt-2 border-t">
                        <span class="text-gray-600">Attendance Rate:</span>
                        <span class="font-bold text-blue-600 text-lg">93.3%</span>
                    </div>
                </div>
            </div>
            
            <div class="bg-white p-6 rounded-xl shadow-md hover:shadow-lg transition">
                <h3 class="text-xl font-semibold mb-4 text-gray-800 flex items-center">
                    <i class="fas fa-building text-indigo-600 mr-2"></i>
                    B Block
                </h3>
                <div class="space-y-3">
                    <div class="flex justify-between items-center">
                        <span class="text-gray-600">Total Students:</span>
                        <span class="font-semibold text-gray-900">38</span>
                    </div>
                    <div class="flex justify-between items-center">
                        <span class="text-gray-600">Present Today:</span>
                        <span class="font-semibold text-green-600">36</span>
                    </div>
                    <div class="flex justify-between items-center">
                        <span class="text-gray-600">Absent Today:</span>
                        <span class="font-semibold text-red-600">2</span>
                    </div>
                    <div class="flex justify-between items-center pt-2 border-t">
                        <span class="text-gray-600">Attendance Rate:</span>
                        <span class="font-bold text-blue-600 text-lg">94.7%</span>
                    </div>
                </div>
            </div>
            
            <div class="bg-white p-6 rounded-xl shadow-md hover:shadow-lg transition">
                <h3 class="text-xl font-semibold mb-4 text-gray-800 flex items-center">
                    <i class="fas fa-building text-indigo-600 mr-2"></i>
                    C Block
                </h3>
                <div class="space-y-3">
                    <div class="flex justify-between items-center">
                        <span class="text-gray-600">Total Students:</span>
                        <span class="font-semibold text-gray-900">52</span>
                    </div>
                    <div class="flex justify-between items-center">
                        <span class="text-gray-600">Present Today:</span>
                        <span class="font-semibold text-green-600">48</span>
                    </div>
                    <div class="flex justify-between items-center">
                        <span class="text-gray-600">Absent Today:</span>
                        <span class="font-semibold text-red-600">4</span>
                    </div>
                    <div class="flex justify-between items-center pt-2 border-t">
                        <span class="text-gray-600">Attendance Rate:</span>
                        <span class="font-bold text-blue-600 text-lg">92.3%</span>
                    </div>
                </div>
            </div>
        </div>
    `;
}

function getAdminSystemReports() {
    return `
        <div class="mb-6">
            <h2 class="text-3xl font-bold text-gray-800">System Reports</h2>
            <p class="text-gray-600 mt-2">Overall system statistics and reports</p>
        </div>
        
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            <div class="bg-white p-6 rounded-xl shadow-md hover:shadow-lg transition">
                <h3 class="text-xl font-semibold mb-4 text-gray-800 flex items-center">
                    <i class="fas fa-chart-pie text-indigo-600 mr-2"></i>
                    Occupancy Report
                </h3>
                <div class="space-y-3">
                    <div class="flex justify-between items-center">
                        <span class="text-gray-600">Total Rooms:</span>
                        <span class="font-semibold text-gray-900">120</span>
                    </div>
                    <div class="flex justify-between items-center">
                        <span class="text-gray-600">Occupied Rooms:</span>
                        <span class="font-semibold text-green-600">90</span>
                    </div>
                    <div class="flex justify-between items-center">
                        <span class="text-gray-600">Available Rooms:</span>
                        <span class="font-semibold text-blue-600">30</span>
                    </div>
                    <div class="flex justify-between items-center pt-2 border-t">
                        <span class="text-gray-600">Occupancy Rate:</span>
                        <span class="font-bold text-indigo-600 text-lg">75%</span>
                    </div>
                </div>
            </div>
            
            <div class="bg-white p-6 rounded-xl shadow-md hover:shadow-lg transition">
                <h3 class="text-xl font-semibold mb-4 text-gray-800 flex items-center">
                    <i class="fas fa-rupee-sign text-green-600 mr-2"></i>
                    Payment Report
                </h3>
                <div class="space-y-3">
                    <div class="flex justify-between items-center">
                        <span class="text-gray-600">Total Payments:</span>
                        <span class="font-semibold text-gray-900">₹12,50,000</span>
                    </div>
                    <div class="flex justify-between items-center">
                        <span class="text-gray-600">Pending Verification:</span>
                        <span class="font-semibold text-yellow-600">₹60,000</span>
                    </div>
                    <div class="flex justify-between items-center">
                        <span class="text-gray-600">Approved:</span>
                        <span class="font-semibold text-green-600">₹11,90,000</span>
                    </div>
                    <div class="flex justify-between items-center pt-2 border-t">
                        <span class="text-gray-600">Collection Rate:</span>
                        <span class="font-bold text-green-600 text-lg">95.2%</span>
                    </div>
                </div>
            </div>
        </div>
        
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div class="bg-white p-6 rounded-xl shadow-md hover:shadow-lg transition">
                <h3 class="text-xl font-semibold mb-4 text-gray-800 flex items-center">
                    <i class="fas fa-exclamation-circle text-yellow-600 mr-2"></i>
                    Complaints Summary
                </h3>
                <div class="space-y-3">
                    <div class="flex justify-between items-center">
                        <span class="text-gray-600">Total Complaints:</span>
                        <span class="font-semibold text-gray-900">45</span>
                    </div>
                    <div class="flex justify-between items-center">
                        <span class="text-gray-600">Resolved:</span>
                        <span class="font-semibold text-green-600">38</span>
                    </div>
                    <div class="flex justify-between items-center">
                        <span class="text-gray-600">Pending:</span>
                        <span class="font-semibold text-yellow-600">4</span>
                    </div>
                    <div class="flex justify-between items-center">
                        <span class="text-gray-600">Escalated:</span>
                        <span class="font-semibold text-red-600">3</span>
                    </div>
                </div>
            </div>
            
            <div class="bg-white p-6 rounded-xl shadow-md hover:shadow-lg transition">
                <h3 class="text-xl font-semibold mb-4 text-gray-800 flex items-center">
                    <i class="fas fa-users text-blue-600 mr-2"></i>
                    Student Statistics
                </h3>
                <div class="space-y-3">
                    <div class="flex justify-between items-center">
                        <span class="text-gray-600">Total Students:</span>
                        <span class="font-semibold text-gray-900">250</span>
                    </div>
                    <div class="flex justify-between items-center">
                        <span class="text-gray-600">Active Students:</span>
                        <span class="font-semibold text-green-600">245</span>
                    </div>
                    <div class="flex justify-between items-center">
                        <span class="text-gray-600">Inactive Students:</span>
                        <span class="font-semibold text-yellow-600">5</span>
                    </div>
                    <div class="flex justify-between items-center pt-2 border-t">
                        <span class="text-gray-600">Average Attendance:</span>
                        <span class="font-bold text-blue-600 text-lg">93.4%</span>
                    </div>
                </div>
            </div>
        </div>
    `;
}

// ============================================
// WARDEN PANELS
// ============================================

function getWardenDashboard() {
    return `
        <div class="mb-6">
            <h2 class="text-3xl font-bold text-gray-800">Warden Dashboard</h2>
            <p class="text-gray-600 mt-2">Overview of ${currentUser.block}</p>
        </div>
        
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
            <div class="bg-gradient-to-br from-indigo-500 to-indigo-600 p-6 rounded-xl shadow-md hover:shadow-lg transition text-white">
                <div class="flex items-center justify-between">
                    <div>
                        <p class="text-indigo-100 text-sm">Total Students in Block</p>
                        <p class="text-3xl font-bold">${currentUser.totalStudents}</p>
                        <p class="text-indigo-100 text-xs mt-1">Active students</p>
                    </div>
                    <div class="bg-white bg-opacity-20 p-3 rounded-lg">
                        <i class="fas fa-users text-4xl"></i>
                    </div>
                </div>
            </div>
            
            <div class="bg-gradient-to-br from-green-500 to-green-600 p-6 rounded-xl shadow-md hover:shadow-lg transition text-white">
                <div class="flex items-center justify-between">
                    <div>
                        <p class="text-green-100 text-sm">Rooms Occupied</p>
                        <p class="text-3xl font-bold">${currentUser.roomsOccupied}/25</p>
                        <p class="text-green-100 text-xs mt-1">88% occupancy</p>
                    </div>
                    <div class="bg-white bg-opacity-20 p-3 rounded-lg">
                        <i class="fas fa-door-open text-4xl"></i>
                    </div>
                </div>
            </div>
            
            <div class="bg-gradient-to-br from-yellow-500 to-yellow-600 p-6 rounded-xl shadow-md hover:shadow-lg transition text-white">
                <div class="flex items-center justify-between">
                    <div>
                        <p class="text-yellow-100 text-sm">Complaints Pending</p>
                        <p class="text-3xl font-bold">${currentUser.complaintsPending}</p>
                        <p class="text-yellow-100 text-xs mt-1">Needs attention</p>
                    </div>
                    <div class="bg-white bg-opacity-20 p-3 rounded-lg">
                        <i class="fas fa-exclamation-triangle text-4xl"></i>
                    </div>
                </div>
            </div>
            
            <div class="bg-gradient-to-br from-blue-500 to-blue-600 p-6 rounded-xl shadow-md hover:shadow-lg transition text-white">
                <div class="flex items-center justify-between">
                    <div>
                        <p class="text-blue-100 text-sm">Attendance Today</p>
                        <p class="text-3xl font-bold">${currentUser.attendanceToday}</p>
                        <p class="text-blue-100 text-xs mt-1">93.3% present</p>
                    </div>
                    <div class="bg-white bg-opacity-20 p-3 rounded-lg">
                        <i class="fas fa-calendar-check text-4xl"></i>
                    </div>
                </div>
            </div>
        </div>
        
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
            <div class="lg:col-span-2 bg-white p-6 rounded-xl shadow-md">
                <div class="flex justify-between items-center mb-4">
                    <h3 class="text-xl font-semibold text-gray-800">Recent Activities</h3>
                    <button class="text-indigo-600 hover:text-indigo-800 text-sm font-medium">View All</button>
                </div>
                <div class="space-y-4">
                    <div class="flex items-start space-x-4 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition">
                        <div class="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
                            <i class="fas fa-check text-green-600"></i>
                        </div>
                        <div class="flex-1">
                            <p class="text-sm font-semibold text-gray-800">Complaint Resolved</p>
                            <p class="text-xs text-gray-600">Room 104 - Fan making noise issue fixed</p>
                            <p class="text-xs text-gray-400 mt-1">2 hours ago</p>
                        </div>
                    </div>
                    
                    <div class="flex items-start space-x-4 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition">
                        <div class="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                            <i class="fas fa-user-plus text-blue-600"></i>
                        </div>
                        <div class="flex-1">
                            <p class="text-sm font-semibold text-gray-800">New Student Allocated</p>
                            <p class="text-xs text-gray-600">Rohan Gupta assigned to Room 103</p>
                            <p class="text-xs text-gray-400 mt-1">5 hours ago</p>
                        </div>
                    </div>
                    
                    <div class="flex items-start space-x-4 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition">
                        <div class="w-10 h-10 bg-yellow-100 rounded-full flex items-center justify-center flex-shrink-0">
                            <i class="fas fa-exclamation text-yellow-600"></i>
                        </div>
                        <div class="flex-1">
                            <p class="text-sm font-semibold text-gray-800">New Complaint Received</p>
                            <p class="text-xs text-gray-600">Room 102 - Broken chair needs replacement</p>
                            <p class="text-xs text-gray-400 mt-1">1 day ago</p>
                        </div>
                    </div>
                    
                    <div class="flex items-start space-x-4 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition">
                        <div class="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center flex-shrink-0">
                            <i class="fas fa-calendar text-purple-600"></i>
                        </div>
                        <div class="flex-1">
                            <p class="text-sm font-semibold text-gray-800">Attendance Marked</p>
                            <p class="text-xs text-gray-600">Daily attendance completed for ${currentUser.block}</p>
                            <p class="text-xs text-gray-400 mt-1">1 day ago</p>
                        </div>
                    </div>
                </div>
            </div>
            
            <div class="bg-white p-6 rounded-xl shadow-md">
                <h3 class="text-xl font-semibold text-gray-800 mb-4">Quick Actions</h3>
                <div class="space-y-3">
                    <button onclick="loadPanel('attendance-management')" class="w-full bg-indigo-50 hover:bg-indigo-100 text-indigo-700 p-3 rounded-lg transition text-left flex items-center space-x-3">
                        <i class="fas fa-clipboard-check text-xl"></i>
                        <span class="font-medium">Mark Attendance</span>
                    </button>
                    
                    <button onclick="loadPanel('complaints-management')" class="w-full bg-yellow-50 hover:bg-yellow-100 text-yellow-700 p-3 rounded-lg transition text-left flex items-center space-x-3">
                        <i class="fas fa-tools text-xl"></i>
                        <span class="font-medium">View Complaints</span>
                    </button>
                    
                    <button onclick="loadPanel('room-allocation')" class="w-full bg-green-50 hover:bg-green-100 text-green-700 p-3 rounded-lg transition text-left flex items-center space-x-3">
                        <i class="fas fa-door-open text-xl"></i>
                        <span class="font-medium">Allocate Room</span>
                    </button>
                    
                    <button onclick="loadPanel('student-list')" class="w-full bg-blue-50 hover:bg-blue-100 text-blue-700 p-3 rounded-lg transition text-left flex items-center space-x-3">
                        <i class="fas fa-users text-xl"></i>
                        <span class="font-medium">View Students</span>
                    </button>
                </div>
            </div>
        </div>
        
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div class="bg-white p-6 rounded-xl shadow-md">
                <h3 class="text-xl font-semibold text-gray-800 mb-4">Weekly Attendance Overview</h3>
                <div class="space-y-3">
                    <div>
                        <div class="flex justify-between text-sm mb-1">
                            <span class="text-gray-600">Monday</span>
                            <span class="font-semibold text-gray-800">43/45 (95.6%)</span>
                        </div>
                        <div class="w-full bg-gray-200 rounded-full h-2">
                            <div class="bg-green-500 h-2 rounded-full" style="width: 95.6%"></div>
                        </div>
                    </div>
                    
                    <div>
                        <div class="flex justify-between text-sm mb-1">
                            <span class="text-gray-600">Tuesday</span>
                            <span class="font-semibold text-gray-800">42/45 (93.3%)</span>
                        </div>
                        <div class="w-full bg-gray-200 rounded-full h-2">
                            <div class="bg-green-500 h-2 rounded-full" style="width: 93.3%"></div>
                        </div>
                    </div>
                    
                    <div>
                        <div class="flex justify-between text-sm mb-1">
                            <span class="text-gray-600">Wednesday</span>
                            <span class="font-semibold text-gray-800">44/45 (97.8%)</span>
                        </div>
                        <div class="w-full bg-gray-200 rounded-full h-2">
                            <div class="bg-green-500 h-2 rounded-full" style="width: 97.8%"></div>
                        </div>
                    </div>
                    
                    <div>
                        <div class="flex justify-between text-sm mb-1">
                            <span class="text-gray-600">Thursday</span>
                            <span class="font-semibold text-gray-800">41/45 (91.1%)</span>
                        </div>
                        <div class="w-full bg-gray-200 rounded-full h-2">
                            <div class="bg-yellow-500 h-2 rounded-full" style="width: 91.1%"></div>
                        </div>
                    </div>
                    
                    <div>
                        <div class="flex justify-between text-sm mb-1">
                            <span class="text-gray-600">Friday</span>
                            <span class="font-semibold text-gray-800">40/45 (88.9%)</span>
                        </div>
                        <div class="w-full bg-gray-200 rounded-full h-2">
                            <div class="bg-yellow-500 h-2 rounded-full" style="width: 88.9%"></div>
                        </div>
                    </div>
                </div>
            </div>
            
            <div class="bg-white p-6 rounded-xl shadow-md">
                <h3 class="text-xl font-semibold text-gray-800 mb-4">Complaint Status Breakdown</h3>
                <div class="space-y-4">
                    <div class="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                        <div class="flex items-center space-x-3">
                            <div class="w-10 h-10 bg-green-500 rounded-full flex items-center justify-center">
                                <i class="fas fa-check text-white"></i>
                            </div>
                            <div>
                                <p class="text-sm font-semibold text-gray-800">Resolved</p>
                                <p class="text-xs text-gray-600">This month</p>
                            </div>
                        </div>
                        <span class="text-2xl font-bold text-green-600">12</span>
                    </div>
                    
                    <div class="flex items-center justify-between p-3 bg-yellow-50 rounded-lg">
                        <div class="flex items-center space-x-3">
                            <div class="w-10 h-10 bg-yellow-500 rounded-full flex items-center justify-center">
                                <i class="fas fa-clock text-white"></i>
                            </div>
                            <div>
                                <p class="text-sm font-semibold text-gray-800">Pending</p>
                                <p class="text-xs text-gray-600">Needs action</p>
                            </div>
                        </div>
                        <span class="text-2xl font-bold text-yellow-600">${currentUser.complaintsPending}</span>
                    </div>
                    
                    <div class="flex items-center justify-between p-3 bg-red-50 rounded-lg">
                        <div class="flex items-center space-x-3">
                            <div class="w-10 h-10 bg-red-500 rounded-full flex items-center justify-center">
                                <i class="fas fa-arrow-up text-white"></i>
                            </div>
                            <div>
                                <p class="text-sm font-semibold text-gray-800">Escalated</p>
                                <p class="text-xs text-gray-600">To admin</p>
                            </div>
                        </div>
                        <span class="text-2xl font-bold text-red-600">2</span>
                    </div>
                </div>
            </div>
        </div>
    `;
}

function getWardenStudentList() {
    // Replaced by integrated version in app-integrated.js
    return `<div class="text-center py-12 text-gray-400"><i class="fas fa-spinner fa-spin text-3xl"></i></div>`;
}

function getWardenAttendanceManagement() {
    return `
        <div class="mb-6">
            <h2 class="text-3xl font-bold text-gray-800">Attendance Management</h2>
            <p class="text-gray-600 mt-2">Mark student attendance for ${currentUser.block}</p>
        </div>
        
        <div class="bg-white rounded-xl shadow-md overflow-hidden">
            <div class="overflow-x-auto">
                <table class="w-full">
                    <thead class="bg-gray-50">
                        <tr>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Student Name</th>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Room</th>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Attendance Status</th>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Actions</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-gray-200">
                        <tr class="hover:bg-gray-50 transition">
                            <td class="px-6 py-4 text-sm text-gray-900">Rahul Kumar</td>
                            <td class="px-6 py-4 text-sm text-gray-700">101</td>
                            <td class="px-6 py-4"><span class="px-3 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-800">Present</span></td>
                            <td class="px-6 py-4 space-x-2">
                                <button class="bg-green-500 text-white px-4 py-1.5 rounded-lg hover:bg-green-600 text-xs font-medium transition">Mark Present</button>
                                <button class="bg-red-500 text-white px-4 py-1.5 rounded-lg hover:bg-red-600 text-xs font-medium transition">Mark Absent</button>
                            </td>
                        </tr>
                        <tr class="hover:bg-gray-50 transition">
                            <td class="px-6 py-4 text-sm text-gray-900">Amit Singh</td>
                            <td class="px-6 py-4 text-sm text-gray-700">102</td>
                            <td class="px-6 py-4"><span class="px-3 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-800">Present</span></td>
                            <td class="px-6 py-4 space-x-2">
                                <button class="bg-green-500 text-white px-4 py-1.5 rounded-lg hover:bg-green-600 text-xs font-medium transition">Mark Present</button>
                                <button class="bg-red-500 text-white px-4 py-1.5 rounded-lg hover:bg-red-600 text-xs font-medium transition">Mark Absent</button>
                            </td>
                        </tr>
                        <tr class="hover:bg-gray-50 transition">
                            <td class="px-6 py-4 text-sm text-gray-900">Vikram Reddy</td>
                            <td class="px-6 py-4 text-sm text-gray-700">103</td>
                            <td class="px-6 py-4"><span class="px-3 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-800">Absent</span></td>
                            <td class="px-6 py-4 space-x-2">
                                <button class="bg-green-500 text-white px-4 py-1.5 rounded-lg hover:bg-green-600 text-xs font-medium transition">Mark Present</button>
                                <button class="bg-red-500 text-white px-4 py-1.5 rounded-lg hover:bg-red-600 text-xs font-medium transition">Mark Absent</button>
                            </td>
                        </tr>
                        <tr class="hover:bg-gray-50 transition">
                            <td class="px-6 py-4 text-sm text-gray-900">Karan Mehta</td>
                            <td class="px-6 py-4 text-sm text-gray-700">104</td>
                            <td class="px-6 py-4"><span class="px-3 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-800">Present</span></td>
                            <td class="px-6 py-4 space-x-2">
                                <button class="bg-green-500 text-white px-4 py-1.5 rounded-lg hover:bg-green-600 text-xs font-medium transition">Mark Present</button>
                                <button class="bg-red-500 text-white px-4 py-1.5 rounded-lg hover:bg-red-600 text-xs font-medium transition">Mark Absent</button>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>
    `;
}

window.wardenComplaintsList = [];

async function getWardenComplaintsManagement() {
    try {
        const complaints = await apiCall(API_CONFIG.ENDPOINTS.COMPLAINTS_WARDEN + '/' + currentUser.userId);
        window.wardenComplaintsList = complaints;
        
        // Sorting: Emergency First, then Pending, then In Progress, then Resolved.
        const sortOrder = { 'PENDING': 1, 'IN_PROGRESS': 2, 'RESOLVED': 3, 'ESCALATED': 4, 'CLOSED': 5 };
        complaints.sort((a, b) => {
            if (a.isEmergency && !b.isEmergency) return -1;
            if (!a.isEmergency && b.isEmergency) return 1;
            return sortOrder[a.status] - sortOrder[b.status];
        });

        let tableHtml = `<div class="p-6 border-b flex justify-between items-center"><h3 class="text-xl font-semibold text-gray-800">Block Tickets Oversight</h3></div>
        <div class="overflow-x-auto"><table class="w-full"><thead class="bg-gray-50"><tr>
            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600">ID / EMERGENCY</th>
            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600">STUDENT / ROOM</th>
            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600">CATEGORY & DESC</th>
            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600">CURRENT STATUS</th>
            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600">NOTES & ETA</th>
            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600">RESOLUTION ACTIONS</th>
        </tr></thead><tbody class="divide-y divide-gray-200">`;

        if (complaints.length === 0) {
            tableHtml += `<tr><td colspan="6" class="px-6 py-8 text-center text-gray-500">No complaints registered in your block. The infrastructure holds.</td></tr>`;
        } else {
            complaints.forEach(c => {
                let statusColor = "bg-gray-100 text-gray-800";
                if(c.status === 'PENDING') statusColor = "bg-yellow-100 text-yellow-800 font-bold border border-yellow-300";
                if(c.status === 'IN_PROGRESS') statusColor = "bg-blue-100 text-blue-800";
                if(c.status === 'RESOLVED') statusColor = "bg-green-100 text-green-800 border border-green-300";
                if(c.status === 'ESCALATED') statusColor = "bg-red-500 text-white font-bold opacity-75 shadow-inner";
                if(c.status === 'CLOSED') statusColor = "bg-gray-200 text-gray-500 line-through opacity-50";

                let disabledLock = (c.status === 'ESCALATED' || c.status === 'CLOSED') ? 'opacity-50 pointer-events-none' : '';
                
                let notes = "";
                if (c.delayReason) notes += `<div class="text-[11px] text-blue-700 font-medium my-1"><i class="fas fa-clock"></i> ETA: ${c.delayReason}</div>`;
                if (c.actionTaken) notes += `<div class="text-[11px] text-green-700 font-medium my-1"><i class="fas fa-hammer"></i> Fix: ${c.actionTaken}</div>`;
                if (c.escalationNote) notes += `<div class="text-[11px] text-red-700 font-semibold my-1"><i class="fas fa-exclamation-triangle"></i> Esc: ${c.escalationNote}</div>`;
                if (c.reopenCount > 0) notes += `<div class="text-[10px] text-orange-600 font-bold mt-2"><i class="fas fa-redo"></i> REOPENED BY STUDENT x${c.reopenCount}</div>`;

                let formActions = "";
                if (['PENDING', 'IN_PROGRESS', 'RESOLVED'].includes(c.status)) {
                    formActions = `
                        <div class="space-y-2 mt-2">
                            <input type="text" id="wardenActionNote_${c.complaintId}" class="w-full text-xs p-1.5 border border-gray-300 rounded shadow-sm focus:ring-1 focus:ring-indigo-500" placeholder="Required note for action..." />
                            <div class="flex space-x-1">
                                <button onclick="processWardenComplaint(${c.complaintId}, 'RESOLVED', ${c.version})" class="flex-1 bg-green-500 text-white px-2 py-1 rounded text-[10px] hover:bg-green-600 font-bold shadow-sm"><i class="fas fa-check"></i> Fix</button>
                                <button onclick="processWardenComplaint(${c.complaintId}, 'ESCALATED', ${c.version})" class="flex-1 bg-red-50 text-red-600 px-2 py-1 rounded text-[10px] hover:bg-red-100 border border-red-200 font-bold shadow-sm"><i class="fas fa-fire"></i> Escalate</button>
                                <button onclick="processWardenComplaint(${c.complaintId}, 'DELAY_ETA', ${c.version})" class="flex-1 bg-blue-50 text-blue-600 px-2 py-1 rounded text-[10px] hover:bg-blue-100 border border-blue-200 font-bold shadow-sm"><i class="fas fa-clock"></i> ETA</button>
                            </div>
                        </div>
                    `;
                }

                tableHtml += `
                    <tr class="hover:bg-gray-50 transition ${disabledLock}">
                        <td class="px-6 py-4 border-l-4 ${c.isEmergency ? 'border-red-500 bg-red-50/50' : 'border-transparent'}">
                            <span class="text-sm font-bold text-gray-900 block">TKT-${c.complaintId}</span>
                            ${c.isEmergency ? '<span class="text-[10px] bg-red-500 text-white px-2 py-0.5 rounded-full font-bold animate-pulse mt-1 inline-block"><i class="fas fa-siren"></i> EMERGENCY</span>' : ''}
                        </td>
                        <td class="px-6 py-4">
                            <div class="text-sm font-semibold text-indigo-700"><i class="fas fa-user mr-1"></i> ID: ${c.studentId}</div>
                            <div class="text-xs text-gray-500 mt-1"><i class="fas fa-door-closed mr-1"></i> Room: ${c.roomId || 'General Area'}</div>
                        </td>
                        <td class="px-6 py-4 max-w-xs">
                            <div class="text-sm font-bold text-gray-800">${c.category}</div>
                            <div class="text-xs text-gray-600 mt-1 truncate" title="${c.description}">${c.description}</div>
                            ${c.attachmentPath ? `<a href="http://localhost:8080/api/download/${encodeURIComponent(c.attachmentPath)}" class="text-[10px] text-blue-500 hover:underline mt-2 inline-block font-semibold" target="_blank"><i class="fas fa-paperclip"></i> View Proof</a>` : ''}
                        </td>
                        <td class="px-6 py-4"><span class="px-3 py-1 rounded-full text-[11px] ${statusColor}">${c.status}</span></td>
                        <td class="px-6 py-4 min-w-[150px]">${notes || '<span class="text-xs text-gray-400">-</span>'}</td>
                        <td class="px-6 py-4 min-w-[200px]">${formActions || '<span class="text-xs text-gray-400 font-italic">Ticket locked from Warden manipulation layer.</span>'}</td>
                    </tr>
                `;
            });
        }
        tableHtml += `</tbody></table></div>`;

        return `
            <div class="mb-8 flex justify-between items-center bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                <div>
                    <h2 class="text-3xl font-bold text-gray-800"><i class="fas fa-hard-hat text-indigo-600 mr-2"></i> Block Issue Command Center</h2>
                    <p class="text-gray-500 mt-2 font-medium">Resolving and tracking physical anomalies in Block ID: ${currentUser.block}</p>
                </div>
            </div>
            
            <div class="bg-white rounded-2xl shadow-xl overflow-hidden border border-gray-200">${tableHtml}</div>
        `;
    } catch (e) {
        return `<div class="p-8 text-red-500 bg-red-50 rounded-2xl border border-red-200"><h3 class="text-xl font-bold">API Sync Error</h3><p class="mt-2 text-sm">${e.message}</p></div>`;
    }
}

window.processWardenComplaint = async function(compId, actionType, currentVer) {
    const noteInput = document.getElementById('wardenActionNote_' + compId).value.trim();
    
    if (!noteInput) {
        alert("ACTION REJECTED: A validation note is strictly required before mutating ticket state. Please provide context for your action.");
        return;
    }
    
    // Build DTO
    let payload = { version: currentVer };
    if (actionType === 'RESOLVED') {
        payload.status = 'RESOLVED';
        payload.actionTaken = noteInput;
    } else if (actionType === 'ESCALATED') {
        payload.status = 'ESCALATED';
        payload.escalationNote = noteInput;
    } else if (actionType === 'DELAY_ETA') {
        payload.status = 'IN_PROGRESS';
        payload.delayReason = noteInput;
    }
    
    if (!confirm(`Executing Warden Authority:\\n\\nTarget: TKT-${compId}\\nAction: ${actionType}\\nNote: ${noteInput}\\n\\nConfirm API Transaction?`)) return;

    document.body.style.cursor = 'wait';
    try {
        await apiCall(API_CONFIG.ENDPOINTS.COMPLAINTS_UPDATE_STATUS + '/' + compId + '/status/' + currentUser.userId, 'PUT', payload);
        
        // Success Toast Notification
        const toast = document.createElement('div');
        toast.innerHTML = `<div class="fixed bottom-10 right-10 bg-indigo-600 text-white px-6 py-3 rounded-lg shadow-2xl z-50 font-bold"><i class="fas fa-satellite-dish mr-2 animate-pulse"></i> State Updated & Sync'd to Audit Ledger.</div>`;
        document.body.appendChild(toast);
        setTimeout(() => toast.remove(), 4000);
        
        loadPanel('complaints-management'); // Reload view
    } catch (e) {
        alert('Transaction Failed (Potentially 409 Conflict): ' + e.message);
        loadPanel('complaints-management'); // Force refresh state
    } finally {
        document.body.style.cursor = 'default';
    }
}

/* OLD VERSION - COMMENTED OUT - Using integrated version from app-integrated.js
function getWardenRoomAllocation() {
    return `
        <div class="mb-6">
            <h2 class="text-3xl font-bold text-gray-800">Room Allocation</h2>
            <p class="text-gray-600 mt-2">Manage room assignments in ${currentUser.block}</p>
        </div>
        
        <div class="bg-white rounded-xl shadow-md overflow-hidden">
            <div class="overflow-x-auto">
                <table class="w-full">
                    <thead class="bg-gray-50">
                        <tr>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Room Number</th>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Capacity</th>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Current Occupancy</th>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Status</th>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Actions</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-gray-200">
                        ${generateRoomAllocationRows()}
                    </tbody>
                </table>
            </div>
        </div>
        
        <!-- Room Details Modal -->
        <div id="roomDetailsModal" class="hidden fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center">
            <div class="bg-white rounded-xl shadow-2xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
                <div class="p-6 border-b flex justify-between items-center">
                    <h3 class="text-2xl font-bold text-gray-800">Room Details</h3>
                    <button onclick="closeRoomDetails()" class="text-gray-600 hover:text-gray-800">
                        <i class="fas fa-times text-xl"></i>
                    </button>
                </div>
                <div id="roomDetailsContent" class="p-6">
                    <!-- Content will be loaded dynamically -->
                </div>
            </div>
        </div>
        
        <!-- Allocate Student Modal -->
        <div id="allocateStudentModal" class="hidden fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center">
            <div class="bg-white rounded-xl shadow-2xl max-w-3xl w-full mx-4 max-h-[90vh] overflow-y-auto">
                <div class="p-6 border-b flex justify-between items-center">
                    <div>
                        <h3 class="text-2xl font-bold text-gray-800">Allocate Student to Room</h3>
                        <p class="text-sm text-gray-600 mt-1">Select a student who hasn't been allocated a room yet</p>
                    </div>
                    <button onclick="closeAllocateModal()" class="text-gray-600 hover:text-gray-800">
                        <i class="fas fa-times text-xl"></i>
                    </button>
                </div>
                <div id="allocateStudentContent" class="p-6">
                    <!-- Content will be loaded dynamically -->
                </div>
            </div>
        </div>
    `;
}
*/

function generateRoomAllocationRows() {
    const rooms = [
        { number: '101', capacity: 1, occupied: 1, students: ['Rahul Kumar'] },
        { number: '102', capacity: 2, occupied: 2, students: ['Amit Singh', 'Karan Mehta'] },
        { number: '103', capacity: 3, occupied: 1, students: ['Vikram Reddy'] },
        { number: '104', capacity: 2, occupied: 1, students: ['Rohan Gupta'] },
        { number: '105', capacity: 3, occupied: 0, students: [] },
        { number: '106', capacity: 2, occupied: 2, students: ['Arjun Patel', 'Sanjay Kumar'] },
        { number: '107', capacity: 1, occupied: 0, students: [] },
        { number: '108', capacity: 3, occupied: 3, students: ['Ravi Sharma', 'Nikhil Reddy', 'Aditya Singh'] }
    ];
    
    return rooms.map(room => {
        const isFull = room.occupied >= room.capacity;
        const hasSpace = room.occupied < room.capacity;
        const statusClass = isFull ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800';
        const statusText = isFull ? 'Full' : 'Available';
        const allocateButtonClass = hasSpace 
            ? 'bg-green-500 text-white hover:bg-green-600 cursor-pointer' 
            : 'bg-gray-300 text-gray-500 cursor-not-allowed opacity-60';
        
        return `
            <tr class="hover:bg-gray-50 transition">
                <td class="px-6 py-4 text-sm font-semibold text-gray-900">Room ${room.number}</td>
                <td class="px-6 py-4 text-sm text-gray-700">${room.capacity}</td>
                <td class="px-6 py-4 text-sm text-gray-700">
                    <span class="font-semibold">${room.occupied}/${room.capacity}</span>
                </td>
                <td class="px-6 py-4">
                    <span class="px-3 py-1 rounded-full text-xs font-semibold ${statusClass}">${statusText}</span>
                </td>
                <td class="px-6 py-4 space-x-2">
                    <button onclick='showRoomDetails(${JSON.stringify(room)})' class="bg-indigo-500 text-white px-4 py-1.5 rounded-lg hover:bg-indigo-600 text-xs font-medium transition">
                        <i class="fas fa-eye mr-1"></i>View Details
                    </button>
                    <button ${!hasSpace ? 'disabled' : ''} onclick="${hasSpace ? `showAllocateModal('${room.number}', ${room.capacity - room.occupied})` : 'return false;'}" class="${allocateButtonClass} px-4 py-1.5 rounded-lg text-xs font-medium transition">
                        <i class="fas fa-user-plus mr-1"></i>Allocate
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

// Unallocated students data
const unallocatedStudents = [
    { id: 'STU009', name: 'Deepak Verma', contact: '+91 9876543220', email: 'deepak@example.com', registeredDate: '2026-03-01' },
    { id: 'STU010', name: 'Suresh Nair', contact: '+91 9876543221', email: 'suresh@example.com', registeredDate: '2026-03-02' },
    { id: 'STU011', name: 'Manoj Kumar', contact: '+91 9876543222', email: 'manoj@example.com', registeredDate: '2026-03-03' },
    { id: 'STU012', name: 'Prakash Reddy', contact: '+91 9876543223', email: 'prakash@example.com', registeredDate: '2026-03-04' },
    { id: 'STU013', name: 'Rajesh Singh', contact: '+91 9876543224', email: 'rajesh@example.com', registeredDate: '2026-03-05' },
    { id: 'STU014', name: 'Ankit Sharma', contact: '+91 9876543225', email: 'ankit@example.com', registeredDate: '2026-03-06' },
    { id: 'STU015', name: 'Vishal Gupta', contact: '+91 9876543226', email: 'vishal@example.com', registeredDate: '2026-03-07' }
];

// Room change requests data
const roomChangeRequests = [
    { 
        id: 'RCR001', 
        studentId: 'STU001',
        studentName: 'Rahul Kumar', 
        currentRoom: '101', 
        requestedRoom: '103', 
        reason: 'Want to share room with friends', 
        status: 'Pending',
        requestDate: '2026-03-05',
        contact: '+91 9876543210'
    },
    { 
        id: 'RCR002', 
        studentId: 'STU002',
        studentName: 'Amit Singh', 
        currentRoom: '102', 
        requestedRoom: '105', 
        reason: 'Current room has maintenance issues', 
        status: 'Pending',
        requestDate: '2026-03-06',
        contact: '+91 9876543212'
    },
    { 
        id: 'RCR003', 
        studentId: 'STU003',
        studentName: 'Vikram Reddy', 
        currentRoom: '103', 
        requestedRoom: '107', 
        reason: 'Prefer single occupancy room', 
        status: 'Pending',
        requestDate: '2026-03-07',
        contact: '+91 9876543214'
    }
];

// Show allocate student modal
function showAllocateModal(roomNumber, availableSpots) {
    const modal = document.getElementById('allocateStudentModal');
    const content = document.getElementById('allocateStudentContent');
    
    if (unallocatedStudents.length === 0) {
        content.innerHTML = `
            <div class="text-center py-12">
                <i class="fas fa-user-check text-6xl text-gray-300 mb-4"></i>
                <h4 class="text-xl font-semibold text-gray-800 mb-2">No Unallocated Students</h4>
                <p class="text-gray-600">All registered students have been allocated rooms.</p>
            </div>
        `;
    } else {
        const studentsHtml = unallocatedStudents.map(student => `
            <div class="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition border border-gray-200">
                <div class="flex items-center space-x-4 flex-1">
                    <div class="w-12 h-12 bg-indigo-100 rounded-full flex items-center justify-center flex-shrink-0">
                        <i class="fas fa-user text-indigo-600 text-xl"></i>
                    </div>
                    <div class="flex-1">
                        <p class="font-semibold text-gray-800">${student.name}</p>
                        <p class="text-xs text-gray-600"><i class="fas fa-id-card mr-1"></i>${student.id}</p>
                        <p class="text-xs text-gray-600 mt-1"><i class="fas fa-phone mr-1"></i>${student.contact}</p>
                    </div>
                    <div class="text-right">
                        <p class="text-xs text-gray-600"><i class="fas fa-envelope mr-1"></i>${student.email}</p>
                        <p class="text-xs text-gray-500 mt-1">Registered: ${student.registeredDate}</p>
                    </div>
                </div>
                <button onclick="confirmAllocation('${roomNumber}', '${student.id}', '${student.name}')" class="ml-4 bg-green-500 text-white px-4 py-2 rounded-lg hover:bg-green-600 transition font-medium">
                    <i class="fas fa-check mr-1"></i>Allocate
                </button>
            </div>
        `).join('');
        
        content.innerHTML = `
            <div class="mb-4 bg-indigo-50 border border-indigo-200 rounded-lg p-4">
                <div class="flex items-center space-x-3">
                    <i class="fas fa-info-circle text-indigo-600 text-xl"></i>
                    <div>
                        <p class="font-semibold text-indigo-900">Allocating to Room ${roomNumber}</p>
                        <p class="text-sm text-indigo-700">${availableSpots} spot(s) available in this room</p>
                    </div>
                </div>
            </div>
            
            <div class="mb-4">
                <input type="text" id="studentSearchInput" placeholder="Search by name, ID, or contact..." class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" onkeyup="filterStudents()">
            </div>
            
            <div class="mb-4">
                <p class="text-sm text-gray-600 mb-3">
                    <i class="fas fa-users mr-2"></i>
                    <span class="font-semibold">${unallocatedStudents.length}</span> students waiting for room allocation
                </p>
            </div>
            
            <div id="studentsList" class="space-y-3 max-h-96 overflow-y-auto">
                ${studentsHtml}
            </div>
        `;
    }
    
    modal.classList.remove('hidden');
}

// Filter students based on search
function filterStudents() {
    const searchTerm = document.getElementById('studentSearchInput').value.toLowerCase();
    const studentsList = document.getElementById('studentsList');
    
    const filteredStudents = unallocatedStudents.filter(student => 
        student.name.toLowerCase().includes(searchTerm) ||
        student.id.toLowerCase().includes(searchTerm) ||
        student.contact.includes(searchTerm) ||
        student.email.toLowerCase().includes(searchTerm)
    );
    
    if (filteredStudents.length === 0) {
        studentsList.innerHTML = `
            <div class="text-center py-8 text-gray-500">
                <i class="fas fa-search text-4xl mb-3"></i>
                <p>No students found matching your search</p>
            </div>
        `;
    } else {
        const studentsHtml = filteredStudents.map(student => `
            <div class="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition border border-gray-200">
                <div class="flex items-center space-x-4 flex-1">
                    <div class="w-12 h-12 bg-indigo-100 rounded-full flex items-center justify-center flex-shrink-0">
                        <i class="fas fa-user text-indigo-600 text-xl"></i>
                    </div>
                    <div class="flex-1">
                        <p class="font-semibold text-gray-800">${student.name}</p>
                        <p class="text-xs text-gray-600"><i class="fas fa-id-card mr-1"></i>${student.id}</p>
                        <p class="text-xs text-gray-600 mt-1"><i class="fas fa-phone mr-1"></i>${student.contact}</p>
                    </div>
                    <div class="text-right">
                        <p class="text-xs text-gray-600"><i class="fas fa-envelope mr-1"></i>${student.email}</p>
                        <p class="text-xs text-gray-500 mt-1">Registered: ${student.registeredDate}</p>
                    </div>
                </div>
                <button onclick="confirmAllocation('${document.getElementById('allocateStudentContent').dataset.roomNumber}', '${student.id}', '${student.name}')" class="ml-4 bg-green-500 text-white px-4 py-2 rounded-lg hover:bg-green-600 transition font-medium">
                    <i class="fas fa-check mr-1"></i>Allocate
                </button>
            </div>
        `).join('');
        studentsList.innerHTML = studentsHtml;
    }
}

// Confirm allocation
function confirmAllocation(roomNumber, studentId, studentName) {
    if (confirm(`Confirm allocation?\n\nStudent: ${studentName}\nStudent ID: ${studentId}\nRoom: ${roomNumber}\n\nThis will assign the student to this room.`)) {
        // Remove student from unallocated list
        const index = unallocatedStudents.findIndex(s => s.id === studentId);
        if (index > -1) {
            unallocatedStudents.splice(index, 1);
        }
        
        closeAllocateModal();
        
        // Show success message
        alert(`✓ Success!\n\n${studentName} has been allocated to Room ${roomNumber}.\n\nThe student will receive a notification about their room assignment.`);
        
        // Reload the panel to show updated data
        loadPanel('room-allocation');
    }
}

// Close allocate modal
function closeAllocateModal() {
    document.getElementById('allocateStudentModal').classList.add('hidden');
}

// ============================================
// STUDENT PANELS
// ============================================

function getStudentDashboard() {
    // This is replaced by loadStudentDashboard() in app-integrated.js
    // Return a loading placeholder — the real content loads async
    return `<div class="p-6 text-center text-gray-400">
        <i class="fas fa-spinner fa-spin text-3xl mb-3"></i>
        <p>Loading dashboard...</p>
    </div>`;
}
function getStudentAttendance() {
    return `
        <div class="mb-6">
            <h2 class="text-3xl font-bold text-gray-800">Attendance</h2>
            <p class="text-gray-600 mt-2">WiFi and Location-based attendance system</p>
        </div>
        
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
            <div id="wifiStatusCard" class="bg-white p-6 rounded-xl shadow-md hover:shadow-lg transition">
                <div class="flex items-center space-x-4">
                    <div id="wifiIcon" class="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center">
                        <i class="fas fa-wifi text-gray-400 text-xl"></i>
                    </div>
                    <div>
                        <p class="text-gray-600 text-sm">WiFi Status</p>
                        <p id="wifiStatus" class="text-lg font-semibold text-gray-500">Not Checked</p>
                    </div>
                </div>
            </div>
            
            <div id="locationStatusCard" class="bg-white p-6 rounded-xl shadow-md hover:shadow-lg transition">
                <div class="flex items-center space-x-4">
                    <div id="locationIcon" class="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center">
                        <i class="fas fa-map-marker-alt text-gray-400 text-xl"></i>
                    </div>
                    <div class="flex-1">
                        <p class="text-gray-600 text-sm">Location Status</p>
                        <p id="locationStatus" class="text-lg font-semibold text-gray-500">Not Checked</p>
                        <div id="locationDetails" class="hidden mt-2 space-y-1">
                            <p class="text-xs text-gray-600">
                                <i class="fas fa-crosshairs mr-1"></i>
                                <span id="locationCoords">-</span>
                            </p>
                            <p class="text-xs text-gray-600">
                                <i class="fas fa-ruler mr-1"></i>
                                Distance: <span id="locationDistance" class="font-semibold">-</span>
                            </p>
                        </div>
                    </div>
                </div>
            </div>
            
            <div class="bg-white p-6 rounded-xl shadow-md hover:shadow-lg transition">
                <div class="flex items-center space-x-4">
                    <div class="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                        <i class="fas fa-calendar-check text-blue-600 text-xl"></i>
                    </div>
                    <div>
                        <p class="text-gray-600 text-sm">Today's Status</p>
                        <p class="text-lg font-semibold text-blue-600">Not Marked</p>
                    </div>
                </div>
            </div>
        </div>
        
        <!-- Attendance Verification Card -->
        <div id="attendanceVerificationCard" class="bg-white p-6 rounded-xl shadow-md mb-6">
            <h3 class="text-xl font-semibold mb-4 text-gray-800">Mark Today's Attendance</h3>
            
            <div id="verificationStatus" class="mb-4">
                <div class="bg-blue-50 border border-blue-200 p-4 rounded-lg">
                    <p class="text-sm text-blue-800">
                        <i class="fas fa-info-circle mr-2"></i>
                        Click the button below to verify your location and mark attendance.
                    </p>
                </div>
            </div>
            
            <!-- GPS Coordinates Display -->
            <div id="gpsCoordinates" class="hidden mb-4">
                <div class="bg-indigo-50 border border-indigo-200 rounded-lg p-4">
                    <h4 class="font-semibold text-indigo-900 mb-3 flex items-center">
                        <i class="fas fa-map-marker-alt mr-2"></i>GPS Location Details
                    </h4>
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <p class="text-xs text-indigo-700 mb-1">Your Location:</p>
                            <div class="bg-white p-3 rounded-lg space-y-1">
                                <div class="flex justify-between text-sm">
                                    <span class="text-gray-600">Latitude:</span>
                                    <span id="userLatitude" class="font-mono font-semibold text-gray-900">-</span>
                                </div>
                                <div class="flex justify-between text-sm">
                                    <span class="text-gray-600">Longitude:</span>
                                    <span id="userLongitude" class="font-mono font-semibold text-gray-900">-</span>
                                </div>
                                <div class="flex justify-between text-sm">
                                    <span class="text-gray-600">Accuracy:</span>
                                    <span id="gpsAccuracy" class="font-semibold text-gray-900">-</span>
                                </div>
                            </div>
                        </div>
                        <div>
                            <p class="text-xs text-indigo-700 mb-1">Hostel Location:</p>
                            <div class="bg-white p-3 rounded-lg space-y-1">
                                <div class="flex justify-between text-sm">
                                    <span class="text-gray-600">Latitude:</span>
                                    <span class="font-mono font-semibold text-gray-900">17.4485</span>
                                </div>
                                <div class="flex justify-between text-sm">
                                    <span class="text-gray-600">Longitude:</span>
                                    <span class="font-mono font-semibold text-gray-900">78.3908</span>
                                </div>
                                <div class="flex justify-between text-sm">
                                    <span class="text-gray-600">Allowed Radius:</span>
                                    <span class="font-semibold text-gray-900">100 meters</span>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div class="mt-3 text-center">
                        <a id="viewOnMapLink" href="#" target="_blank" class="inline-flex items-center text-sm text-indigo-600 hover:text-indigo-800 font-medium">
                            <i class="fas fa-external-link-alt mr-2"></i>View Your Location on Google Maps
                        </a>
                    </div>
                </div>
            </div>
            
            <div id="attendanceDetails" class="space-y-3 mb-4 hidden">
                <div class="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <span class="text-gray-600">WiFi Connection:</span>
                    <span id="wifiCheck" class="font-semibold"></span>
                </div>
                <div class="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <span class="text-gray-600">Location Verification:</span>
                    <span id="locationCheck" class="font-semibold"></span>
                </div>
                <div class="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <span class="text-gray-600">Distance from Hostel:</span>
                    <span id="distanceCheck" class="font-semibold"></span>
                </div>
            </div>
            
            <button id="markAttendanceBtn" onclick="startAttendanceVerification()" class="w-full bg-indigo-600 text-white py-3 rounded-lg hover:bg-indigo-700 transition font-semibold">
                <i class="fas fa-check-circle mr-2"></i>Mark Attendance
            </button>
        </div>
        
        <div class="bg-white rounded-xl shadow-md overflow-hidden">
            <div class="p-6 border-b">
                <h3 class="text-xl font-semibold text-gray-800">Attendance History</h3>
            </div>
            <div class="overflow-x-auto">
                <table class="w-full">
                    <thead class="bg-gray-50">
                        <tr>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Date</th>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Time</th>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Status</th>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Method</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-gray-200">
                        ${generateAttendanceRows()}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}

function generateAttendanceRows() {
    const rows = [];
    for (let i = 0; i < 7; i++) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        const status = Math.random() > 0.1 ? 'Present' : 'Absent';
        const statusClass = status === 'Present' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800';
        const method = status === 'Present' ? (Math.random() > 0.5 ? 'WiFi + GPS' : 'WiFi Only') : '-';
        rows.push(`
            <tr class="hover:bg-gray-50 transition">
                <td class="px-6 py-4 text-sm text-gray-900">${date.toLocaleDateString()}</td>
                <td class="px-6 py-4 text-sm text-gray-600">09:30 AM</td>
                <td class="px-6 py-4"><span class="px-3 py-1 rounded-full text-xs font-semibold ${statusClass}">${status}</span></td>
                <td class="px-6 py-4 text-sm text-gray-600">${method}</td>
            </tr>
        `);
    }
    return rows.join('');
}

// Hostel location coordinates (example: Hyderabad coordinates)
const HOSTEL_LOCATION = {
    latitude: 17.4485,
    longitude: 78.3908,
    radius: 100 // 100 meters radius
};

// Hostel WiFi SSID (this would be checked against actual WiFi connection)
const HOSTEL_WIFI_SSID = "HostelStay_WiFi";

// Global variables for attendance verification
let isWifiConnected = false;
let isLocationVerified = false;
let userLocation = null;

// Start attendance verification when button is clicked
async function startAttendanceVerification() {
    const markAttendanceBtn = document.getElementById('markAttendanceBtn');
    const verificationStatus = document.getElementById('verificationStatus');
    
    // Update button to loading state
    markAttendanceBtn.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i>Verifying...';
    markAttendanceBtn.disabled = true;
    markAttendanceBtn.classList.remove('bg-indigo-600', 'hover:bg-indigo-700');
    markAttendanceBtn.classList.add('bg-gray-400', 'cursor-not-allowed');
    
    // Update status
    verificationStatus.innerHTML = `
        <div class="bg-blue-50 border border-blue-200 p-4 rounded-lg">
            <p class="text-sm text-blue-800">
                <i class="fas fa-spinner fa-spin mr-2"></i>
                Step 1: Checking WiFi connection...
            </p>
        </div>
    `;
    
    // Step 1: Check WiFi connection
    checkWifiConnection();
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Step 2: Request location permission
    verificationStatus.innerHTML = `
        <div class="bg-blue-50 border border-blue-200 p-4 rounded-lg">
            <p class="text-sm text-blue-800">
                <i class="fas fa-spinner fa-spin mr-2"></i>
                Step 2: Requesting location permission...
            </p>
            <p class="text-xs text-blue-600 mt-1">Please allow location access when prompted</p>
        </div>
    `;
    
    await checkLocationPermission();
    
    // Step 3: Update UI based on verification results
    verificationStatus.innerHTML = `
        <div class="bg-blue-50 border border-blue-200 p-4 rounded-lg">
            <p class="text-sm text-blue-800">
                <i class="fas fa-spinner fa-spin mr-2"></i>
                Step 3: Calculating distance from hostel...
            </p>
        </div>
    `;
    
    await new Promise(resolve => setTimeout(resolve, 500));
    
    updateAttendanceUI();
}

// Verify attendance eligibility (old function - now called from button click)
async function verifyAttendanceEligibility() {
    // Step 1: Check WiFi connection (simulated)
    checkWifiConnection();
    
    // Step 2: Request location permission and verify
    await checkLocationPermission();
    
    // Step 3: Update UI based on verification results
    updateAttendanceUI();
}

// Check WiFi connection (simulated - in real app, this would use Network Information API)
function checkWifiConnection() {
    // Simulate WiFi check - in production, you'd check actual WiFi SSID
    // For demo purposes, we'll randomly determine if connected
    const isConnected = Math.random() > 0.3; // 70% chance of being connected
    
    isWifiConnected = isConnected;
    
    const wifiStatusCard = document.getElementById('wifiStatusCard');
    const wifiIcon = document.getElementById('wifiIcon');
    const wifiStatus = document.getElementById('wifiStatus');
    
    if (isConnected) {
        wifiStatusCard.classList.remove('bg-white');
        wifiStatusCard.classList.add('bg-green-50', 'border', 'border-green-200');
        wifiIcon.classList.remove('bg-gray-100');
        wifiIcon.classList.add('bg-green-100');
        wifiIcon.querySelector('i').classList.remove('text-gray-400');
        wifiIcon.querySelector('i').classList.add('text-green-600');
        wifiStatus.classList.remove('text-gray-500');
        wifiStatus.classList.add('text-green-600');
        wifiStatus.textContent = 'Connected to Hostel WiFi';
    } else {
        wifiStatusCard.classList.remove('bg-white');
        wifiStatusCard.classList.add('bg-red-50', 'border', 'border-red-200');
        wifiIcon.classList.remove('bg-gray-100');
        wifiIcon.classList.add('bg-red-100');
        wifiIcon.querySelector('i').classList.remove('text-gray-400');
        wifiIcon.querySelector('i').classList.add('text-red-600');
        wifiStatus.classList.remove('text-gray-500');
        wifiStatus.classList.add('text-red-600');
        wifiStatus.textContent = 'Not Connected';
    }
}

// Check location permission and verify if within hostel premises
async function checkLocationPermission() {
    const locationStatusCard = document.getElementById('locationStatusCard');
    const locationIcon = document.getElementById('locationIcon');
    const locationStatus = document.getElementById('locationStatus');
    
    if (!navigator.geolocation) {
        locationStatus.textContent = 'Location Not Supported';
        locationStatus.classList.add('text-red-600');
        return;
    }
    
    try {
        // Request location permission
        const position = await new Promise((resolve, reject) => {
            navigator.geolocation.getCurrentPosition(resolve, reject, {
                enableHighAccuracy: true,
                timeout: 10000,
                maximumAge: 0
            });
        });
        
        userLocation = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy
        };
        
        // Display GPS coordinates
        displayGPSCoordinates(userLocation);
        
        // Calculate distance from hostel
        const distance = calculateDistance(
            userLocation.latitude,
            userLocation.longitude,
            HOSTEL_LOCATION.latitude,
            HOSTEL_LOCATION.longitude
        );
        
        // Check if within hostel radius
        isLocationVerified = distance <= HOSTEL_LOCATION.radius;
        
        // Update location details in the card
        const locationDetails = document.getElementById('locationDetails');
        const locationCoords = document.getElementById('locationCoords');
        const locationDistance = document.getElementById('locationDistance');
        
        if (locationDetails && locationCoords && locationDistance) {
            locationDetails.classList.remove('hidden');
            locationCoords.textContent = `${userLocation.latitude.toFixed(4)}°, ${userLocation.longitude.toFixed(4)}°`;
            locationDistance.textContent = `${Math.round(distance)}m from hostel`;
        }
        
        if (isLocationVerified) {
            locationStatusCard.classList.remove('bg-white');
            locationStatusCard.classList.add('bg-green-50', 'border', 'border-green-200');
            locationIcon.classList.remove('bg-gray-100');
            locationIcon.classList.add('bg-green-100');
            locationIcon.querySelector('i').classList.remove('text-gray-400');
            locationIcon.querySelector('i').classList.add('text-green-600');
            locationStatus.classList.remove('text-gray-500');
            locationStatus.classList.add('text-green-600');
            locationStatus.textContent = 'Inside Hostel Premises';
        } else {
            locationStatusCard.classList.remove('bg-white');
            locationStatusCard.classList.add('bg-red-50', 'border', 'border-red-200');
            locationIcon.classList.remove('bg-gray-100');
            locationIcon.classList.add('bg-red-100');
            locationIcon.querySelector('i').classList.remove('text-gray-400');
            locationIcon.querySelector('i').classList.add('text-red-600');
            locationStatus.classList.remove('text-gray-500');
            locationStatus.classList.add('text-red-600');
            locationStatus.textContent = 'Outside Hostel Premises';
        }
        
    } catch (error) {
        locationStatusCard.classList.remove('bg-white');
        locationStatusCard.classList.add('bg-red-50', 'border', 'border-red-200');
        locationIcon.classList.remove('bg-gray-100');
        locationIcon.classList.add('bg-red-100');
        locationIcon.querySelector('i').classList.remove('text-gray-400');
        locationIcon.querySelector('i').classList.add('text-red-600');
        locationStatus.classList.remove('text-gray-500');
        locationStatus.classList.add('text-red-600');
        
        if (error.code === 1) {
            locationStatus.textContent = 'Permission Denied';
        } else if (error.code === 2) {
            locationStatus.textContent = 'Location Unavailable';
        } else {
            locationStatus.textContent = 'Location Timeout';
        }
    }
}

// Display GPS coordinates
function displayGPSCoordinates(location) {
    console.log('Displaying GPS coordinates:', location);
    
    const gpsCoordinatesDiv = document.getElementById('gpsCoordinates');
    const userLatitude = document.getElementById('userLatitude');
    const userLongitude = document.getElementById('userLongitude');
    const gpsAccuracy = document.getElementById('gpsAccuracy');
    const viewOnMapLink = document.getElementById('viewOnMapLink');
    
    console.log('GPS Elements found:', {
        gpsCoordinatesDiv: !!gpsCoordinatesDiv,
        userLatitude: !!userLatitude,
        userLongitude: !!userLongitude,
        gpsAccuracy: !!gpsAccuracy,
        viewOnMapLink: !!viewOnMapLink
    });
    
    if (gpsCoordinatesDiv && userLatitude && userLongitude && gpsAccuracy) {
        // Show the GPS coordinates section
        gpsCoordinatesDiv.classList.remove('hidden');
        
        // Update coordinates
        userLatitude.textContent = location.latitude.toFixed(6);
        userLongitude.textContent = location.longitude.toFixed(6);
        gpsAccuracy.textContent = `±${Math.round(location.accuracy)} meters`;
        
        // Update map link
        if (viewOnMapLink) {
            viewOnMapLink.href = `https://www.google.com/maps?q=${location.latitude},${location.longitude}`;
        }
        
        console.log('GPS coordinates displayed successfully');
    } else {
        console.error('GPS elements not found in DOM');
    }
}

// Calculate distance between two coordinates using Haversine formula
function calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371e3; // Earth's radius in meters
    const φ1 = lat1 * Math.PI / 180;
    const φ2 = lat2 * Math.PI / 180;
    const Δφ = (lat2 - lat1) * Math.PI / 180;
    const Δλ = (lon2 - lon1) * Math.PI / 180;
    
    const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    
    return R * c; // Distance in meters
}

// Update attendance UI based on verification results
function updateAttendanceUI() {
    const verificationStatus = document.getElementById('verificationStatus');
    const attendanceDetails = document.getElementById('attendanceDetails');
    const markAttendanceBtn = document.getElementById('markAttendanceBtn');
    const wifiCheck = document.getElementById('wifiCheck');
    const locationCheck = document.getElementById('locationCheck');
    const distanceCheck = document.getElementById('distanceCheck');
    
    // Show details
    attendanceDetails.classList.remove('hidden');
    
    // Update WiFi check
    if (isWifiConnected) {
        wifiCheck.innerHTML = '<i class="fas fa-check-circle text-green-600 mr-1"></i>Connected';
        wifiCheck.classList.add('text-green-600');
    } else {
        wifiCheck.innerHTML = '<i class="fas fa-times-circle text-red-600 mr-1"></i>Not Connected';
        wifiCheck.classList.add('text-red-600');
    }
    
    // Update location check
    if (isLocationVerified) {
        locationCheck.innerHTML = '<i class="fas fa-check-circle text-green-600 mr-1"></i>Verified';
        locationCheck.classList.add('text-green-600');
    } else {
        locationCheck.innerHTML = '<i class="fas fa-times-circle text-red-600 mr-1"></i>Not Verified';
        locationCheck.classList.add('text-red-600');
    }
    
    // Update distance check
    if (userLocation) {
        const distance = calculateDistance(
            userLocation.latitude,
            userLocation.longitude,
            HOSTEL_LOCATION.latitude,
            HOSTEL_LOCATION.longitude
        );
        
        if (distance <= HOSTEL_LOCATION.radius) {
            distanceCheck.innerHTML = `<i class="fas fa-check-circle mr-1"></i>${Math.round(distance)} meters`;
            distanceCheck.classList.add('text-green-600');
        } else {
            distanceCheck.innerHTML = `<i class="fas fa-exclamation-triangle mr-1"></i>${Math.round(distance)} meters (${Math.round(distance - HOSTEL_LOCATION.radius)}m too far)`;
            distanceCheck.classList.add('text-red-600');
        }
    } else {
        distanceCheck.textContent = 'Unable to determine';
        distanceCheck.classList.add('text-gray-600');
    }
    
    // Determine if attendance can be marked
    const canMarkAttendance = isWifiConnected && isLocationVerified;
    
    if (canMarkAttendance) {
        verificationStatus.innerHTML = `
            <div class="bg-green-50 border border-green-200 p-4 rounded-lg">
                <p class="text-sm text-green-800">
                    <i class="fas fa-check-circle mr-2"></i>
                    All checks passed! You can mark your attendance now.
                </p>
            </div>
        `;
        markAttendanceBtn.classList.remove('bg-gray-400', 'cursor-not-allowed');
        markAttendanceBtn.classList.add('bg-green-600', 'hover:bg-green-700', 'cursor-pointer');
        markAttendanceBtn.innerHTML = '<i class="fas fa-check-circle mr-2"></i>Mark Attendance';
        markAttendanceBtn.disabled = false;
        markAttendanceBtn.onclick = markAttendance; // Update onclick to call markAttendance
    } else {
        // Determine the reason for failure
        let errorMessage = '';
        let errorIcon = 'fa-exclamation-triangle';
        
        if (!isWifiConnected && !isLocationVerified) {
            errorMessage = 'You must be connected to Hostel WiFi AND be within hostel premises to mark attendance.';
        } else if (!isWifiConnected) {
            errorMessage = 'Please connect to Hostel WiFi to mark attendance.';
        } else if (!isLocationVerified) {
            errorMessage = 'You are not within the hostel premises. Please come to the hostel to mark attendance.';
        }
        
        verificationStatus.innerHTML = `
            <div class="bg-red-50 border border-red-200 p-4 rounded-lg">
                <p class="text-sm text-red-800">
                    <i class="fas ${errorIcon} mr-2"></i>
                    ${errorMessage}
                </p>
            </div>
        `;
        markAttendanceBtn.classList.remove('bg-green-600', 'hover:bg-green-700', 'cursor-pointer');
        markAttendanceBtn.classList.add('bg-gray-400', 'cursor-not-allowed');
        markAttendanceBtn.innerHTML = '<i class="fas fa-times-circle mr-2"></i>Cannot Mark Attendance';
        markAttendanceBtn.disabled = true;
    }
}

// Mark attendance function
async function markAttendance() {
    if (!isWifiConnected || !isLocationVerified) {
        alert('Cannot mark attendance. Please ensure you are connected to Hostel WiFi and within hostel premises.');
        return;
    }
    
    const markAttendanceBtn = document.getElementById('markAttendanceBtn');
    const verificationStatus = document.getElementById('verificationStatus');
    
    // Update button to submitting state
    markAttendanceBtn.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i>Submitting...';
    markAttendanceBtn.disabled = true;
    
    verificationStatus.innerHTML = `
        <div class="bg-blue-50 border border-blue-200 p-4 rounded-lg">
            <p class="text-sm text-blue-800">
                <i class="fas fa-spinner fa-spin mr-2"></i>
                Sending attendance data to server...
            </p>
        </div>
    `;
    
    const now = new Date();
    const time = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    
    // Prepare data to send to backend
    const attendanceData = {
        studentId: currentUser.id,
        latitude: userLocation.latitude,
        longitude: userLocation.longitude,
        accuracy: userLocation.accuracy,
        timestamp: now.toISOString(),
        wifiConnected: isWifiConnected,
        distanceFromHostel: calculateDistance(
            userLocation.latitude,
            userLocation.longitude,
            HOSTEL_LOCATION.latitude,
            HOSTEL_LOCATION.longitude
        )
    };
    
    console.log('Sending attendance data to backend:', attendanceData);
    
    try {
        // TODO: Replace with actual API call when backend is ready
        // const response = await fetch('/api/students/attendance', {
        //     method: 'POST',
        //     headers: {
        //         'Content-Type': 'application/json',
        //         'Authorization': `Bearer ${authToken}`
        //     },
        //     body: JSON.stringify(attendanceData)
        // });
        // 
        // if (!response.ok) {
        //     throw new Error('Failed to mark attendance');
        // }
        // 
        // const result = await response.json();
        
        // Simulate API call
        await new Promise(resolve => setTimeout(resolve, 1500));
        
        // Success
        alert(`✓ Attendance Marked Successfully!\n\nDate: ${now.toLocaleDateString()}\nTime: ${time}\nLocation: ${userLocation.latitude.toFixed(4)}°, ${userLocation.longitude.toFixed(4)}°\nDistance: ${Math.round(attendanceData.distanceFromHostel)}m from hostel\n\nYour attendance has been recorded.`);
        
        // Update today's status
        const todayStatusCard = document.querySelectorAll('.bg-white.p-6.rounded-xl')[2];
        if (todayStatusCard) {
            const statusText = todayStatusCard.querySelector('p.text-lg');
            if (statusText) {
                statusText.textContent = 'Present';
                statusText.classList.remove('text-blue-600');
                statusText.classList.add('text-green-600');
            }
        }
        
        // Disable button after marking
        markAttendanceBtn.classList.remove('bg-green-600', 'hover:bg-green-700');
        markAttendanceBtn.classList.add('bg-gray-400', 'cursor-not-allowed');
        markAttendanceBtn.innerHTML = '<i class="fas fa-check-circle mr-2"></i>Attendance Marked';
        markAttendanceBtn.disabled = true;
        
        // Update verification status
        verificationStatus.innerHTML = `
            <div class="bg-green-50 border border-green-200 p-4 rounded-lg">
                <p class="text-sm text-green-800">
                    <i class="fas fa-check-circle mr-2"></i>
                    Attendance marked successfully at ${time}
                </p>
            </div>
        `;
        
    } catch (error) {
        console.error('Error marking attendance:', error);
        
        verificationStatus.innerHTML = `
            <div class="bg-red-50 border border-red-200 p-4 rounded-lg">
                <p class="text-sm text-red-800">
                    <i class="fas fa-times-circle mr-2"></i>
                    Failed to mark attendance. Please try again.
                </p>
            </div>
        `;
        
        // Re-enable button
        markAttendanceBtn.innerHTML = '<i class="fas fa-redo mr-2"></i>Try Again';
        markAttendanceBtn.disabled = false;
        markAttendanceBtn.classList.remove('bg-gray-400', 'cursor-not-allowed');
        markAttendanceBtn.classList.add('bg-indigo-600', 'hover:bg-indigo-700');
    }
}

window.studentComplaintsList = [];

async function getStudentComplaints() {
    try {
        const complaints = await apiCall(API_CONFIG.ENDPOINTS.COMPLAINTS_STUDENT + '/' + currentUser.userId);
        window.studentComplaintsList = complaints;
        
        let tableHtml = `<div class="p-6 border-b flex justify-between items-center"><h3 class="text-xl font-semibold text-gray-800">My Complaint History</h3></div>
        <div class="overflow-x-auto"><table class="w-full"><thead class="bg-gray-50"><tr>
            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600">ID</th>
            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600">CATEGORY</th>
            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600">DESCRIPTION</th>
            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600">STATUS</th>
            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600">NOTES</th>
            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600">VERIFICATION</th>
        </tr></thead><tbody class="divide-y divide-gray-200">`;

        if (complaints.length === 0) {
            tableHtml += `<tr><td colspan="6" class="px-6 py-8 text-center text-gray-500">No active or historical complaints. Your environment is perfectly pristine!</td></tr>`;
        } else {
            complaints.forEach(c => {
                let statusColor = "bg-gray-100 text-gray-800";
                if(c.status === 'PENDING') statusColor = "bg-yellow-100 text-yellow-800 font-bold border border-yellow-300";
                if(c.status === 'IN_PROGRESS') statusColor = "bg-blue-100 text-blue-800";
                if(c.status === 'RESOLVED') statusColor = "bg-green-100 text-green-800 font-bold border-2 border-green-500 shadow-sm animate-pulse";
                if(c.status === 'ESCALATED') statusColor = "bg-red-500 text-white font-bold shadow-md";
                if(c.status === 'CLOSED') statusColor = "bg-gray-200 text-gray-500 line-through opacity-70";
                
                let notes = "";
                if (c.delayReason) notes += `<div class="text-xs text-blue-700 font-medium whitespace-nowrap"><i class="fas fa-clock"></i> ETA/Delay: ${c.delayReason}</div>`;
                if (c.actionTaken) notes += `<div class="text-xs text-green-700 font-medium whitespace-nowrap mt-1"><i class="fas fa-check-circle"></i> Fix Applied: ${c.actionTaken}</div>`;
                if (c.escalationNote) notes += `<div class="text-xs text-red-700 font-semibold whitespace-nowrap mt-1"><i class="fas fa-exclamation-triangle"></i> Esc: ${c.escalationNote}</div>`;
                
                let actions = "";
                if (c.status === 'RESOLVED') {
                    const lockoutTxt = c.reopenCount >= 2 ? `<div class="text-[10px] text-red-500 font-bold mt-1 text-center bg-red-50 p-1 rounded border border-red-200"><i class="fas fa-ban"></i> REOPEN CAP REACHED</div>` : `<div class="text-[10px] text-gray-500 mt-1 text-center">Remaining Reopens: ${2 - c.reopenCount}</div>`;
                    actions = `
                        <div class="flex flex-col space-y-2">
                            <button onclick="doubleCheckComplaint(${c.complaintId}, 'CLOSED', ${c.version})" class="bg-gray-800 text-white px-3 py-1.5 rounded text-xs hover:bg-black font-semibold shadow transition transform hover:scale-105"><i class="fas fa-check-double mr-1"></i> Confirm Fix</button>
                            <button onclick="doubleCheckComplaint(${c.complaintId}, 'PENDING', ${c.version})" class="bg-red-50 text-red-600 px-3 py-1.5 rounded text-xs hover:bg-red-100 font-semibold border border-red-200 shadow-sm transition transform hover:scale-105 ${c.reopenCount >= 2 ? 'opacity-50 cursor-not-allowed pointer-events-none' : ''}"><i class="fas fa-redo-alt mr-1"></i> Reopen Ticket</button>
                            ${lockoutTxt}
                        </div>
                    `;
                }

                tableHtml += `
                    <tr class="hover:bg-indigo-50 transition cursor-pointer" onclick="markComplaintRead(${c.complaintId}, this)">
                        <td class="px-6 py-4 text-sm font-bold text-gray-900 border-l-4 ${c.status==='ESCALATED' ? 'border-red-500 bg-red-50/30' : 'border-transparent'}">
                            <div class="flex items-center gap-2">
                                TKT-${c.complaintId}
                                ${!c.studentNoteRead ? '<span class="inline-block w-2.5 h-2.5 bg-red-500 rounded-full animate-pulse" title="New message from warden/admin"></span>' : ''}
                            </div>
                        </td>
                        <td class="px-6 py-4 text-sm font-semibold ${c.isEmergency ? 'text-red-600' : 'text-indigo-600'}">
                            ${c.isEmergency ? '<i class="fas fa-siren text-red-500 mr-1 animate-pulse" title="Emergency Protocol Active"></i> ' : '<i class="fas fa-wrench mr-1 opacity-50"></i> '}
                            ${c.category}
                        </td>
                        <td class="px-6 py-4 text-sm text-gray-700">
                            ${c.description}
                            ${c.attachmentPath ? '<br><a href="http://localhost:8080/api/download/'+encodeURIComponent(c.attachmentPath)+'" class="text-xs text-blue-500 hover:underline mt-2 inline-block" target="_blank"><i class="fas fa-paperclip"></i> View Proof</a>' : ''}
                        </td>
                        <td class="px-6 py-4"><span class="px-3 py-1 rounded-full text-[11px] ${statusColor}">${c.status}</span></td>
                        <td class="px-6 py-4">${notes || '<span class="text-xs text-gray-400 italic">No notes</span>'}</td>
                        <td class="px-6 py-4">${actions || '<span class="text-xs text-gray-400">-</span>'}</td>
                    </tr>
                `;
            });
        }
        tableHtml += `</tbody></table></div>`;

        return `
            <div class="mb-6 flex justify-between items-center">
                <div>
                    <h2 class="text-3xl font-bold text-gray-800">Complaints Hub</h2>
                    <p class="text-gray-600 mt-2">File and track issues. Regulated by automated SLA SLAs and Reopen Limits.</p>
                </div>
            </div>
            
            <div id="duplicateWarning" class="hidden bg-yellow-50 border border-yellow-400 rounded-lg p-4 mb-6 shadow-sm transform transition duration-300">
                <div class="flex items-start">
                    <i class="fas fa-ban text-yellow-500 text-2xl mr-4 mt-1"></i>
                    <div>
                        <p class="text-sm text-yellow-900 font-bold uppercase tracking-wide">Submission Blocked by Anti-Spam API</p>
                        <p class="text-sm text-yellow-800 mt-1">Our system detected an exact active complaint for this category assigned to you. Duplicates distort SLA metrics and are strictly denied. Please wait for native resolution or escalate the existing ticket.</p>
                    </div>
                </div>
            </div>

            <div class="bg-gradient-to-br from-white to-indigo-50 border border-indigo-100 p-6 rounded-2xl shadow-lg mb-8 relative overflow-hidden">
                <div class="absolute -right-10 -top-10 w-40 h-40 bg-indigo-500 rounded-full opacity-5 pointer-events-none"></div>
                <h3 class="text-xl font-bold mb-6 text-indigo-900"><i class="fas fa-plus-circle mr-2"></i> File New Complaint Contract</h3>
                <form id="studentComplaintForm" class="space-y-5" onsubmit="handleComplaintSubmit(event)">
                    
                    <div class="flex flex-row items-center justify-between bg-white p-3 rounded-lg border border-gray-200">
                        <div class="flex items-center">
                            <i class="fas fa-ambulance text-red-500 mr-3 text-xl"></i>
                            <div>
                                <p class="text-sm font-bold text-gray-800">Is this a critical emergency?</p>
                                <p class="text-[11px] text-gray-500">Emergencies bypass Warden isolation constraints and instantly hit the Admin Dashboard.</p>
                            </div>
                        </div>
                        <label class="relative inline-flex items-center cursor-pointer">
                          <input type="checkbox" id="isEmergency" class="sr-only peer">
                          <div class="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-red-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-red-600"></div>
                        </label>
                    </div>

                    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label class="block text-gray-700 mb-2 font-semibold text-sm uppercase tracking-wide">Hardware Category *</label>
                            <select id="compCategory" required onchange="checkComplaintDuplicates()" class="w-full px-4 py-3 bg-white border border-gray-300 rounded-xl shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition">
                                <option value="">Select Physical Category...</option>
                                <option value="FURNITURE">Furniture (Beds, Tables, Doors)</option>
                                <option value="ELECTRICAL">Electrical (Fans, Lights, Plugs)</option>
                                <option value="PLUMBING">Plumbing (Taps, Pipes, Bathrooms)</option>
                                <option value="CLEANING">Cleaning & Hygiene</option>
                                <option value="INTERNET">Internet Infrastructure</option>
                                <option value="OTHER">Other/Misc Hardware</option>
                            </select>
                        </div>
                        <div>
                            <label class="block text-gray-700 mb-2 font-semibold text-sm uppercase tracking-wide">Target Room API Lookup ID</label>
                            <input type="text" id="compRoomId" placeholder="Leave empty if issue is in a common block area" class="w-full px-4 py-3 bg-white border border-gray-300 rounded-xl shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition">
                        </div>
                    </div>
                    <div>
                        <label class="block text-gray-700 mb-2 font-semibold text-sm uppercase tracking-wide">Technical Description *</label>
                        <textarea id="compDesc" required rows="3" class="w-full px-4 py-3 border border-gray-300 rounded-xl shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition" placeholder="Specify precise details... (e.g., 'LAN Port #2 wall plate is loose')"></textarea>
                    </div>
                    <div>
                        <label class="block text-gray-700 mb-2 font-semibold text-sm uppercase tracking-wide">Image Telemetry Upload (Optional)</label>
                        <div class="flex items-center space-x-4">
                            <input type="file" id="compAttachment" accept="image/jpeg, image/png" onchange="checkAttachmentSize(this)" class="block w-full text-sm text-gray-500 file:mr-4 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 transition cursor-pointer border border-gray-300 rounded-xl">
                            <span class="text-xs text-gray-400 italic flex-shrink-0"><i class="fas fa-shield-alt text-green-500 mr-1"></i> 2MB Strict Payload Limit</span>
                        </div>
                    </div>
                    <button type="submit" id="submitComplaintBtn" class="bg-indigo-600 text-white px-8 py-3.5 rounded-xl hover:bg-indigo-700 transition font-bold shadow-lg flex items-center justify-center space-x-2">
                        <span>Initiate Payload</span>
                        <i class="fas fa-rocket ml-1"></i>
                    </button>
                    <div id="submitRateLimitWarn" class="mt-2 text-red-600 text-sm font-bold hidden"><i class="fas fa-hand-paper mr-1"></i> SLA Rate Limit Exceeded: You currently have 3 Active Tickets in circulation. Please wait.</div>
                </form>
            </div>
            
            <div class="bg-white rounded-2xl shadow-xl overflow-hidden border border-gray-100">${tableHtml}</div>
        `;
    } catch (e) {
        return `<div class="p-8 text-red-500 text-center bg-red-50 rounded-2xl border border-red-200 mt-6"><i class="fas fa-server text-4xl mb-4 text-red-400"></i><br><h3 class="text-xl font-bold">API Connection Refused</h3><p class="mt-2 text-red-800">The Complaint API pipeline failed to compile rendering constraints: <br><span class="font-mono text-sm bg-red-100 p-2 rounded mt-3 inline-block">${e.message}</span></p></div>`;
    }
}

window.checkComplaintDuplicates = function() {
    const cat = document.getElementById('compCategory').value;
    const btn = document.getElementById('submitComplaintBtn');
    const warning = document.getElementById('duplicateWarning');
    const rateWarn = document.getElementById('submitRateLimitWarn');
    
    btn.disabled = false;
    btn.classList.replace('bg-gray-400', 'bg-indigo-600');
    btn.innerHTML = '<span>Initiate Payload</span><i class="fas fa-rocket ml-1"></i>';
    warning.classList.add('hidden');
    rateWarn.classList.add('hidden');
    
    if (!cat) return; // ignore blank
    
    // 1. DUPLICATE CHECK
    const activeData = window.studentComplaintsList.find(c => 
        c.category === cat && 
        ['PENDING', 'IN_PROGRESS', 'ESCALATED'].includes(c.status)
    );
    
    if (activeData) {
        btn.disabled = true;
        btn.classList.replace('bg-indigo-600', 'bg-gray-400');
        btn.innerHTML = '<span>API Blocked</span><i class="fas fa-lock ml-1"></i>';
        warning.classList.remove('hidden');
        return; // Prioritize IDOR/Duplicate block visually
    }
    
    // 2. RATE LIMIT (3 TICKETS)
    const activeCount = window.studentComplaintsList.filter(c => ['PENDING', 'IN_PROGRESS', 'ESCALATED'].includes(c.status)).length;
    if (activeCount >= 3) {
        btn.disabled = true;
        btn.classList.replace('bg-indigo-600', 'bg-gray-400');
        btn.innerHTML = '<span>Max Tickets Met</span><i class="fas fa-ban ml-1"></i>';
        rateWarn.classList.remove('hidden');
    }
};

window.checkAttachmentSize = function(input) {
    if (input.files && input.files[0]) {
        if (input.files[0].size > 2 * 1024 * 1024) { // 2MB firewall validation mapping
            alert('SYSTEM METRIC HALT: Attachment breaches the 2.00MB firewall limit established in the backend server config. Resize prior to payload insertion.');
            input.value = '';
        }
    }
};

window.handleComplaintSubmit = async function(e) {
    e.preventDefault();
    const btn = document.getElementById('submitComplaintBtn');
    btn.innerHTML = '<i class="fas fa-circle-notch fa-spin mr-2"></i> Transmitting...';
    btn.disabled = true;
    
    try {
        const formData = new FormData();
        const payload = {
            category: document.getElementById('compCategory').value,
            description: document.getElementById('compDesc').value,
            roomId: document.getElementById('compRoomId').value ? parseInt(document.getElementById('compRoomId').value) : null,
            isEmergency: document.getElementById('isEmergency').checked
        };
        
        // Wrap payload natively due to Spring Boot @RequestPart structure
        formData.append('data', new Blob([JSON.stringify(payload)], { type: 'application/json' }));
        
        const attachNode = document.getElementById('compAttachment');
        if (attachNode.files.length > 0) {
            formData.append('attachment', attachNode.files[0]);
        }
        
        await apiCall(API_CONFIG.ENDPOINTS.COMPLAINTS_CREATE + '/' + currentUser.userId, 'POST', formData, true);
        
        // Create popup dynamically rather than standard alert for beauty
        const succ = document.createElement('div');
        succ.innerHTML = `<div class="fixed top-20 right-10 bg-green-500 text-white p-4 rounded-xl shadow-2xl z-50 animate-bounce font-bold"><i class="fas fa-check-circle mr-2"></i> Payload Successfully Injected to Warden Hub</div>`;
        document.body.appendChild(succ);
        setTimeout(() => succ.remove(), 4000);
        
        loadPanel('complaints'); // Re-trigger DB pull
    } catch(err) {
        alert('Server 500 API Breach: ' + err.message);
        btn.innerHTML = '<span>Initiate Payload</span><i class="fas fa-rocket ml-1"></i>';
        btn.disabled = false;
    }
};

window.doubleCheckComplaint = async function(compId, newStatus, currentVer) {
    const dialogAction = newStatus === 'CLOSED' ? 
        "PERMANENT CLOSE: You are formally auditing that the Warden completely resolved the issue according to SLA." : 
        "HOSTILE REOPEN: You are notifying the backend that the resolution was inadequate. Be warned you only have 2 strikes before auto-escalation locks you out.";
        
    if (!confirm(`Verification Phase:\n\n${dialogAction}\n\nProceed with State Modification?`)) return;
    
    // UI Loading state
    document.body.style.cursor = 'wait';
    try {
        await apiCall(API_CONFIG.ENDPOINTS.COMPLAINTS_UPDATE_STATUS + '/' + compId + '/status/' + currentUser.userId, 'PUT', {
            status: newStatus,
            note: newStatus === 'CLOSED' ? 'Student verified SLA integrity and sealed the ticket.' : 'Student rejected native resolution. Initiating Reopen Strike.',
            version: currentVer // MUST pass this to prevent OptimisticLocking collision
        });
        
        loadPanel('complaints'); // Sync State
    } catch (e) {
        alert('Data Integrity Collision (HTTP 409): The ticket was modified elsewhere during your UI session. Refreshing data state...');
        loadPanel('complaints');
    } finally {
        document.body.style.cursor = 'default';
    }
}

function getStudentPayments() {
    return `
        <div class="mb-6">
            <h2 class="text-3xl font-bold text-gray-800">Make Payment</h2>
            <p class="text-gray-600 mt-2">Submit your hostel fee payment</p>
        </div>
        
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            <div class="bg-white p-6 rounded-xl shadow-md">
                <h3 class="text-xl font-semibold mb-4 text-gray-800">Payment Details</h3>
                <div class="space-y-3 mb-4">
                    <div class="flex justify-between">
                        <span class="text-gray-600">Bank Name:</span>
                        <span class="font-semibold">State Bank of India</span>
                    </div>
                    <div class="flex justify-between">
                        <span class="text-gray-600">Account Number:</span>
                        <span class="font-semibold">1234567890</span>
                    </div>
                    <div class="flex justify-between">
                        <span class="text-gray-600">IFSC Code:</span>
                        <span class="font-semibold">SBIN0001234</span>
                    </div>
                </div>
                <div class="bg-gray-100 p-4 rounded-lg text-center">
                    <p class="text-sm text-gray-600 mb-2">UPI QR Code</p>
                    <div class="bg-white p-4 inline-block rounded-lg">
                        <i class="fas fa-qrcode text-6xl text-gray-400"></i>
                    </div>
                </div>
            </div>
            
            <div class="bg-white p-6 rounded-xl shadow-md">
                <h3 class="text-xl font-semibold mb-4 text-gray-800">Submit Payment</h3>
                <form class="space-y-4">
                    <div>
                        <label class="block text-gray-700 mb-2 font-medium">Number of Months</label>
                        <input type="number" min="1" max="12" class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" placeholder="Enter months">
                    </div>
                    <div>
                        <label class="block text-gray-700 mb-2 font-medium">Amount (₹)</label>
                        <input type="number" class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" placeholder="Enter amount">
                    </div>
                    <div>
                        <label class="block text-gray-700 mb-2 font-medium">Payment Method</label>
                        <select class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500">
                            <option>UPI</option>
                            <option>Bank Transfer</option>
                        </select>
                    </div>
                    <div>
                        <label class="block text-gray-700 mb-2 font-medium">UTR Number</label>
                        <input type="text" class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" placeholder="Enter UTR number">
                    </div>
                    <div>
                        <label class="block text-gray-700 mb-2 font-medium">Payment Date</label>
                        <input type="date" class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500">
                    </div>
                    <div>
                        <label class="block text-gray-700 mb-2 font-medium">Upload Screenshot</label>
                        <input type="file" accept="image/*" class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500">
                    </div>
                    <button type="submit" class="w-full bg-indigo-600 text-white py-2 rounded-lg hover:bg-indigo-700 transition font-semibold">
                        <i class="fas fa-paper-plane mr-2"></i>Submit Payment
                    </button>
                </form>
            </div>
        </div>
    `;
}

function getStudentPaymentHistory() {
    return `
        <div class="mb-6">
            <h2 class="text-3xl font-bold text-gray-800">Payment History</h2>
            <p class="text-gray-600 mt-2">View all your payment records</p>
        </div>
        
        <div class="bg-white rounded-xl shadow-md overflow-hidden">
            <div class="overflow-x-auto">
                <table class="w-full">
                    <thead class="bg-gray-50">
                        <tr>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Payment ID</th>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Amount</th>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Months Covered</th>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">UTR Number</th>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Status</th>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Receipt</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-gray-200">
                        <tr class="hover:bg-gray-50 transition">
                            <td class="px-6 py-4 text-sm text-gray-900">#PAY001</td>
                            <td class="px-6 py-4 text-sm text-gray-900">₹15,000</td>
                            <td class="px-6 py-4 text-sm text-gray-900">3 months</td>
                            <td class="px-6 py-4 text-sm text-gray-900">UTR123456789</td>
                            <td class="px-6 py-4"><span class="px-3 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-800">Approved</span></td>
                            <td class="px-6 py-4"><button class="text-indigo-600 hover:text-indigo-800 font-medium"><i class="fas fa-download mr-1"></i>Download</button></td>
                        </tr>
                        <tr class="hover:bg-gray-50 transition">
                            <td class="px-6 py-4 text-sm text-gray-900">#PAY002</td>
                            <td class="px-6 py-4 text-sm text-gray-900">₹5,000</td>
                            <td class="px-6 py-4 text-sm text-gray-900">1 month</td>
                            <td class="px-6 py-4 text-sm text-gray-900">UTR987654321</td>
                            <td class="px-6 py-4"><span class="px-3 py-1 rounded-full text-xs font-semibold bg-yellow-100 text-yellow-800">Pending</span></td>
                            <td class="px-6 py-4 text-sm text-gray-400">-</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>
    `;
}

// INTEGRATED VERSION - See app-integrated.js for the real implementation
async function getStudentProfile() {
    // This function is overridden in app-integrated.js
    // Keeping this as a placeholder that returns a loading message
    return `
        <div class="mb-6">
            <h2 class="text-3xl font-bold text-gray-800">My Profile</h2>
            <p class="text-gray-600 mt-2">Loading profile...</p>
        </div>
        <div class="bg-white p-6 rounded-xl shadow-md">
            <p class="text-gray-600">Loading your profile information...</p>
        </div>
    `;
}

function getStudentRoomChangeRequest() {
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
                        <p class="text-2xl font-bold text-indigo-600">${currentUser.room}</p>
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
                        <p class="text-2xl font-bold text-green-600">${currentUser.block}</p>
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
                        <p class="text-2xl font-bold text-yellow-600">1</p>
                    </div>
                </div>
            </div>
        </div>
        
        <div class="bg-white p-6 rounded-xl shadow-md mb-6">
            <h3 class="text-xl font-semibold mb-4 text-gray-800">Submit New Room Change Request</h3>
            <form class="space-y-4" onsubmit="submitRoomChangeRequest(event)">
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label class="block text-gray-700 mb-2 font-medium">Current Room</label>
                        <input type="text" value="Room ${currentUser.room}" readonly class="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-50">
                    </div>
                    <div>
                        <label class="block text-gray-700 mb-2 font-medium">Requested Room</label>
                        <select id="requestedRoom" class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" required>
                            <option value="">Select a room</option>
                            <option value="103">Room 103 (3 beds - 2 available)</option>
                            <option value="104">Room 104 (2 beds - 1 available)</option>
                            <option value="105">Room 105 (3 beds - 3 available)</option>
                            <option value="107">Room 107 (1 bed - 1 available)</option>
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
                <button type="submit" class="bg-indigo-600 text-white px-6 py-2 rounded-lg hover:bg-indigo-700 transition font-semibold">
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
                        <tr class="hover:bg-gray-50 transition">
                            <td class="px-6 py-4 text-sm text-gray-900">#RCR001</td>
                            <td class="px-6 py-4 text-sm text-gray-900">101</td>
                            <td class="px-6 py-4 text-sm text-gray-900">103</td>
                            <td class="px-6 py-4 text-sm text-gray-700">Want to share room with friends</td>
                            <td class="px-6 py-4"><span class="px-3 py-1 rounded-full text-xs font-semibold bg-yellow-100 text-yellow-800">Pending</span></td>
                            <td class="px-6 py-4 text-sm text-gray-600">2026-03-05</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>
    `;
}

function submitRoomChangeRequest(event) {
    event.preventDefault();
    const requestedRoom = document.getElementById('requestedRoom').value;
    const reason = document.getElementById('changeReason').value;
    
    if (requestedRoom && reason) {
        alert(`Room Change Request Submitted!\n\nFrom: Room ${currentUser.room}\nTo: Room ${requestedRoom}\nReason: ${reason}\n\nYour request has been sent to the warden for review.`);
        
        // Reset form
        document.getElementById('requestedRoom').value = '';
        document.getElementById('changeReason').value = '';
        
        // Reload panel to show updated requests
        loadPanel('room-change-request');
    }
}

function getWardenRoomChangeRequests() {
    const pendingCount = roomChangeRequests.filter(r => r.status === 'Pending').length;
    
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
                        <p class="text-green-100 text-sm">Approved This Month</p>
                        <p class="text-3xl font-bold">8</p>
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
                        <p class="text-red-100 text-sm">Rejected This Month</p>
                        <p class="text-3xl font-bold">2</p>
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
                    <button onclick="filterRequests('all')" class="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition text-sm font-medium">All</button>
                    <button onclick="filterRequests('pending')" class="px-4 py-2 bg-yellow-100 text-yellow-700 rounded-lg hover:bg-yellow-200 transition text-sm font-medium">Pending</button>
                    <button onclick="filterRequests('approved')" class="px-4 py-2 bg-green-100 text-green-700 rounded-lg hover:bg-green-200 transition text-sm font-medium">Approved</button>
                    <button onclick="filterRequests('rejected')" class="px-4 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition text-sm font-medium">Rejected</button>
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
                        ${generateRoomChangeRequestRows()}
                    </tbody>
                </table>
            </div>
        </div>
        
        <!-- Request Details Modal -->
        <div id="requestDetailsModal" class="hidden fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center">
            <div class="bg-white rounded-xl shadow-2xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
                <div class="p-6 border-b flex justify-between items-center">
                    <h3 class="text-2xl font-bold text-gray-800">Request Details</h3>
                    <button onclick="closeRequestDetails()" class="text-gray-600 hover:text-gray-800">
                        <i class="fas fa-times text-xl"></i>
                    </button>
                </div>
                <div id="requestDetailsContent" class="p-6">
                    <!-- Content will be loaded dynamically -->
                </div>
            </div>
        </div>
    `;
}

function generateRoomChangeRequestRows() {
    return roomChangeRequests.map(request => {
        const statusClass = request.status === 'Pending' 
            ? 'bg-yellow-100 text-yellow-800' 
            : request.status === 'Approved' 
            ? 'bg-green-100 text-green-800' 
            : 'bg-red-100 text-red-800';
        
        return `
            <tr class="hover:bg-gray-50 transition request-row" data-status="${request.status.toLowerCase()}">
                <td class="px-6 py-4 text-sm font-semibold text-gray-900">${request.id}</td>
                <td class="px-6 py-4 text-sm text-gray-900">${request.studentName}</td>
                <td class="px-6 py-4 text-sm text-gray-700">${request.contact}</td>
                <td class="px-6 py-4 text-sm text-gray-900">Room ${request.currentRoom}</td>
                <td class="px-6 py-4 text-sm text-gray-900">Room ${request.requestedRoom}</td>
                <td class="px-6 py-4 text-sm text-gray-700 max-w-xs truncate">${request.reason}</td>
                <td class="px-6 py-4"><span class="px-3 py-1 rounded-full text-xs font-semibold ${statusClass}">${request.status}</span></td>
                <td class="px-6 py-4 space-x-2">
                    <button onclick='viewRequestDetails(${JSON.stringify(request)})' class="bg-indigo-500 text-white px-3 py-1.5 rounded-lg hover:bg-indigo-600 text-xs font-medium transition">
                        <i class="fas fa-eye mr-1"></i>View
                    </button>
                    ${request.status === 'Pending' ? `
                        <button onclick='approveRequest("${request.id}", "${request.studentName}", "${request.currentRoom}", "${request.requestedRoom}")' class="bg-green-500 text-white px-3 py-1.5 rounded-lg hover:bg-green-600 text-xs font-medium transition">
                            <i class="fas fa-check mr-1"></i>Approve
                        </button>
                        <button onclick='rejectRequest("${request.id}", "${request.studentName}")' class="bg-red-500 text-white px-3 py-1.5 rounded-lg hover:bg-red-600 text-xs font-medium transition">
                            <i class="fas fa-times mr-1"></i>Reject
                        </button>
                    ` : ''}
                </td>
            </tr>
        `;
    }).join('');
}

function filterRequests(status) {
    const rows = document.querySelectorAll('.request-row');
    rows.forEach(row => {
        if (status === 'all') {
            row.style.display = '';
        } else {
            row.style.display = row.dataset.status === status ? '' : 'none';
        }
    });
}

function viewRequestDetails(request) {
    const modal = document.getElementById('requestDetailsModal');
    const content = document.getElementById('requestDetailsContent');
    
    const statusClass = request.status === 'Pending' 
        ? 'bg-yellow-50 border-yellow-200 text-yellow-800' 
        : request.status === 'Approved' 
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
                        <p class="text-sm text-gray-600">Student ID</p>
                        <p class="font-semibold text-gray-900">${request.studentId}</p>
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
                        <p class="text-2xl font-bold text-red-900">Room ${request.currentRoom}</p>
                    </div>
                    <div class="bg-green-50 p-4 rounded-lg border border-green-200">
                        <p class="text-sm text-green-600 font-medium">Requested Room</p>
                        <p class="text-2xl font-bold text-green-900">Room ${request.requestedRoom}</p>
                    </div>
                </div>
            </div>
            
            <div class="border-t pt-4">
                <h4 class="text-lg font-semibold text-gray-800 mb-2">Reason for Change</h4>
                <p class="text-gray-700 bg-gray-50 p-4 rounded-lg">${request.reason}</p>
            </div>
            
            <div class="border-t pt-4">
                <h4 class="text-lg font-semibold text-gray-800 mb-2">Status</h4>
                <div class="${statusClass} border p-4 rounded-lg">
                    <p class="font-semibold text-lg">${request.status}</p>
                </div>
            </div>
            
            ${request.status === 'Pending' ? `
                <div class="flex space-x-3 pt-4">
                    <button onclick='approveRequest("${request.id}", "${request.studentName}", "${request.currentRoom}", "${request.requestedRoom}")' class="flex-1 bg-green-500 text-white py-3 rounded-lg hover:bg-green-600 transition font-semibold">
                        <i class="fas fa-check mr-2"></i>Approve Request
                    </button>
                    <button onclick='rejectRequest("${request.id}", "${request.studentName}")' class="flex-1 bg-red-500 text-white py-3 rounded-lg hover:bg-red-600 transition font-semibold">
                        <i class="fas fa-times mr-2"></i>Reject Request
                    </button>
                </div>
            ` : ''}
        </div>
    `;
    
    modal.classList.remove('hidden');
}

function closeRequestDetails() {
    document.getElementById('requestDetailsModal').classList.add('hidden');
}

function approveRequest(requestId, studentName, currentRoom, requestedRoom) {
    if (confirm(`Approve room change request?\n\nStudent: ${studentName}\nFrom: Room ${currentRoom}\nTo: Room ${requestedRoom}\n\nThis will move the student to the new room.`)) {
        // Update request status
        const request = roomChangeRequests.find(r => r.id === requestId);
        if (request) {
            request.status = 'Approved';
        }
        
        closeRequestDetails();
        
        alert(`✓ Request Approved!\n\n${studentName} has been moved from Room ${currentRoom} to Room ${requestedRoom}.\n\nThe student will be notified about the approval.`);
        
        // Reload panel
        loadPanel('room-change-requests');
    }
}

function rejectRequest(requestId, studentName) {
    const reason = prompt(`Reject room change request for ${studentName}?\n\nPlease provide a reason for rejection:`);
    
    if (reason) {
        // Update request status
        const request = roomChangeRequests.find(r => r.id === requestId);
        if (request) {
            request.status = 'Rejected';
        }
        
        closeRequestDetails();
        
        alert(`Request Rejected\n\nStudent: ${studentName}\nReason: ${reason}\n\nThe student will be notified about the rejection.`);
        
        // Reload panel
        loadPanel('room-change-requests');
    }
}


// ============================================
// WARDEN APPLICATION FUNCTIONS
// ============================================

function showWardenApplicationForm() {
    document.getElementById('wardenApplicationModal').classList.remove('hidden');
}

function closeWardenApplicationModal() {
    document.getElementById('wardenApplicationModal').classList.add('hidden');
    document.getElementById('wardenApplicationForm').reset();
    document.getElementById('wardenFileNameDisplay').classList.add('hidden');
    // Clear inline errors
    document.querySelectorAll('[id^="werr-"]').forEach(el => el.classList.add('hidden'));
    document.querySelectorAll('#wardenApplicationForm input, #wardenApplicationForm select, #wardenApplicationForm textarea').forEach(el => {
        el.classList.remove('border-red-400', 'border-green-400');
    });
    const preview = document.getElementById('wardenPassportPhotoPreview');
    if (preview) preview.classList.add('hidden');
    const photoBorder = document.getElementById('wardenPassportPhotoBorder');
    if (photoBorder) photoBorder.classList.remove('border-red-400', 'border-green-400');
    const idBorder = document.getElementById('wardenIdProofBorder');
    if (idBorder) idBorder.classList.remove('border-red-400', 'border-green-400');
}

// Setup close button for warden application
document.addEventListener('DOMContentLoaded', () => {
    const closeBtn = document.getElementById('closeWardenApplicationBtn');
    if (closeBtn) {
        closeBtn.addEventListener('click', closeWardenApplicationModal);
    }
});

function handleWardenFileUpload(input) {
    const fileDisplay = document.getElementById('wardenFileNameDisplay');
    const border = document.getElementById('wardenIdProofBorder');
    const errEl = document.getElementById('werr-idProof');
    if (errEl) errEl.classList.add('hidden');

    if (input.files && input.files[0]) {
        const file = input.files[0];
        const fileSize = file.size / 1024 / 1024;

        if (fileSize > 5) {
            if (errEl) { errEl.querySelector('span').textContent = 'File too large. Maximum allowed size is 5MB.'; errEl.classList.remove('hidden'); }
            if (border) border.classList.add('border-red-400');
            input.value = '';
            fileDisplay.classList.add('hidden');
            return;
        }
        const allowed = ['image/jpeg','image/png','image/jpg','application/pdf'];
        if (!allowed.includes(file.type)) {
            if (errEl) { errEl.querySelector('span').textContent = 'Invalid file type. Only JPG, PNG, or PDF files are accepted.'; errEl.classList.remove('hidden'); }
            if (border) border.classList.add('border-red-400');
            input.value = '';
            fileDisplay.classList.add('hidden');
            return;
        }
        if (border) { border.classList.remove('border-red-400'); border.classList.add('border-green-400'); }
        fileDisplay.textContent = `✓ ${file.name} (${fileSize.toFixed(2)} MB)`;
        fileDisplay.classList.remove('hidden');
    }
}

function handleWardenPassportPhotoUpload(input) {
    const preview = document.getElementById('wardenPassportPhotoPreview');
    const img = document.getElementById('wardenPassportPhotoImg');
    const nameEl = document.getElementById('wardenPassportPhotoName');
    const border = document.getElementById('wardenPassportPhotoBorder');
    const errEl = document.getElementById('werr-passportPhoto');
    if (errEl) errEl.classList.add('hidden');

    if (input.files && input.files[0]) {
        const file = input.files[0];
        const fileSize = file.size / 1024 / 1024;

        if (fileSize > 2) {
            if (errEl) { errEl.querySelector('span').textContent = 'Photo too large. Maximum allowed size is 2MB.'; errEl.classList.remove('hidden'); }
            if (border) border.classList.add('border-red-400');
            input.value = '';
            preview.classList.add('hidden');
            return;
        }
        if (!file.type.startsWith('image/')) {
            if (errEl) { errEl.querySelector('span').textContent = 'Invalid file type. Only image files (JPG, PNG) are accepted.'; errEl.classList.remove('hidden'); }
            if (border) border.classList.add('border-red-400');
            input.value = '';
            preview.classList.add('hidden');
            return;
        }
        if (border) { border.classList.remove('border-red-400'); border.classList.add('border-green-400'); }
        const reader = new FileReader();
        reader.onload = function(e) {
            img.src = e.target.result;
            nameEl.textContent = `✓ ${file.name} (${fileSize.toFixed(2)} MB)`;
            preview.classList.remove('hidden');
        };
        reader.readAsDataURL(file);
    }
}

async function handleWardenApplicationSubmit(event) {
    event.preventDefault();

    const password = document.getElementById('wardenPassword').value;
    const confirmPassword = document.getElementById('wardenConfirmPassword').value;
    const termsAccepted = document.getElementById('wardenTerms').checked;
    const idProof = document.getElementById('wardenIdProof').files[0];
    const passportPhoto = document.getElementById('wardenPassportPhoto').files[0];

    // Inline validation helpers (reuse warden-prefixed error IDs)
    function wShowErr(id, msg) {
        const el = document.getElementById(id);
        if (el) { el.querySelector('span').textContent = msg; el.classList.remove('hidden'); }
    }
    function wClearErr(id) {
        const el = document.getElementById(id);
        if (el) el.classList.add('hidden');
    }

    let valid = true;

    // Phone validation
    const phone = document.getElementById('wardenPhone').value.replace(/\s/g, '');
    if (!phone) { wShowErr('werr-phone', 'Phone number is required.'); valid = false; }
    else if (!/^[+]?[0-9]{10,15}$/.test(phone)) { wShowErr('werr-phone', 'Invalid phone number format. Use digits only (10–15 digits).'); valid = false; }
    else wClearErr('werr-phone');

    // Email validation
    const email = document.getElementById('wardenEmail').value.trim();
    if (!email) { wShowErr('werr-email', 'Email address is required.'); valid = false; }
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { wShowErr('werr-email', 'Invalid email format.'); valid = false; }
    else wClearErr('werr-email');

    // Full name
    const fullName = document.getElementById('wardenFullName').value.trim();
    if (!fullName) { wShowErr('werr-fullName', 'Full name is required.'); valid = false; }
    else wClearErr('werr-fullName');

    // Passwords
    if (password !== confirmPassword) {
        alert('Passwords do not match! Please try again.');
        return;
    }

    // Terms
    if (!termsAccepted) {
        alert('Please accept the Terms of Service to continue.');
        return;
    }

    // ID proof
    if (!idProof) {
        wShowErr('werr-idProof', 'ID proof is required. Please upload your Aadhaar or PAN card.');
        document.getElementById('wardenIdProofBorder').classList.add('border-red-400');
        valid = false;
    }

    // Passport photo
    if (!passportPhoto) {
        wShowErr('werr-passportPhoto', 'Passport photo is required. Please upload a clear photo.');
        document.getElementById('wardenPassportPhotoBorder').classList.add('border-red-400');
        valid = false;
    }

    if (!valid) return;

    try {
        const formData = new FormData();
        formData.append('fullName', fullName);
        formData.append('username', document.getElementById('wardenUsername').value);
        formData.append('email', email);
        formData.append('phone', phone);
        formData.append('gender', document.getElementById('wardenGender').value);
        formData.append('age', document.getElementById('wardenAge').value);
        formData.append('password', password);
        formData.append('qualification', document.getElementById('wardenQualification').value);
        formData.append('experienceYears', document.getElementById('wardenExperience').value);
        formData.append('address', document.getElementById('wardenAddress').value);
        formData.append('motivation', document.getElementById('wardenReason').value);
        formData.append('termsAccepted', termsAccepted);
        formData.append('idProof', idProof);
        formData.append('passportPhoto', passportPhoto);

        const response = await apiCall(API_CONFIG.ENDPOINTS.WARDEN_APPLY, 'POST', formData, true);

        if (response.status === 200) {
            alert(`Application Submitted Successfully!\n\nThank you, ${fullName}!\n\nYour application to become a warden has been received and is now pending admin review.\n\nApplication ID: ${response.data.applicationId}`);
            closeWardenApplicationModal();
        }
    } catch (error) {
        const msg = error.message || 'Application submission failed.';
        if (msg.toLowerCase().includes('username')) { wShowErr('werr-fullName', msg); }
        else if (msg.toLowerCase().includes('email')) { wShowErr('werr-email', msg); }
        else if (msg.toLowerCase().includes('phone')) { wShowErr('werr-phone', msg); }
        else if (msg.toLowerCase().includes('photo')) { wShowErr('werr-passportPhoto', msg); }
        else { alert('Application submission failed: ' + msg); }
        console.error('Warden application error:', error);
    }
}


// Mock data for warden applications
const wardenApplications = [
    {
        id: 'WA1709876543210',
        fullName: 'Rajesh Kumar',
        email: 'rajesh.kumar@example.com',
        phone: '+91 9876543210',
        gender: 'MALE',
        age: 35,
        qualification: 'POST_GRADUATE',
        experience: 5,
        address: 'Hyderabad, Telangana',
        reason: 'I have 5 years of experience in hostel management and student counseling.',
        status: 'PENDING',
        appliedDate: '2026-03-05',
        idProofPath: '/uploads/rajesh_id.pdf'
    },
    {
        id: 'WA1709876543211',
        fullName: 'Priya Sharma',
        email: 'priya.sharma@example.com',
        phone: '+91 9876543211',
        gender: 'FEMALE',
        age: 32,
        qualification: 'GRADUATE',
        experience: 3,
        address: 'Warangal, Telangana',
        reason: 'Passionate about student welfare and have experience in educational institutions.',
        status: 'PENDING',
        appliedDate: '2026-03-06',
        idProofPath: '/uploads/priya_id.pdf'
    },
    {
        id: 'WA1709876543212',
        fullName: 'Amit Singh',
        email: 'amit.singh@example.com',
        phone: '+91 9876543212',
        gender: 'MALE',
        age: 40,
        qualification: 'POST_GRADUATE',
        experience: 8,
        address: 'Karimnagar, Telangana',
        reason: 'Former teacher with strong leadership and management skills.',
        status: 'APPROVED',
        appliedDate: '2026-03-01',
        approvedDate: '2026-03-03',
        assignedBlock: 'C Block',
        idProofPath: '/uploads/amit_id.pdf'
    }
];

/* OLD VERSION - COMMENTED OUT - Using integrated version from app-integrated.js
function getAdminWardenApplications() {
    const pendingCount = wardenApplications.filter(app => app.status === 'PENDING').length;
    const approvedCount = wardenApplications.filter(app => app.status === 'APPROVED').length;
    const rejectedCount = wardenApplications.filter(app => app.status === 'REJECTED').length;
    
    return `
        <div class="mb-6">
            <h2 class="text-3xl font-bold text-gray-800">Warden Applications</h2>
            <p class="text-gray-600 mt-2">Review and manage warden applications</p>
        </div>
        
        <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
            <div class="bg-gradient-to-br from-yellow-500 to-yellow-600 p-6 rounded-xl shadow-md text-white">
                <div class="flex items-center justify-between">
                    <div>
                        <p class="text-yellow-100 text-sm">Pending Review</p>
                        <p class="text-3xl font-bold">${pendingCount}</p>
                        <p class="text-yellow-100 text-xs mt-1">Awaiting decision</p>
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
                        <p class="text-green-100 text-xs mt-1">Active wardens</p>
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
                        <p class="text-red-100 text-xs mt-1">Not suitable</p>
                    </div>
                    <div class="bg-white bg-opacity-20 p-3 rounded-lg">
                        <i class="fas fa-times-circle text-4xl"></i>
                    </div>
                </div>
            </div>
        </div>
        
        <div class="bg-white rounded-xl shadow-md overflow-hidden">
            <div class="p-6 border-b flex justify-between items-center">
                <h3 class="text-xl font-semibold text-gray-800">All Applications</h3>
                <div class="flex space-x-2">
                    <button onclick="filterWardenApplications('all')" class="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition text-sm font-medium">All</button>
                    <button onclick="filterWardenApplications('pending')" class="px-4 py-2 bg-yellow-100 text-yellow-700 rounded-lg hover:bg-yellow-200 transition text-sm font-medium">Pending</button>
                    <button onclick="filterWardenApplications('approved')" class="px-4 py-2 bg-green-100 text-green-700 rounded-lg hover:bg-green-200 transition text-sm font-medium">Approved</button>
                    <button onclick="filterWardenApplications('rejected')" class="px-4 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition text-sm font-medium">Rejected</button>
                </div>
            </div>
            <div class="overflow-x-auto">
                <table class="w-full">
                    <thead class="bg-gray-50">
                        <tr>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Applicant</th>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Gender</th>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Contact</th>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Experience</th>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Applied Date</th>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Status</th>
                            <th class="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Actions</th>
                        </tr>
                    </thead>
                    <tbody id="wardenApplicationsTableBody" class="divide-y divide-gray-200">
                        ${generateWardenApplicationRows()}
                    </tbody>
                </table>
            </div>
        </div>
        
        <!-- Application Details Modal -->
        <div id="wardenAppDetailsModal" class="hidden fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
            <div class="bg-white rounded-xl shadow-2xl max-w-3xl w-full mx-4 max-h-[90vh] overflow-y-auto">
                <div class="p-6 border-b flex justify-between items-center">
                    <h3 class="text-2xl font-bold text-gray-800">Application Details</h3>
                    <button onclick="closeWardenAppDetails()" class="text-gray-600 hover:text-gray-800">
                        <i class="fas fa-times text-xl"></i>
                    </button>
                </div>
                <div id="wardenAppDetailsContent" class="p-6">
                    <!-- Content will be loaded dynamically -->
                </div>
            </div>
        </div>
    `;
}
*/

function generateWardenApplicationRows() {
    return wardenApplications.map(app => {
        const statusClass = app.status === 'PENDING' 
            ? 'bg-yellow-100 text-yellow-800' 
            : app.status === 'APPROVED' 
            ? 'bg-green-100 text-green-800' 
            : 'bg-red-100 text-red-800';
        
        const genderBadge = app.gender === 'MALE' 
            ? '<span class="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs font-semibold"><i class="fas fa-mars mr-1"></i>Male</span>'
            : '<span class="px-2 py-1 bg-pink-100 text-pink-800 rounded text-xs font-semibold"><i class="fas fa-venus mr-1"></i>Female</span>';
        
        return `
            <tr class="hover:bg-gray-50 transition warden-app-row" data-status="${app.status.toLowerCase()}">
                <td class="px-6 py-4">
                    <div class="flex items-center space-x-3">
                        <div class="w-10 h-10 bg-indigo-100 rounded-full flex items-center justify-center flex-shrink-0">
                            <i class="fas fa-user-shield text-indigo-600"></i>
                        </div>
                        <div>
                            <p class="text-sm font-semibold text-gray-900">${app.fullName}</p>
                            <p class="text-xs text-gray-500">${app.id}</p>
                        </div>
                    </div>
                </td>
                <td class="px-6 py-4">${genderBadge}</td>
                <td class="px-6 py-4">
                    <p class="text-sm text-gray-900"><i class="fas fa-phone text-gray-400 mr-1"></i>${app.phone}</p>
                    <p class="text-xs text-gray-500"><i class="fas fa-envelope text-gray-400 mr-1"></i>${app.email}</p>
                </td>
                <td class="px-6 py-4">
                    <div class="flex items-center space-x-2">
                        <i class="fas fa-briefcase text-gray-400"></i>
                        <span class="text-sm font-semibold text-gray-900">${app.experience} years</span>
                    </div>
                    <p class="text-xs text-gray-500">${app.qualification.replace('_', ' ')}</p>
                </td>
                <td class="px-6 py-4">
                    <p class="text-sm text-gray-900">${app.appliedDate}</p>
                </td>
                <td class="px-6 py-4">
                    <span class="px-3 py-1 rounded-full text-xs font-semibold ${statusClass}">
                        ${app.status === 'PENDING' ? '<i class="fas fa-clock mr-1"></i>' : app.status === 'APPROVED' ? '<i class="fas fa-check-circle mr-1"></i>' : '<i class="fas fa-times-circle mr-1"></i>'}
                        ${app.status}
                    </span>
                    ${app.status === 'APPROVED' && app.assignedBlock ? `<p class="text-xs text-gray-500 mt-1"><i class="fas fa-building mr-1"></i>${app.assignedBlock}</p>` : ''}
                </td>
                <td class="px-6 py-4">
                    <div class="flex flex-col space-y-2">
                        <button onclick='viewWardenAppDetails(${JSON.stringify(app).replace(/'/g, "&apos;")})' class="w-full bg-indigo-500 text-white px-4 py-2 rounded-lg hover:bg-indigo-600 text-sm font-medium transition shadow-sm hover:shadow-md flex items-center justify-center">
                            <i class="fas fa-eye mr-2"></i>View Details
                        </button>
                        ${app.status === 'PENDING' ? `
                            <div class="flex space-x-2">
                                <button onclick='approveWardenApplication("${app.id}", "${app.fullName}", "${app.gender}")' class="flex-1 bg-gradient-to-r from-green-500 to-green-600 text-white px-3 py-2 rounded-lg hover:from-green-600 hover:to-green-700 text-sm font-medium transition shadow-sm hover:shadow-md flex items-center justify-center">
                                    <i class="fas fa-check-circle mr-1"></i>Approve
                                </button>
                                <button onclick='rejectWardenApplication("${app.id}", "${app.fullName}")' class="flex-1 bg-gradient-to-r from-red-500 to-red-600 text-white px-3 py-2 rounded-lg hover:from-red-600 hover:to-red-700 text-sm font-medium transition shadow-sm hover:shadow-md flex items-center justify-center">
                                    <i class="fas fa-times-circle mr-1"></i>Reject
                                </button>
                            </div>
                        ` : ''}
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

function filterWardenApplications(status) {
    const rows = document.querySelectorAll('.warden-app-row');
    rows.forEach(row => {
        if (status === 'all') {
            row.style.display = '';
        } else {
            row.style.display = row.dataset.status === status ? '' : 'none';
        }
    });
}

function viewWardenAppDetails(app) {
    const modal = document.getElementById('wardenAppDetailsModal');
    const content = document.getElementById('wardenAppDetailsContent');
    
    const statusClass = app.status === 'PENDING' 
        ? 'bg-yellow-50 border-yellow-200 text-yellow-800' 
        : app.status === 'APPROVED' 
        ? 'bg-green-50 border-green-200 text-green-800' 
        : 'bg-red-50 border-red-200 text-red-800';
    
    content.innerHTML = `
        <div class="space-y-6">
            <div class="grid grid-cols-2 gap-4">
                <div class="bg-gray-50 p-4 rounded-lg">
                    <p class="text-sm text-gray-600 font-medium">Application ID</p>
                    <p class="text-lg font-bold text-gray-900">${app.id}</p>
                </div>
                <div class="bg-gray-50 p-4 rounded-lg">
                    <p class="text-sm text-gray-600 font-medium">Applied Date</p>
                    <p class="text-lg font-bold text-gray-900">${app.appliedDate}</p>
                </div>
            </div>
            
            <div class="border-t pt-4">
                <h4 class="text-lg font-semibold text-gray-800 mb-3">Personal Information</h4>
                <div class="grid grid-cols-2 gap-4">
                    <div>
                        <p class="text-sm text-gray-600">Full Name</p>
                        <p class="font-semibold text-gray-900">${app.fullName}</p>
                    </div>
                    <div>
                        <p class="text-sm text-gray-600">Gender</p>
                        <p class="font-semibold text-gray-900">${app.gender === 'MALE' ? 'Male' : 'Female'}</p>
                    </div>
                    <div>
                        <p class="text-sm text-gray-600">Age</p>
                        <p class="font-semibold text-gray-900">${app.age} years</p>
                    </div>
                    <div>
                        <p class="text-sm text-gray-600">Email</p>
                        <p class="font-semibold text-gray-900">${app.email}</p>
                    </div>
                    <div>
                        <p class="text-sm text-gray-600">Phone</p>
                        <p class="font-semibold text-gray-900">${app.phone}</p>
                    </div>
                    <div>
                        <p class="text-sm text-gray-600">Address</p>
                        <p class="font-semibold text-gray-900">${app.address}</p>
                    </div>
                </div>
            </div>
            
            <div class="border-t pt-4">
                <h4 class="text-lg font-semibold text-gray-800 mb-3">Qualifications</h4>
                <div class="grid grid-cols-2 gap-4">
                    <div>
                        <p class="text-sm text-gray-600">Highest Qualification</p>
                        <p class="font-semibold text-gray-900">${app.qualification.replace('_', ' ')}</p>
                    </div>
                    <div>
                        <p class="text-sm text-gray-600">Years of Experience</p>
                        <p class="font-semibold text-gray-900">${app.experience} years</p>
                    </div>
                </div>
            </div>
            
            <div class="border-t pt-4">
                <h4 class="text-lg font-semibold text-gray-800 mb-2">Motivation</h4>
                <p class="text-gray-700 bg-gray-50 p-4 rounded-lg">${app.reason}</p>
            </div>
            
            <div class="border-t pt-4">
                <h4 class="text-lg font-semibold text-gray-800 mb-2">Status</h4>
                <div class="${statusClass} border p-4 rounded-lg">
                    <p class="font-semibold text-lg">${app.status}</p>
                    ${app.status === 'APPROVED' && app.assignedBlock ? `<p class="text-sm mt-1">Assigned to: ${app.assignedBlock}</p>` : ''}
                </div>
            </div>
            
            ${app.status === 'PENDING' ? `
                <div class="flex space-x-3 pt-4">
                    <button onclick='approveWardenApplication("${app.id}", "${app.fullName}", "${app.gender}")' class="flex-1 bg-green-500 text-white py-3 rounded-lg hover:bg-green-600 transition font-semibold">
                        <i class="fas fa-check mr-2"></i>Approve & Assign Block
                    </button>
                    <button onclick='rejectWardenApplication("${app.id}", "${app.fullName}")' class="flex-1 bg-red-500 text-white py-3 rounded-lg hover:bg-red-600 transition font-semibold">
                        <i class="fas fa-times mr-2"></i>Reject Application
                    </button>
                </div>
            ` : ''}
        </div>
    `;
    
    modal.classList.remove('hidden');
}

function closeWardenAppDetails() {
    document.getElementById('wardenAppDetailsModal').classList.add('hidden');
}

// Mark complaint note as read when student clicks on the row
window.markComplaintRead = async function(complaintId, rowEl) {
    // Remove red dot immediately for instant feedback
    const dot = rowEl.querySelector('.bg-red-500.rounded-full');
    if (dot) dot.remove();

    try {
        await apiCall(
            `${API_CONFIG.ENDPOINTS.COMPLAINTS_MARK_READ}/${complaintId}/mark-read/${currentUser.userId}`,
            'PUT'
        );
    } catch (e) {
        // Silent fail — dot already removed from UI, not critical
        console.warn('mark-read failed:', e.message);
    }
};
