// ===== TrainUp - Supervisor Edit Profile JavaScript =====

let currentUserData = null;

// Majors by Faculty - Al-Quds University (same as student profile)
const majorsByFaculty = {
    'Faculty of Arts': [
        'Arabic Language and Literature',
        'English Language and Literature',
        'Social Work',
        'Physical Education',
        'Fine Arts'
    ],
    'Faculty of Business & Economics': [
        'Business Administration',
        'Accounting',
        'Finance and Banking',
        'Marketing',
        'Economics'
    ],
    'Najjad Zeenni Faculty of Engineering': [
        'Bachelor of Architectural Engineering',
        'Bachelor of Dual Studies Industrial Engineering',
        'Bachelor of Dual Studies Electrical Engineering',
        'Bachelor of Food Engineering',
        'Bachelor of Communication Engineering',
        'Bachelor of Computer Engineering',
        'Bachelor of Materials Engineering',
        'Bachelor of Electronics Engineering'
    ],
    'Faculty of Science & Technology': [
        'PhD in Information Technology Engineering',
        'Professional Bachelor In Sustainable Agriculture',
        'Bachelor in Computer Science',
        'Bachelor in Mathematics',
        'Bachelor in Physics',
        'Bachelor in Chemistry',
        'Bachelor in Biology',
        'Bachelor in Biotechnology',
        'Bachelor in Environmental Sciences',
        'Bachelor in Applied Mathematics',
        'Bachelor in Data Science',
        'Bachelor in Cybersecurity',
        'Bachelor in Software Engineering',
        'Bachelor in Artificial Intelligence'
    ],
    'Faculty of Health Professions': [
        'Bachelor in Nursing',
        'Bachelor in Medical Laboratory Sciences',
        'Bachelor in Paramedics',
        'Bachelor in Medical Imaging',
        'Bachelor in Anesthesia and Resuscitation'
    ],
    'Faculty of Educational Sciences': [
        'PhD in Educational Leadership and Administration',
        'Bachelor\'s Degree in Primary Education and Kindergarten',
        'Bachelor\'s Degree in Psychology'
    ],
    'Faculty of Pharmacy': [
        'Bachelor\'s Degree in Pharmacy'
    ],
    'Faculty of Dual Studies': [
        'Bachelor in Electrical Engineering',
        'Bachelor in Digital Business Management',
        'Bachelor in Industrial Engineering',
        'Bachelor in Business Administration',
        'Bachelor in Information Technology'
    ],
    // Bard College Divisions
    'NATURAL SCIENCES AND COMPUTING DIVISION': [
        'Molecular Genetics',
        'Biology',
        'Computer Science'
    ],
    'SOCIAL SCIENCES DIVISION': [
        'Global Studies and Diplomacy',
        'Social Thought, Economy, and Policy (STEP)',
        'Human Rights and International Law',
        'Urban Studies'
    ],
    'HUMANITIES AND PRACTICING ARTS DIVISION': [
        'Literature and Society',
        'Digital Media and Communication'
    ]
};

// Faculties by University
const facultiesByUniversity = {
    'Al-Quds University': [
        'Faculty of Arts',
        'Faculty of Business & Economics',
        'Najjad Zeenni Faculty of Engineering',
        'Faculty of Science & Technology',
        'Faculty of Health Professions',
        'Faculty of Educational Sciences',
        'Faculty of Pharmacy',
        'Faculty of Dual Studies'
    ],
    'Al-Quds University (Bard College)': [
        'NATURAL SCIENCES AND COMPUTING DIVISION',
        'SOCIAL SCIENCES DIVISION',
        'HUMANITIES AND PRACTICING ARTS DIVISION'
    ]
};

document.addEventListener('DOMContentLoaded', async () => {
    // Check authentication
    if (!isLoggedIn()) {
        window.location.href = '../../pages/auth/login.html';
        return;
    }

    const userData = getUserData();
    
    if (userData.userType !== 'SUPERVISOR') {
        showAlert('Access denied. Supervisors only.', 'error');
        setTimeout(() => logout(), 2000);
        return;
    }

    currentUserData = userData;
    loadUserInfo(userData);
    await loadProfileData(userData);

    // Setup form submission
    const profileForm = document.getElementById('profileForm');
    if (profileForm) {
        profileForm.addEventListener('submit', saveSupervisorProfile);
    }

    // Setup university change handler
    const universitySelect = document.getElementById('universityName');
    if (universitySelect) {
        universitySelect.addEventListener('change', function() {
            handleUniversityChange(this.value);
        });
    }

    // Setup faculty change handler
    const facultySelect = document.getElementById('faculty');
    if (facultySelect) {
        facultySelect.addEventListener('change', function() {
            handleFacultyChange(this.value);
        });
    }
});

function loadUserInfo(userData) {
    const profile = userData.profile;
    
    const fullName = profile ? `${profile.firstName || ''} ${profile.lastName || ''}`.trim() || 'Supervisor' : 'Supervisor';
    const initials = profile ? getInitials(profile.firstName || 'S', profile.lastName || 'p') : 'S';
    const email = userData.email || 'supervisor@example.com';
    
    const supervisorNameEl = document.getElementById('supervisorName');
    const userEmailEl = document.getElementById('userEmail');
    const userAvatarEl = document.getElementById('userAvatar');
    
    if (supervisorNameEl) supervisorNameEl.textContent = fullName;
    if (userEmailEl) userEmailEl.textContent = email;
    if (userAvatarEl) userAvatarEl.textContent = initials;
}

/**
 * Handle university change
 */
function handleUniversityChange(university) {
    const facultyGroup = document.getElementById('facultyGroup');
    const departmentGroup = document.getElementById('departmentGroup');
    const facultySelect = document.getElementById('faculty');
    const departmentSelect = document.getElementById('department');

    if (!university || university === '') {
        facultyGroup.style.display = 'none';
        departmentGroup.style.display = 'none';
        if (facultySelect) facultySelect.value = '';
        if (departmentSelect) {
            departmentSelect.innerHTML = '<option value="">Select Faculty first</option>';
            departmentSelect.disabled = true;
        }
        return;
    }

    // Show faculty group and populate options
    facultyGroup.style.display = 'block';
    updateFacultyOptions(university);
}

/**
 * Handle faculty change
 */
function handleFacultyChange(faculty) {
    const departmentGroup = document.getElementById('departmentGroup');
    const departmentSelect = document.getElementById('department');

    if (!faculty || faculty === '') {
        departmentGroup.style.display = 'none';
        if (departmentSelect) {
            departmentSelect.innerHTML = '<option value="">Select Faculty first</option>';
            departmentSelect.disabled = true;
        }
        return;
    }

    // Show department group and populate options
    departmentGroup.style.display = 'block';
    updateDepartmentOptions(faculty);
}

/**
 * Update faculty options based on selected university
 */
function updateFacultyOptions(university) {
    const facultySelect = document.getElementById('faculty');
    if (!facultySelect) return;
    
    const currentValue = facultySelect.value;
    facultySelect.innerHTML = '';
    
    const defaultOption = document.createElement('option');
    defaultOption.value = '';
    defaultOption.textContent = 'Select Faculty';
    facultySelect.appendChild(defaultOption);
    
    const faculties = facultiesByUniversity[university] || [];
    faculties.forEach(faculty => {
        const option = document.createElement('option');
        option.value = faculty;
        option.textContent = faculty;
        if (faculty === currentValue) {
            option.selected = true;
        }
        facultySelect.appendChild(option);
    });
    
    if (currentValue) {
        handleFacultyChange(currentValue);
    }
}

/**
 * Update department (major) options based on selected faculty
 */
function updateDepartmentOptions(faculty) {
    const departmentSelect = document.getElementById('department');
    if (!departmentSelect) return;
    
    const currentValues = Array.from(departmentSelect.selectedOptions).map(opt => opt.value);
    departmentSelect.innerHTML = '';
    
    if (!faculty || faculty === '') {
        departmentSelect.innerHTML = '<option value="">Select Faculty first</option>';
        departmentSelect.disabled = true;
        return;
    }
    
    departmentSelect.disabled = false;
    
    const majors = majorsByFaculty[faculty] || [];
    majors.forEach(major => {
        const option = document.createElement('option');
        option.value = major;
        option.textContent = major;
        if (currentValues.includes(major)) {
            option.selected = true;
        }
        departmentSelect.appendChild(option);
    });
}

/**
 * Load profile data into form
 */
async function loadProfileData(userData) {
    try {
        // Try to fetch latest profile data from API
        const response = await apiRequest(API_ENDPOINTS.SUPERVISOR.PROFILE, {
            method: 'GET'
        });

        // Response structure: { success: true, data: SupervisorProfileResponse }
        const supervisorProfile = response.success && response.data 
            ? response.data 
            : (userData.profile || {});

        // Populate form fields
        document.getElementById('firstName').value = supervisorProfile.firstName || '';
        document.getElementById('lastName').value = supervisorProfile.lastName || '';
        document.getElementById('phoneNumber').value = supervisorProfile.phoneNumber || '';
        
        const university = supervisorProfile.universityName || '';
        document.getElementById('universityName').value = university;
        
        // Setup faculty and departments based on university
        if (university) {
            handleUniversityChange(university);
            
            // Set faculty if available
            if (supervisorProfile.faculty) {
                const facultySelect = document.getElementById('faculty');
                if (facultySelect) {
                    facultySelect.value = supervisorProfile.faculty;
                    handleFacultyChange(supervisorProfile.faculty);
                    
                    // Set selected departments (majors)
                    if (supervisorProfile.departments && supervisorProfile.departments.length > 0) {
                        const departmentSelect = document.getElementById('department');
                        if (departmentSelect) {
                            supervisorProfile.departments.forEach(dept => {
                                const option = Array.from(departmentSelect.options).find(opt => opt.value === dept);
                                if (option) {
                                    option.selected = true;
                                }
                            });
                        }
                    } else if (supervisorProfile.department) {
                        // Fallback to single department for backward compatibility
                        const departmentSelect = document.getElementById('department');
                        if (departmentSelect) {
                            const option = Array.from(departmentSelect.options).find(opt => opt.value === supervisorProfile.department);
                            if (option) {
                                option.selected = true;
                            }
                        }
                    }
                }
            }
        }
        
        document.getElementById('position').value = supervisorProfile.position || '';
    } catch (error) {
        console.error('Error loading profile data:', error);
        // Use data from localStorage as fallback
        const profile = userData.profile || {};
        document.getElementById('firstName').value = profile.firstName || '';
        document.getElementById('lastName').value = profile.lastName || '';
        document.getElementById('phoneNumber').value = profile.phoneNumber || '';
        const university = profile.universityName || '';
        document.getElementById('universityName').value = university;
        
        if (university) {
            handleUniversityChange(university);
            if (profile.faculty) {
                const facultySelect = document.getElementById('faculty');
                if (facultySelect) {
                    facultySelect.value = profile.faculty;
                    handleFacultyChange(profile.faculty);
                }
            }
        }
        
        document.getElementById('position').value = profile.position || '';
    }
}

/**
 * Save supervisor profile
 */
async function saveSupervisorProfile(event) {
    event.preventDefault();

    // Get form values
    const firstName = document.getElementById('firstName').value.trim();
    const lastName = document.getElementById('lastName').value.trim();
    const phoneNumber = document.getElementById('phoneNumber').value.trim();
    const universityName = document.getElementById('universityName').value.trim();
    const faculty = document.getElementById('faculty') ? document.getElementById('faculty').value.trim() : '';
    const departmentSelect = document.getElementById('department');
    const departments = departmentSelect ? Array.from(departmentSelect.selectedOptions).map(option => option.value) : [];
    const position = document.getElementById('position').value.trim();

    // Validate required fields
    let isValid = true;
    document.querySelectorAll('.error-message').forEach(el => el.textContent = '');

    if (!firstName) {
        document.getElementById('firstNameError').textContent = 'First name is required';
        isValid = false;
    }
    if (!lastName) {
        document.getElementById('lastNameError').textContent = 'Last name is required';
        isValid = false;
    }
    if (!universityName) {
        document.getElementById('universityNameError').textContent = 'University is required';
        isValid = false;
    }
    if (universityName && !faculty) {
        document.getElementById('facultyError').textContent = 'Faculty is required';
        isValid = false;
    }
    if (faculty && departments.length === 0) {
        document.getElementById('departmentError').textContent = 'At least one department (major) is required';
        isValid = false;
    }
    if (!position) {
        document.getElementById('positionError').textContent = 'Position is required';
        isValid = false;
    }

    if (!isValid) {
        showAlert('Please fill in all required fields.', 'error');
        return;
    }

    // Prepare profile data
    const profileData = {
        firstName,
        lastName,
        phoneNumber: phoneNumber || null,
        universityName,
        faculty: faculty || null,
        departments: departments.length > 0 ? departments : null,
        position
    };

    try {
        setButtonLoading('saveBtn', true);
        showAlert('Saving profile...', 'info');

        // Update profile
        const response = await apiRequest(API_ENDPOINTS.SUPERVISOR.UPDATE_PROFILE, {
            method: 'PUT',
            body: JSON.stringify(profileData)
        });

        if (response.success) {
            showAlert('Profile updated successfully!', 'success');
            
            // Update local storage
            if (currentUserData && response.data) {
                currentUserData.profile = {
                    ...currentUserData.profile,
                    ...response.data
                };
                localStorage.setItem(STORAGE_KEYS.USER_DATA, JSON.stringify(currentUserData));
            }

            // Redirect to profile page after a short delay
            setTimeout(() => {
                window.location.href = 'profile.html';
            }, 1500);
        } else {
            throw new Error(response.message || 'Failed to update profile');
        }
    } catch (error) {
        console.error('Error saving profile:', error);
        showAlert(error.message || 'Failed to update profile. Please try again.', 'error');
    } finally {
        setButtonLoading('saveBtn', false);
    }
}

