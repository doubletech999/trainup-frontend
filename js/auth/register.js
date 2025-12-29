// ===== TrainUp - Register Page JavaScript =====

let currentStep = 1;
let selectedUserType = null;
let companyProofFile = null;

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
    // Check if registration is enabled
    await checkRegistrationEnabled();
    
    const registerForm = document.getElementById('registerForm');
    
    // Handle form submission
    registerForm.addEventListener('submit', handleRegister);
    
    // Clear errors on input
    document.querySelectorAll('input, select, textarea').forEach(input => {
        input.addEventListener('input', () => {
            clearFieldError(input.id);
        });
        input.addEventListener('change', () => {
            clearFieldError(input.id);
        });
    });
    
    // Handle university change for students
    const universitySelect = document.getElementById('university');
    const facultySelect = document.getElementById('faculty');
    const facultyGroup = document.getElementById('facultyGroup');
    const majorSelect = document.getElementById('major');
    
    if (universitySelect && facultyGroup && facultySelect && majorSelect) {
        universitySelect.addEventListener('change', function() {
            handleUniversityChange(this.value);
        });
        
        facultySelect.addEventListener('change', function() {
            updateMajorOptions(this.value);
            clearFieldError('faculty');
            clearFieldError('major');
        });
    }
    
    // Handle university change for supervisors
    const supervisorUniversitySelect = document.getElementById('supervisorUniversity');
    const supervisorFacultyGroup = document.getElementById('supervisorFacultyGroup');
    const supervisorFacultySelect = document.getElementById('supervisorFaculty');
    
    if (supervisorUniversitySelect && supervisorFacultyGroup && supervisorFacultySelect) {
        supervisorUniversitySelect.addEventListener('change', function() {
            handleSupervisorUniversityChange(this.value);
        });
        
        supervisorFacultySelect.addEventListener('change', function() {
            updateSupervisorDepartmentOptions(this.value);
            clearFieldError('supervisorFaculty');
            clearFieldError('department');
        });
    }
    
    // Handle password strength validation in real-time
    const passwordInput = document.getElementById('password');
    if (passwordInput) {
        passwordInput.addEventListener('input', function() {
            updatePasswordRequirements(this.value);
            clearFieldError('password');
        });
    }
});

/**
 * Validate password strength
 * Password must contain:
 * - 8+ characters (more than 8 characters)
 * - At least one uppercase letter
 * - At least one lowercase letter
 * - At least one digit
 * - At least one special character
 */
function validatePasswordStrength(password) {
    if (!password) return false;
    
    // Check length (minimum 8 characters, no maximum)
    if (password.length < 8) {
        return false;
    }
    
    // Check for uppercase letter
    if (!/[A-Z]/.test(password)) {
        return false;
    }
    
    // Check for lowercase letter
    if (!/[a-z]/.test(password)) {
        return false;
    }
    
    // Check for digit
    if (!/[0-9]/.test(password)) {
        return false;
    }
    
    // Check for special character
    if (!/[!@#$%^&*()_+\-=\[\]{}|;:,.<>?]/.test(password)) {
        return false;
    }
    
    return true;
}

/**
 * Update password requirements UI in real-time
 */
function updatePasswordRequirements(password) {
    if (!password) {
        password = '';
    }
    
    // Check length (minimum 8 characters, no maximum)
    const lengthValid = password.length >= 8;
    updateRequirementItem('req-length', lengthValid);
    
    // Check uppercase
    const uppercaseValid = /[A-Z]/.test(password);
    updateRequirementItem('req-uppercase', uppercaseValid);
    
    // Check lowercase
    const lowercaseValid = /[a-z]/.test(password);
    updateRequirementItem('req-lowercase', lowercaseValid);
    
    // Check number
    const numberValid = /[0-9]/.test(password);
    updateRequirementItem('req-number', numberValid);
    
    // Check special character
    const specialValid = /[!@#$%^&*()_+\-=\[\]{}|;:,.<>?]/.test(password);
    updateRequirementItem('req-special', specialValid);
}

/**
 * Update individual requirement item UI
 */
function updateRequirementItem(itemId, isValid) {
    const item = document.getElementById(itemId);
    if (item) {
        if (isValid) {
            item.classList.add('valid');
        } else {
            item.classList.remove('valid');
        }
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
    
    clearFieldError('university');
    clearFieldError('faculty');
    clearFieldError('major');
    
    // Show faculty field for both universities
    if (university === 'Al-Quds University' || university === 'Al-Quds University (Bard College)') {
        // Show faculty group
        facultyGroup.style.display = 'block';
        facultySelect.required = true;
        
        // Update faculty options based on university
        updateFacultyOptions(university);
        
        // Show select for major
        majorSelect.style.display = 'block';
        majorSelect.disabled = true;
        majorSelect.required = false; // Don't require when disabled
        
        // Reset faculty and major
        facultySelect.value = '';
        majorSelect.innerHTML = '<option value="">Select Faculty first</option>';
    } else {
        // No university selected - hide both
        facultyGroup.style.display = 'none';
        facultySelect.required = false;
        facultySelect.value = '';
        majorSelect.style.display = 'none';
        majorSelect.required = false;
        majorSelect.disabled = true;
        majorSelect.innerHTML = '<option value="">Select Faculty first</option>';
    }
}

/**
 * Update faculty options based on selected university
 */
function updateFacultyOptions(university) {
    const facultySelect = document.getElementById('faculty');
    if (!facultySelect) return;
    
    // Clear existing options
    facultySelect.innerHTML = '';
    
    // Add default option
    const defaultOption = document.createElement('option');
    defaultOption.value = '';
    defaultOption.textContent = 'Select Faculty';
    facultySelect.appendChild(defaultOption);
    
    // Get faculties for selected university
    const faculties = facultiesByUniversity[university] || [];
    faculties.forEach(faculty => {
        const option = document.createElement('option');
        option.value = faculty;
        option.textContent = faculty;
        facultySelect.appendChild(option);
    });
}

/**
 * Handle supervisor university selection change
 */
function handleSupervisorUniversityChange(university) {
    const supervisorFacultyGroup = document.getElementById('supervisorFacultyGroup');
    const supervisorFacultySelect = document.getElementById('supervisorFaculty');
    const supervisorDepartmentGroup = document.getElementById('supervisorDepartmentGroup');
    const departmentSelect = document.getElementById('department');
    
    if (!supervisorFacultyGroup || !supervisorFacultySelect) return;
    
    clearFieldError('supervisorUniversity');
    clearFieldError('supervisorFaculty');
    clearFieldError('department');
    
    // Show faculty field for both universities
    if (university === 'Al-Quds University' || university === 'Al-Quds University (Bard College)') {
        // Show faculty group
        supervisorFacultyGroup.style.display = 'block';
        supervisorFacultySelect.required = true;
        
        // Update faculty options based on university
        updateSupervisorFacultyOptions(university);
        
        // Reset faculty and department
        supervisorFacultySelect.value = '';
        if (supervisorDepartmentGroup && departmentSelect) {
            supervisorDepartmentGroup.style.display = 'none';
            departmentSelect.innerHTML = '<option value="">Select Faculty first</option>';
            departmentSelect.required = false;
            departmentSelect.disabled = true;
        }
    } else {
        // No university selected - hide faculty and department
        supervisorFacultyGroup.style.display = 'none';
        supervisorFacultySelect.required = false;
        supervisorFacultySelect.value = '';
        if (supervisorDepartmentGroup && departmentSelect) {
            supervisorDepartmentGroup.style.display = 'none';
            departmentSelect.innerHTML = '<option value="">Select Faculty first</option>';
            departmentSelect.required = false;
            departmentSelect.disabled = true;
        }
    }
}

/**
 * Update supervisor faculty options based on selected university
 */
function updateSupervisorFacultyOptions(university) {
    const supervisorFacultySelect = document.getElementById('supervisorFaculty');
    if (!supervisorFacultySelect) return;
    
    // Clear existing options
    supervisorFacultySelect.innerHTML = '';
    
    // Add default option
    const defaultOption = document.createElement('option');
    defaultOption.value = '';
    defaultOption.textContent = 'Select Faculty';
    supervisorFacultySelect.appendChild(defaultOption);
    
    // Get faculties for selected university
    const faculties = facultiesByUniversity[university] || [];
    faculties.forEach(faculty => {
        const option = document.createElement('option');
        option.value = faculty;
        option.textContent = faculty;
        supervisorFacultySelect.appendChild(option);
    });
}

/**
 * Update supervisor department (majors) options based on selected faculty
 */
function updateSupervisorDepartmentOptions(faculty) {
    const departmentSelect = document.getElementById('department');
    const supervisorDepartmentGroup = document.getElementById('supervisorDepartmentGroup');
    
    if (!departmentSelect || !supervisorDepartmentGroup) return;
    
    // Clear existing options
    departmentSelect.innerHTML = '';
    
    if (!faculty || faculty === '') {
        departmentSelect.innerHTML = '<option value="">Select Faculty first</option>';
        supervisorDepartmentGroup.style.display = 'none';
        departmentSelect.required = false;
        departmentSelect.disabled = true;
        return;
    }
    
    // Show department group
    supervisorDepartmentGroup.style.display = 'block';
    departmentSelect.disabled = false;
    departmentSelect.required = true;
    
    // Get majors for selected faculty
    const majors = majorsByFaculty[faculty] || [];
    
    if (majors.length === 0) {
        departmentSelect.innerHTML = '<option value="">No majors available for this faculty</option>';
        departmentSelect.disabled = true;
        return;
    }
    
    departmentSelect.disabled = false;
    
    // Add majors as options
    majors.forEach(major => {
        const option = document.createElement('option');
        option.value = major;
        option.textContent = major;
        departmentSelect.appendChild(option);
    });
}

/**
 * Update major options based on selected faculty
 */
function updateMajorOptions(faculty) {
    const majorSelect = document.getElementById('major');
    if (!majorSelect) return;
    
    // Clear existing options
    majorSelect.innerHTML = '';
    
    if (!faculty || faculty === '') {
        majorSelect.innerHTML = '<option value="">Select Faculty first</option>';
        majorSelect.disabled = true;
        majorSelect.required = false; // Don't require when disabled
        return;
    }
    
    // Enable select
    majorSelect.disabled = false;
    majorSelect.required = true; // Require when enabled
    
    // Add default option
    const defaultOption = document.createElement('option');
    defaultOption.value = '';
    defaultOption.textContent = 'Select Major';
    majorSelect.appendChild(defaultOption);
    
    // Add majors for selected faculty
    const majors = majorsByFaculty[faculty] || [];
    majors.forEach(major => {
        const option = document.createElement('option');
        option.value = major;
        option.textContent = major;
        majorSelect.appendChild(option);
    });
}

/**
 * Select user type
 */
function selectUserType(userType) {
    selectedUserType = userType;
    document.getElementById('userType').value = userType;

    // Update UI - remove active from all cards
    document.querySelectorAll('.user-type-card').forEach(card => {
        card.classList.remove('active');
    });

    // Add active to the selected card based on data-type attribute
    const selectedCard = document.querySelector(`.user-type-card[data-type="${userType}"]`);
    if (selectedCard) {
        selectedCard.classList.add('active');
    }
    
    // Clear error if any
    clearFieldError('userType');

    // Auto advance to next step after a short delay
    setTimeout(() => {
        goToStep(2);
    }, 400);
}

/**
 * Go to specific step
 */
function goToStep(step) {
    // Validate current step before advancing
    if (step > currentStep) {
        if (currentStep === 1 && !validateStep1()) return;
        if (currentStep === 2 && !validateStep2()) return;
    }
    
    // Hide all steps
    document.querySelectorAll('.form-step').forEach(s => {
        s.style.display = 'none';
    });
    
    // Show target step
    document.getElementById(`step${step}`).style.display = 'block';
    currentStep = step;
    
    // Show appropriate profile section in step 3
    if (step === 3) {
        document.querySelectorAll('.profile-section').forEach(section => {
            section.classList.remove('active');
        });

        if (selectedUserType === 'STUDENT') {
            document.getElementById('studentProfile').classList.add('active');
            // Reset fields when entering step 3
            const universitySelect = document.getElementById('university');
            const facultyGroup = document.getElementById('facultyGroup');
            const facultySelect = document.getElementById('faculty');
            const majorSelect = document.getElementById('major');
            
            if (universitySelect && facultyGroup && facultySelect && majorSelect) {
                // Reset university selection
                universitySelect.value = '';
                // Hide faculty group initially
                facultyGroup.style.display = 'none';
                facultySelect.required = false;
                facultySelect.value = '';
                // Reset major field
                majorSelect.innerHTML = '<option value="">Select Faculty first</option>';
                majorSelect.disabled = true;
                majorSelect.style.display = 'block';
                majorSelect.required = false;
            }
        } else if (selectedUserType === 'COMPANY') {
            document.getElementById('companyProfile').classList.add('active');
        } else if (selectedUserType === 'SUPERVISOR') {
            document.getElementById('supervisorProfile').classList.add('active');
            // Reset supervisor fields when entering step 3
            const supervisorUniversitySelect = document.getElementById('supervisorUniversity');
            const supervisorFacultyGroup = document.getElementById('supervisorFacultyGroup');
            const supervisorFacultySelect = document.getElementById('supervisorFaculty');
            
            if (supervisorUniversitySelect && supervisorFacultyGroup && supervisorFacultySelect) {
                // Reset university selection
                supervisorUniversitySelect.value = '';
                // Hide faculty group initially
                supervisorFacultyGroup.style.display = 'none';
                supervisorFacultySelect.required = false;
                supervisorFacultySelect.value = '';
                // Hide department group
                const supervisorDepartmentGroup = document.getElementById('supervisorDepartmentGroup');
                const departmentSelect = document.getElementById('department');
                if (supervisorDepartmentGroup && departmentSelect) {
                    supervisorDepartmentGroup.style.display = 'none';
                    departmentSelect.innerHTML = '<option value="">Select Faculty first</option>';
                    departmentSelect.required = false;
                    departmentSelect.disabled = true;
                }
            }
        }
    }
}

/**
 * Validate step 1
 */
function validateStep1() {
    if (!selectedUserType) {
        showFieldError('userType', 'Please select your user type');
        showAlert('Please select your user type to continue.', 'error');
        return false;
    }
    return true;
}

/**
 * Validate step 2
 */
function validateStep2() {
    clearAllErrors();
    let isValid = true;
    
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    
    // Email validation
    if (!email) {
        showFieldError('email', 'Email is required');
        isValid = false;
    } else {
        // Basic email format validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (typeof validateEmail === 'function' && !validateEmail(email)) {
            showFieldError('email', 'Please enter a valid email address');
            isValid = false;
        } else if (typeof validateEmail !== 'function' && !emailRegex.test(email)) {
            showFieldError('email', 'Please enter a valid email address');
            isValid = false;
        } else {
            // Domain-specific validation based on user type
            const emailLower = email.toLowerCase();
            
            if (selectedUserType === 'STUDENT') {
                if (!emailLower.endsWith('@students.alquds.edu')) {
                    showFieldError('email', 'Student accounts must use an email ending with @students.alquds.edu');
                    isValid = false;
                }
            } else if (selectedUserType === 'SUPERVISOR') {
                if (!emailLower.endsWith('@staff.alquds.edu')) {
                    showFieldError('email', 'Supervisor accounts must use an email ending with @staff.alquds.edu');
                    isValid = false;
                }
            }
            // COMPANY type can use any email domain - no validation needed
        }
    }
    
    if (!password) {
        showFieldError('password', 'Password is required');
        isValid = false;
    } else if (password.length < 8) {
        showFieldError('password', 'Password must be at least 8 characters (8+ characters)');
        isValid = false;
    } else if (!validatePasswordStrength(password)) {
        showFieldError('password', 'Password does not meet strength requirements. Must contain uppercase, lowercase, number, and special character');
        isValid = false;
    }
    
    if (!confirmPassword) {
        showFieldError('confirmPassword', 'Please confirm your password');
        isValid = false;
    } else if (password !== confirmPassword) {
        showFieldError('confirmPassword', 'Passwords do not match');
        isValid = false;
    }
    
    if (!isValid) {
        showAlert('Please fill in all required fields correctly before proceeding.', 'error');
    }
    
    return isValid;
}

/**
 * Handle registration
 */
async function handleRegister(event) {
    event.preventDefault();
    
    // Clear previous errors
    clearAllErrors();
    hideAlert();
    
    // Remove required from disabled/hidden fields to prevent browser validation errors
    const allInputs = document.querySelectorAll('#registerForm input, #registerForm select');
    allInputs.forEach(input => {
        // Skip hidden inputs
        if (input.type === 'hidden') return;
        
        // Remove required from disabled fields
        if (input.disabled) {
            input.removeAttribute('required');
        }
        
        // Remove required from hidden fields (check if parent is hidden)
        const parent = input.closest('.form-step, .profile-section');
        if (parent && parent.style.display === 'none') {
            input.removeAttribute('required');
        }
    });
    
    // Validate all steps
    if (!validateStep1()) {
        goToStep(1);
        return;
    }
    
    if (!validateStep2()) {
        goToStep(2);
        return;
    }
    
    // Get form data
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    
    // Log email for debugging
    console.log('Email from form:', email);
    console.log('User type:', selectedUserType);
    console.log('Email length:', email.length);
    if (selectedUserType === 'STUDENT') {
        console.log('Email ends with @students.alquds.edu:', email.toLowerCase().endsWith('@students.alquds.edu'));
    } else if (selectedUserType === 'SUPERVISOR') {
        console.log('Email ends with @staff.alquds.edu:', email.toLowerCase().endsWith('@staff.alquds.edu'));
    } else if (selectedUserType === 'COMPANY') {
        console.log('Company email validation: Any email domain is allowed');
    }
    
    // Log email for debugging
    console.log('Email from form:', email);
    console.log('Email length:', email.length);
    console.log('Email ends with @students.alquds.edu:', email.toLowerCase().endsWith('@students.alquds.edu'));
    console.log('Email bytes:', Array.from(email).map(c => c.charCodeAt(0)));
    
    let registerData = {
        email: email,
        password: password,
        userType: selectedUserType
    };
    
    // Add profile data based on user type
    if (selectedUserType === 'STUDENT') {
        const firstName = document.getElementById('firstName').value.trim();
        const lastName = document.getElementById('lastName').value.trim();
        const studentId = document.getElementById('studentId').value.trim();
        const university = document.getElementById('university').value;
        const facultySelect = document.getElementById('faculty');
        const faculty = facultySelect ? facultySelect.value : '';
        const majorSelect = document.getElementById('major');
        const major = majorSelect ? majorSelect.value : '';
        
        // Validate required fields
        let isValid = true;
        
        if (!firstName) {
            showFieldError('firstName', 'First name is required');
            isValid = false;
        }
        if (!lastName) {
            showFieldError('lastName', 'Last name is required');
            isValid = false;
        }
        if (!studentId) {
            showFieldError('studentId', 'Student ID is required');
            isValid = false;
        }
        if (!university || university === '') {
            showFieldError('university', 'University is required');
            isValid = false;
        }
        
        // Faculty and Major are required for both universities
        if (university === 'Al-Quds University' || university === 'Al-Quds University (Bard College)') {
            if (!faculty || faculty === '') {
                showFieldError('faculty', 'Faculty is required');
                isValid = false;
            }
            if (!major || major === '') {
                showFieldError('major', 'Major is required');
                isValid = false;
            }
        }
        
        if (!isValid) {
            showAlert('Please fill in all required student profile fields before creating your account.', 'error');
            return;
        }
        
        const studentProfile = {
            firstName: firstName,
            lastName: lastName,
            studentId: studentId,
            university: university,
            major: major || '', // Ensure major is not null
            yearOfStudy: parseInt(document.getElementById('yearOfStudy').value) || null,
            grade: document.getElementById('grade').value ? parseFloat(document.getElementById('grade').value) : null,
            phoneNumber: document.getElementById('studentPhone').value.trim() || null
        };
        
        // Add faculty for both universities
        if ((university === 'Al-Quds University' || university === 'Al-Quds University (Bard College)') && faculty) {
            studentProfile.faculty = faculty;
        }
        
        // Log the data being sent for debugging
        console.log('Student profile data:', studentProfile);
        console.log('Full registration data:', registerData);
        
        registerData.studentProfile = studentProfile;
        
    } else if (selectedUserType === 'COMPANY') {
        const companyName = document.getElementById('companyName').value.trim();
        const industry = document.getElementById('industry').value;
        const location = document.getElementById('companyLocation').value.trim();
        
        // Validate required fields
        let isValid = true;
        
        if (!companyName) {
            showFieldError('companyName', 'Company name is required');
            isValid = false;
        }
        if (!industry) {
            showFieldError('industry', 'Industry is required');
            isValid = false;
        }
        if (!location) {
            showFieldError('companyLocation', 'Location is required');
            isValid = false;
        }
        if (!companyProofFile) {
            showFieldError('companyProof', 'Company verification document is required');
            isValid = false;
        }
        
        if (!isValid) {
            showAlert('Please fill in all required company profile fields and upload the verification document before creating your account.', 'error');
            return;
        }
        
        registerData.companyProfile = {
            companyName: companyName,
            industry: industry,
            companySize: document.getElementById('companySize').value || null,
            location: location,
            phoneNumber: document.getElementById('companyPhone').value.trim() || null,
            website: document.getElementById('website').value.trim() || null,
            description: document.getElementById('description').value.trim() || null
        };
        
        // Log the data being sent for debugging
        console.log('Company profile data:', registerData.companyProfile);
        console.log('Full registration data:', registerData);

    } else if (selectedUserType === 'SUPERVISOR') {
        const firstName = document.getElementById('supervisorFirstName').value.trim();
        const lastName = document.getElementById('supervisorLastName').value.trim();
        const employeeId = document.getElementById('employeeId').value.trim();
        const university = document.getElementById('supervisorUniversity').value;
        const supervisorFacultySelect = document.getElementById('supervisorFaculty');
        const faculty = supervisorFacultySelect ? supervisorFacultySelect.value : '';
        const departmentSelect = document.getElementById('department');
        const departments = departmentSelect ? Array.from(departmentSelect.selectedOptions).map(option => option.value).filter(val => val !== '') : [];
        const position = document.getElementById('position').value.trim();
        const phoneNumber = document.getElementById('supervisorPhone').value.trim();

        // Validate required fields
        let isValid = true;

        if (!firstName) {
            showFieldError('supervisorFirstName', 'First name is required');
            isValid = false;
        }
        if (!lastName) {
            showFieldError('supervisorLastName', 'Last name is required');
            isValid = false;
        }
        if (!employeeId) {
            showFieldError('employeeId', 'Employee ID is required');
            isValid = false;
        }
        if (!university || university === '') {
            showFieldError('supervisorUniversity', 'University is required');
            isValid = false;
        }
        
        // Faculty and Department (Majors) are required for both universities
        if (university === 'Al-Quds University' || university === 'Al-Quds University (Bard College)') {
            if (!faculty || faculty === '') {
                showFieldError('supervisorFaculty', 'Faculty is required');
                isValid = false;
            }
            
            // Get selected departments (majors) from multiple select
            const departmentSelect = document.getElementById('department');
            const selectedDepartments = departmentSelect ? Array.from(departmentSelect.selectedOptions).map(option => option.value).filter(val => val !== '') : [];
            
            if (selectedDepartments.length === 0) {
                showFieldError('department', 'Please select at least one major (department) you supervise');
                isValid = false;
            }
        }
        if (!position) {
            showFieldError('position', 'Position/Title is required');
            isValid = false;
        }
        if (!phoneNumber) {
            showFieldError('supervisorPhone', 'Phone number is required');
            isValid = false;
        }

        if (!isValid) {
            showAlert('Please fill in all required supervisor profile fields before creating your account.', 'error');
            return;
        }

        registerData.supervisorProfile = {
            firstName: firstName,
            lastName: lastName,
            universityName: university, // Backend expects universityName, not university
            departments: departments.length > 0 ? departments : null, // Array of selected majors
            position: position,
            phoneNumber: phoneNumber
        };
        
        // Add faculty for both universities
        if ((university === 'Al-Quds University' || university === 'Al-Quds University (Bard College)') && faculty) {
            registerData.supervisorProfile.faculty = faculty;
        }
        
        // Note: employeeId and officeLocation are not part of SupervisorProfileData in backend
        // They can be added later if needed
        
        // Log the data being sent for debugging
        console.log('Supervisor profile data:', registerData.supervisorProfile);
        console.log('Full registration data:', registerData);
    }

    // Show loading state
    setButtonLoading('registerBtn', true, 'Create Account');
    
    try {
        // If company, upload proof document first
        if (selectedUserType === 'COMPANY' && companyProofFile) {
            try {
                showAlert('Uploading company verification document...', 'info');
                const formData = new FormData();
                formData.append('file', companyProofFile);
                
                const uploadResponse = await apiRequest(API_ENDPOINTS.FILES.UPLOAD_COMPANY_PROOF, {
                    method: 'POST',
                    body: formData,
                    headers: {} // Let browser set Content-Type for FormData
                });
                
                if (uploadResponse.success && uploadResponse.data) {
                    const proofDocumentUrl = uploadResponse.data.fileUrl || uploadResponse.data.url;
                    if (proofDocumentUrl) {
                        registerData.companyProfile.verificationDocument = proofDocumentUrl;
                        showAlert('Verification document uploaded successfully!', 'success');
                    }
                } else {
                    throw new Error(uploadResponse.message || 'Failed to upload verification document');
                }
            } catch (uploadError) {
                console.error('Error uploading proof document:', uploadError);
                setButtonLoading('registerBtn', false, 'Create Account');
                showAlert('Failed to upload verification document: ' + (uploadError.message || 'Unknown error'), 'error');
                return;
            }
        }
        
        // Make registration request
        console.log('Sending registration request:', {
            endpoint: API_ENDPOINTS.AUTH.REGISTER,
            userType: registerData.userType,
            email: registerData.email,
            hasProfile: !!registerData.studentProfile || !!registerData.companyProfile || !!registerData.supervisorProfile,
            profileData: registerData.studentProfile || registerData.companyProfile || registerData.supervisorProfile
        });
        
        const response = await apiRequest(API_ENDPOINTS.AUTH.REGISTER, {
            method: 'POST',
            body: JSON.stringify(registerData),
        });
        
        console.log('Registration response:', response);
        console.log('Response type:', typeof response);
        console.log('Response keys:', Object.keys(response || {}));
        
        // Reset button loading state
        setButtonLoading('registerBtn', false, 'Create Account');
        
        // Check if response is successful (handle both response.success and response.data)
        const isSuccess = response && (response.success === true || response.status === 201 || (response.data && !response.errorCode));
        
        // Save user type before resetting
        const userType = selectedUserType;
        
        if (isSuccess) {
            // Show different messages based on user type
            let successMessage = 'Registration successful! Please check your email to verify your account before logging in.';
            
            if (userType === 'COMPANY') {
                successMessage = '✅ Registration successful! Please check your email (' + registerData.email + ') to verify your account. ' +
                    'Your company registration is pending verification by our academic supervisors. ' +
                    'You will receive an email notification once your account is verified. ' +
                    'You will be redirected to the login page in a few seconds...';
            } else if (userType === 'SUPERVISOR') {
                successMessage = '✅ Registration successful! Please check your email (' + registerData.email + ') to verify your account. ' +
                    'Your supervisor registration is pending review by administrators. ' +
                    'You will be redirected to the login page in a few seconds...';
            } else {
                successMessage = '✅ Registration successful! Please check your email (' + registerData.email + ') to verify your account before logging in. ' +
                    'You will be redirected to the login page in a few seconds...';
            }
            
            // Show success message prominently
            console.log('Showing success message:', successMessage);
            showAlert(successMessage, 'success');
            
            // Force alert to be visible
            const alertElement = document.getElementById('alertMessage');
            if (alertElement) {
                alertElement.style.display = 'flex';
                alertElement.style.opacity = '1';
                alertElement.style.visibility = 'visible';
                alertElement.style.zIndex = '9999';
                console.log('Alert element found and displayed');
            } else {
                console.error('Alert element not found!');
            }
            
            // Scroll to top to ensure message is visible
            window.scrollTo({ top: 0, behavior: 'smooth' });
            
            // Reset form and return to first step
            document.getElementById('registerForm').reset();
            currentStep = 1;
            selectedUserType = null;
            companyProofFile = null;
            document.querySelectorAll('.user-type-card').forEach(card => card.classList.remove('active'));
            goToStep(1);
            
            // Redirect after showing message (5 seconds to ensure user reads the message)
            console.log('Setting redirect timeout...');
            setTimeout(() => {
                console.log('Redirecting to login page...');
                window.location.href = 'login.html';
            }, 5000);
            
        } else {
            showAlert(response.message || 'Registration failed. Please try again.', 'error');
        }
        
    } catch (error) {
        console.error('Registration error:', error);
        console.error('Error details:', {
            status: error.status,
            message: error.message,
            errorCode: error.errorCode || (error.data && error.data.errorCode),
            data: error.data
        });
        
        // Use global error handler
        if (typeof handleError === 'function') {
            // For supervisor registration, don't show file upload errors
            const errorCode = error.errorCode || (error.data && error.data.errorCode);
            if (selectedUserType === 'SUPERVISOR' && errorCode === 'FILE_UPLOAD_FAILED') {
                // Show a more appropriate error message for supervisor
                showAlert(error.data && error.data.message ? error.data.message : 'Registration failed. Please check your information and try again.', 'error');
            } else {
                handleError(error, {
                    showAlert: true,
                    logError: true
                });
            }
            
            // Check for validation errors
            const validationErrors = getValidationErrors(error);
            console.log('Validation errors extracted:', validationErrors);
            if (Object.keys(validationErrors).length > 0) {
                showValidationErrors(validationErrors, 'registerForm');
            }
        } else {
            // Fallback to old error handling
            let errorMessage = 'An error occurred. Please try again.';
            
            // Check for network errors
            if (!error.status || error.status === 0) {
                if (error.message && error.message.includes('Failed to fetch')) {
                    errorMessage = 'Cannot connect to server. Please ensure the backend server is running on http://localhost:8080';
                } else {
                    errorMessage = 'Network error. Please check your connection and try again.';
                }
            } else if (error.status === HTTP_STATUS.CONFLICT) {
                errorMessage = 'This email is already registered. Please login instead.';
            } else if (error.data && error.data.message) {
                errorMessage = error.data.message;
            } else if (error.message) {
                errorMessage = error.message;
            }
            
            showAlert(errorMessage, 'error');
        }
        
    } finally {
        setButtonLoading('registerBtn', false, 'Create Account');
    }
}

/**
 * Handle company proof file selection
 */
function handleCompanyProofFileSelect(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    // Validate file type
    const allowedTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'image/jpeg', 'image/jpg', 'image/png'];
    if (!allowedTypes.includes(file.type)) {
        showFieldError('companyProof', 'Invalid file type. Please upload PDF, DOC, DOCX, JPG, or PNG files only.');
        event.target.value = '';
        return;
    }
    
    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
        showFieldError('companyProof', 'File size exceeds 5MB limit. Please upload a smaller file.');
        event.target.value = '';
        return;
    }
    
    companyProofFile = file;
    clearFieldError('companyProof');
    
    // Update UI
    const uploadArea = document.getElementById('companyProofUploadArea');
    const fileStatus = document.getElementById('companyProofFileStatus');
    const fileName = document.getElementById('companyProofFileName');
    
    if (uploadArea) {
        uploadArea.style.borderColor = 'var(--success-color)';
        uploadArea.style.display = 'none';
    }
    
    if (fileStatus && fileName) {
        fileStatus.style.display = 'block';
        fileName.textContent = file.name;
    }
}

/**
 * Clear company proof file
 */
function clearCompanyProofFile() {
    companyProofFile = null;
    const fileInput = document.getElementById('companyProofFile');
    const uploadArea = document.getElementById('companyProofUploadArea');
    const fileStatus = document.getElementById('companyProofFileStatus');
    
    if (fileInput) fileInput.value = '';
    if (uploadArea) {
        uploadArea.style.display = 'block';
        uploadArea.style.borderColor = 'var(--border-color)';
    }
    if (fileStatus) fileStatus.style.display = 'none';
    clearFieldError('companyProof');
}

/**
 * Check if registration is enabled
 */
async function checkRegistrationEnabled() {
    try {
        const response = await fetch(`${API_CONFIG.BASE_URL}/dashboard/registration-status`);
        const data = await response.json();
        
        if (data.success && data.data) {
            const isEnabled = data.data.registrationEnabled !== false; // Default to true if not set
            
            if (!isEnabled) {
                // Registration is disabled - show message and hide form
                const registerForm = document.getElementById('registerForm');
                if (registerForm) {
                    registerForm.style.display = 'none';
                }
                
                const alertDiv = document.createElement('div');
                alertDiv.className = 'alert alert-warning';
                alertDiv.style.cssText = 'margin: 2rem auto; max-width: 600px; text-align: center; padding: 2rem;';
                alertDiv.innerHTML = `
                    <h2 style="margin-bottom: 1rem;">
                        <i class="fas fa-exclamation-triangle"></i>
                        Registration Currently Disabled
                    </h2>
                    <p style="margin-bottom: 1.5rem; font-size: 1.1rem;">
                        User registration is currently disabled. Please contact the administrator for assistance.
                    </p>
                    <a href="login.html" class="btn btn-primary" style="text-decoration: none;">
                        <i class="fas fa-arrow-left"></i>
                        Back to Login
                    </a>
                `;
                
                const container = document.querySelector('.auth-form-container') || document.body;
                container.insertBefore(alertDiv, container.firstChild);
                
                return false;
            }
        }
        return true;
    } catch (error) {
        console.error('Error checking registration status:', error);
        // If we can't check, allow registration to avoid blocking users
        return true;
    }
}
