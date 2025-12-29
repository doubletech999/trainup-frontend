// ===== TrainUp - Student Edit Profile JavaScript =====

let currentUserData = null;
let cvFile = null;

// Majors by Faculty - Al-Quds University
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
        'Bachelor of Nanoscience and Nanotechnology',
        'Bachelor of Professional Cosmetic Science',
        'Bachelor of Professional in Solar Energy Technology',
        'Bachelor of Medicinal Chemistry',
        'Bachelor of Physics',
        'Bachelor of Computer Sciences',
        'Bachelor of Biological Sciences',
        'Bachelor of Chemistry',
        'Bachelor of Mathematics'
    ],
    'Faculty of Health Professions': [
        'Bachelor in Physiotherapy',
        'Bachelor in Midwifery',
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
    
    if (userData.userType !== 'STUDENT') {
        showAlert('Access denied. Students only.', 'error');
        setTimeout(() => logout(), 2000);
        return;
    }

    currentUserData = userData;
    loadUserInfo(userData);
    await loadProfileData(userData);

    // Setup form submission
    const profileForm = document.getElementById('profileForm');
    if (profileForm) {
        profileForm.addEventListener('submit', saveStudentProfile);
    }

    // Setup CV upload
    setupCVUpload();
    
    // Setup university and faculty change handlers
    setupUniversityFacultyHandlers();
});

/**
 * Setup university and faculty change handlers
 */
function setupUniversityFacultyHandlers() {
    const universitySelect = document.getElementById('university');
    const facultySelect = document.getElementById('faculty');
    const majorSelect = document.getElementById('major');
    
    if (universitySelect && facultySelect && majorSelect) {
        universitySelect.addEventListener('change', function() {
            handleUniversityChange(this.value);
        });
        
        facultySelect.addEventListener('change', function() {
            updateMajorOptions(this.value);
        });
    }
}

/**
 * Handle university selection change
 */
function handleUniversityChange(university) {
    const facultyGroup = document.getElementById('facultyGroup');
    const facultySelect = document.getElementById('faculty');
    const majorSelect = document.getElementById('major');
    
    if (!facultyGroup || !facultySelect || !majorSelect) return;
    
    // Show faculty field for both universities
    if (university === 'Al-Quds University' || university === 'Al-Quds University (Bard College)') {
        facultyGroup.style.display = 'block';
        facultySelect.required = true;
        updateFacultyOptions(university);
        majorSelect.style.display = 'block';
        majorSelect.required = true;
        if (!facultySelect.value) {
            majorSelect.innerHTML = '<option value="">Select Faculty first</option>';
            majorSelect.disabled = true;
        }
    } else {
        facultyGroup.style.display = 'none';
        facultySelect.required = false;
        facultySelect.value = '';
        majorSelect.style.display = 'block';
        majorSelect.disabled = false;
        majorSelect.innerHTML = '<option value="">Select Major</option>';
    }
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
        updateMajorOptions(currentValue);
    }
}

/**
 * Update major options based on selected faculty
 */
function updateMajorOptions(faculty) {
    const majorSelect = document.getElementById('major');
    if (!majorSelect) return;
    
    const currentValue = majorSelect.value;
    majorSelect.innerHTML = '';
    
    if (!faculty || faculty === '') {
        majorSelect.innerHTML = '<option value="">Select Faculty first</option>';
        majorSelect.disabled = true;
        return;
    }
    
    majorSelect.disabled = false;
    
    const defaultOption = document.createElement('option');
    defaultOption.value = '';
    defaultOption.textContent = 'Select Major';
    majorSelect.appendChild(defaultOption);
    
    const majors = majorsByFaculty[faculty] || [];
    majors.forEach(major => {
        const option = document.createElement('option');
        option.value = major;
        option.textContent = major;
        if (major === currentValue) {
            option.selected = true;
        }
        majorSelect.appendChild(option);
    });
}

function loadUserInfo(userData) {
    const profile = userData.profile;
    
    if (profile) {
        const fullName = `${profile.firstName || ''} ${profile.lastName || ''}`.trim() || 'Student';
        const initials = getInitials(profile.firstName || 'S', profile.lastName || 't');
        
        const studentNameEl = document.getElementById('studentName');
        const userEmailEl = document.getElementById('userEmail');
        const userAvatarEl = document.getElementById('userAvatar');
        
        if (studentNameEl) studentNameEl.textContent = fullName;
        if (userEmailEl) userEmailEl.textContent = userData.email;
        if (userAvatarEl) userAvatarEl.textContent = initials;
    }
}

/**
 * Load profile data into form
 */
async function loadProfileData(userData) {
    try {
        // Try to fetch latest profile data from API
        const response = await apiRequest(API_ENDPOINTS.STUDENTS.PROFILE, {
            method: 'GET'
        });

        // Response structure: { success: true, data: StudentProfileResponse }
        const studentProfile = response.success && response.data 
            ? response.data 
            : (userData.profile || {});

        // Populate form fields
        document.getElementById('firstName').value = studentProfile.firstName || '';
        document.getElementById('lastName').value = studentProfile.lastName || '';
        document.getElementById('studentId').value = studentProfile.studentId || '';
        document.getElementById('phoneNumber').value = studentProfile.phoneNumber || '';
        const university = studentProfile.university || '';
        document.getElementById('university').value = university;
        
        // Setup faculty and major based on university
        if (university === 'Al-Quds University' || university === 'Al-Quds University (Bard College)') {
            handleUniversityChange(university);
            if (studentProfile.faculty) {
                document.getElementById('faculty').value = studentProfile.faculty;
                updateMajorOptions(studentProfile.faculty);
            }
        }
        
        if (studentProfile.major) {
            document.getElementById('major').value = studentProfile.major;
        }
        document.getElementById('yearOfStudy').value = studentProfile.yearOfStudy || '';
        document.getElementById('grade').value = studentProfile.grade || '';
        document.getElementById('bio').value = studentProfile.bio || '';
        document.getElementById('skills').value = Array.isArray(studentProfile.skills) 
            ? studentProfile.skills.join(', ') 
            : (studentProfile.skills || '');
        document.getElementById('linkedinUrl').value = studentProfile.linkedinUrl || '';
        document.getElementById('githubUrl').value = studentProfile.githubUrl || '';

        // Show CV status if exists
        if (studentProfile.cvUrl) {
            const cvStatus = document.getElementById('cvStatus');
            const cvUploadArea = document.getElementById('cvUploadArea');
            if (cvStatus) {
                cvStatus.style.display = 'block';
                document.getElementById('cvFileName').textContent = 'CV uploaded';
            }
            if (cvUploadArea) {
                cvUploadArea.style.display = 'none';
            }
        }
    } catch (error) {
        console.error('Error loading profile data:', error);
        // Use data from localStorage as fallback
        const profile = userData.profile || {};
        document.getElementById('firstName').value = profile.firstName || '';
        document.getElementById('lastName').value = profile.lastName || '';
        document.getElementById('studentId').value = profile.studentId || '';
        document.getElementById('phoneNumber').value = profile.phoneNumber || '';
        const university = profile.university || '';
        document.getElementById('university').value = university;
        
        // Setup faculty and major based on university
        if (university === 'Al-Quds University' || university === 'Al-Quds University (Bard College)') {
            handleUniversityChange(university);
            if (profile.faculty) {
                document.getElementById('faculty').value = profile.faculty;
                updateMajorOptions(profile.faculty);
            }
        }
        
        if (profile.major) {
            document.getElementById('major').value = profile.major;
        }
        document.getElementById('yearOfStudy').value = profile.yearOfStudy || '';
        document.getElementById('grade').value = profile.grade || '';
        document.getElementById('bio').value = profile.bio || '';
        document.getElementById('skills').value = Array.isArray(profile.skills) 
            ? profile.skills.join(', ') 
            : (profile.skills || '');
        document.getElementById('linkedinUrl').value = profile.linkedinUrl || '';
        document.getElementById('githubUrl').value = profile.githubUrl || '';
    }
}

/**
 * Setup CV upload functionality
 */
function setupCVUpload() {
    const cvUploadArea = document.getElementById('cvUploadArea');
    const cvInput = document.getElementById('cvInput');

    if (!cvUploadArea || !cvInput) return;

    // Drag and drop
    cvUploadArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        cvUploadArea.classList.add('drag-over');
    });

    cvUploadArea.addEventListener('dragleave', () => {
        cvUploadArea.classList.remove('drag-over');
    });

    cvUploadArea.addEventListener('drop', (e) => {
        e.preventDefault();
        cvUploadArea.classList.remove('drag-over');
        
        const files = e.dataTransfer.files;
        if (files.length > 0) {
            handleCVFile(files[0]);
        }
    });
}

/**
 * Handle CV file selection
 */
window.handleCVUpload = function(event) {
    const file = event.target.files[0];
    if (file) {
        handleCVFile(file);
    }
};

function handleCVFile(file) {
    // Validate file type
    const allowedTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
    if (!allowedTypes.includes(file.type)) {
        showAlert('Invalid file type. Please upload PDF, DOC, or DOCX files only.', 'error');
        return;
    }

    // Validate file size (5MB)
    if (file.size > 5 * 1024 * 1024) {
        showAlert('File size exceeds 5MB limit.', 'error');
        return;
    }

    cvFile = file;
    
    // Update UI
    const cvStatus = document.getElementById('cvStatus');
    const cvUploadArea = document.getElementById('cvUploadArea');
    const uploadCVButtonText = document.getElementById('uploadCVButtonText');
    
    if (cvStatus) {
        cvStatus.style.display = 'block';
        document.getElementById('cvFileName').textContent = file.name;
    }
    if (uploadCVButtonText) {
        uploadCVButtonText.textContent = 'File selected: ' + file.name;
    }
    if (cvUploadArea) {
        cvUploadArea.style.borderColor = 'var(--success-color)';
        cvUploadArea.style.display = 'none'; // Hide upload area when file is selected
    }

    showAlert('CV file selected. Click Save to upload.', 'success');
}

/**
 * Save student profile
 */
async function saveStudentProfile(event) {
    event.preventDefault();

    // Get form values
    const firstName = document.getElementById('firstName').value.trim();
    const lastName = document.getElementById('lastName').value.trim();
    const studentId = document.getElementById('studentId').value.trim();
    const phoneNumber = document.getElementById('phoneNumber').value.trim();
    const university = document.getElementById('university').value;
    const facultySelect = document.getElementById('faculty');
    const faculty = (facultySelect && facultySelect.style.display !== 'none') ? facultySelect.value : '';
    const major = document.getElementById('major').value;
    const yearOfStudy = document.getElementById('yearOfStudy').value;
    const grade = document.getElementById('grade').value;
    const bio = document.getElementById('bio').value.trim();
    const skillsText = document.getElementById('skills').value.trim();
    const linkedinUrl = document.getElementById('linkedinUrl').value.trim();
    const githubUrl = document.getElementById('githubUrl').value.trim();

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
    if (!studentId) {
        document.getElementById('studentIdError').textContent = 'Student ID is required';
        isValid = false;
    }
    if (!university) {
        document.getElementById('universityError').textContent = 'University is required';
        isValid = false;
    }
    if (!major) {
        document.getElementById('majorError').textContent = 'Major is required';
        isValid = false;
    }

    if (!isValid) {
        showAlert('Please fill in all required fields.', 'error');
        return;
    }

    // Parse skills
    const skills = skillsText 
        ? skillsText.split(',').map(s => s.trim()).filter(s => s.length > 0)
        : [];

    // Prepare profile data
    // Always include bio and skills (even if empty) to allow deletion
    const profileData = {
        firstName,
        lastName,
        studentId,
        phoneNumber: phoneNumber || null,
        university,
        faculty: faculty || null,
        major,
        yearOfStudy: yearOfStudy || null,
        grade: grade ? parseFloat(grade) : null,
        bio: bio || '', // Always send bio (empty string if empty), backend will convert to null
        skills: skills, // Always send skills array (empty if no skills), backend will convert to null
        linkedinUrl: linkedinUrl || null,
        githubUrl: githubUrl || null
    };

    try {
        setButtonLoading('saveBtn', true);
        showAlert('Saving profile...', 'info');

        // Upload CV if selected
        if (cvFile) {
            try {
                showAlert('Uploading CV...', 'info');
                const formData = new FormData();
                formData.append('file', cvFile);
                
                const uploadResponse = await apiRequest(API_ENDPOINTS.FILES.UPLOAD_CV, {
                    method: 'POST',
                    body: formData,
                    headers: {} // Let browser set Content-Type for FormData
                });

                if (uploadResponse.success && uploadResponse.data) {
                    // Get CV URL from response - backend returns fileUrl
                    const cvUrl = uploadResponse.data.fileUrl || uploadResponse.data.url || uploadResponse.data.cvUrl;
                    if (cvUrl) {
                        profileData.cvUrl = cvUrl;
                        showAlert('CV uploaded successfully!', 'success');
                    } else {
                        throw new Error('CV uploaded but URL not returned');
                    }
                } else {
                    throw new Error(uploadResponse.message || 'Failed to upload CV');
                }
            } catch (uploadError) {
                console.error('Error uploading CV:', uploadError);
                showAlert('Profile saved but CV upload failed: ' + (uploadError.message || 'Unknown error'), 'warning');
            }
        }

        // Update profile
        const response = await apiRequest(API_ENDPOINTS.STUDENTS.UPDATE_PROFILE, {
            method: 'PUT',
            body: JSON.stringify(profileData)
        });

        if (response.success) {
            showAlert('Profile updated successfully!', 'success');
            
            // Update local storage with complete profile data including cvUrl
            if (currentUserData && response.data) {
                // Ensure cvUrl is included - prioritize from upload, then response, then existing
                const updatedCvUrl = profileData.cvUrl || response.data.cvUrl || currentUserData.profile?.cvUrl;
                
                currentUserData.profile = {
                    ...currentUserData.profile,
                    ...response.data,
                    cvUrl: updatedCvUrl
                };
                localStorage.setItem(STORAGE_KEYS.USER_DATA, JSON.stringify(currentUserData));
                
                // Update UI to show CV status if cvUrl exists
                if (updatedCvUrl) {
                    const cvStatus = document.getElementById('cvStatus');
                    const cvUploadArea = document.getElementById('cvUploadArea');
                    if (cvStatus) {
                        cvStatus.style.display = 'block';
                        document.getElementById('cvFileName').textContent = 'CV uploaded';
                    }
                    if (cvUploadArea) {
                        cvUploadArea.style.display = 'none';
                    }
                }
                
                // Update Profile Completion widget if it exists on the page
                updateProfileCompletionWidget(currentUserData.profile);
            }

            // Redirect to profile page after a short delay
            // Force reload to show updated data (including deletions)
            setTimeout(() => {
                window.location.href = 'profile.html?refresh=' + Date.now();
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

/**
 * Update Profile Completion widget dynamically
 * This function updates the Profile Completion widget on dashboard and profile pages
 */
function updateProfileCompletionWidget(profile) {
    if (!profile) return;
    
    const requiredFields = {
        'firstName': 'First Name',
        'lastName': 'Last Name',
        'studentId': 'Student ID',
        'university': 'University',
        'major': 'Major',
        'yearOfStudy': 'Year of Study',
        'phoneNumber': 'Phone Number',
        'bio': 'Bio',
        'skills': 'Skills',
        'cvUrl': 'CV/Resume'
    };

    let completedFields = 0;
    const missingFields = [];

    for (const [field, label] of Object.entries(requiredFields)) {
        if (profile[field] && (Array.isArray(profile[field]) ? profile[field].length > 0 : true)) {
            completedFields++;
        } else {
            missingFields.push(label);
        }
    }

    const completionPercent = Math.round((completedFields / Object.keys(requiredFields).length) * 100);
    const color = completionPercent >= 80 ? 'var(--success-color)' : 
                  completionPercent >= 50 ? 'var(--warning-color)' : 'var(--danger-color)';
    
    // Update dashboard widget if exists
    const profilePercentEl = document.getElementById('profilePercent');
    const profileProgressEl = document.getElementById('profileProgress');
    const profileCompletionSection = document.getElementById('profileCompletionSection');
    const missingFieldsEl = document.getElementById('missingFields');
    
    if (profilePercentEl) {
        profilePercentEl.textContent = completionPercent;
    }
    
    if (profileProgressEl) {
        profileProgressEl.style.width = completionPercent + '%';
        profileProgressEl.style.background = color;
    }
    
    if (profileCompletionSection) {
        if (completionPercent < 100) {
            profileCompletionSection.style.display = 'block';
            
            if (missingFieldsEl && missingFields.length > 0) {
                missingFieldsEl.innerHTML = `
                    <div style="opacity: 0.9;">Missing fields:</div>
                    ${missingFields.map(field => `
                        <div style="display: flex; align-items: center; gap: 0.5rem;">
                            <i class="fas fa-circle" style="font-size: 6px;"></i>
                            <span>${field}</span>
                        </div>
                    `).join('')}
                `;
            }
        } else {
            profileCompletionSection.style.display = 'none';
        }
    }
    
    // Update profile page widget if exists (using same function from profile.js)
    if (typeof window.updateProfileCompletionWidgetProfile === 'function') {
        window.updateProfileCompletionWidgetProfile(profile);
    } else {
        // Fallback: update profile page widget directly
        const profileCompletionPercentEl = document.getElementById('profileCompletionPercent');
        const profileCompletionProgressEl = document.getElementById('profileCompletionProgress');
        const profileMissingFieldsEl = document.getElementById('profileMissingFields');
        const profileCompletionWidgetEl = document.getElementById('profileCompletionWidget');
        
        if (profileCompletionPercentEl) {
            profileCompletionPercentEl.textContent = completionPercent + '%';
            profileCompletionPercentEl.style.color = color;
        }
        
        if (profileCompletionProgressEl) {
            profileCompletionProgressEl.style.width = completionPercent + '%';
            profileCompletionProgressEl.style.background = color;
        }
        
        if (profileMissingFieldsEl) {
            if (completionPercent < 100 && missingFields.length > 0) {
                profileMissingFieldsEl.innerHTML = missingFields.map(field => `
                    <div style="display: flex; align-items: center; gap: 0.5rem; color: var(--text-secondary); font-size: 0.875rem;">
                        <i class="fas fa-circle" style="font-size: 6px;"></i>
                        <span>${field}</span>
                    </div>
                `).join('');
            } else if (completionPercent === 100) {
                // Replace with completion message
                if (profileCompletionWidgetEl) {
                    const completionSection = profileCompletionWidgetEl.querySelector('div[style*="margin-top: 1rem"]');
                    if (completionSection) {
                        completionSection.outerHTML = `
                            <div style="text-align: center; padding: 1rem; background: rgba(16, 185, 129, 0.1); border-radius: var(--radius-md); color: var(--success-color);">
                                <i class="fas fa-check-circle"></i> Profile Complete!
                            </div>
                        `;
                    }
                }
            }
        }
    }
}

