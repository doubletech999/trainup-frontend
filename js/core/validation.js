// ===== TrainUp - Form Validation Utility =====

/**
 * Validation Utility
 * Provides client-side validation for forms
 */

/**
 * Validation Rules
 */
const VALIDATION_RULES = {
    // Email validation
    email: {
        pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
        message: 'Please enter a valid email address'
    },
    
    // Password validation (min 8 chars, at least one letter and one number)
    password: {
        pattern: /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d@$!%*#?&]{8,}$/,
        message: 'Password must be at least 8 characters and contain at least one letter and one number'
    },
    
    // Strong password (min 8 chars, uppercase, lowercase, number, special char)
    strongPassword: {
        pattern: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/,
        message: 'Password must be at least 8 characters and contain uppercase, lowercase, number, and special character'
    },
    
    // Phone number (international format)
    phone: {
        pattern: /^\+?[1-9]\d{1,14}$/,
        message: 'Please enter a valid phone number'
    },
    
    // URL validation
    url: {
        pattern: /^(https?:\/\/)?([\da-z\.-]+)\.([a-z\.]{2,6})([\/\w \.-]*)*\/?$/,
        message: 'Please enter a valid URL'
    },
    
    // Date (YYYY-MM-DD)
    date: {
        pattern: /^\d{4}-\d{2}-\d{2}$/,
        message: 'Please enter a valid date (YYYY-MM-DD)'
    },
    
    // Positive integer
    positiveInteger: {
        pattern: /^[1-9]\d*$/,
        message: 'Please enter a positive number'
    },
    
    // Non-negative integer
    nonNegativeInteger: {
        pattern: /^\d+$/,
        message: 'Please enter a non-negative number'
    }
};

/**
 * Validate email address
 * @param {string} email - Email to validate
 * @returns {Object} { valid: boolean, message: string }
 */
function validateEmail(email) {
    if (!email || email.trim() === '') {
        return { valid: false, message: 'Email is required' };
    }
    
    if (!VALIDATION_RULES.email.pattern.test(email)) {
        return { valid: false, message: VALIDATION_RULES.email.message };
    }
    
    return { valid: true, message: '' };
}

/**
 * Validate password
 * @param {string} password - Password to validate
 * @param {boolean} strong - Whether to use strong password rules
 * @returns {Object} { valid: boolean, message: string }
 */
function validatePassword(password, strong = false) {
    if (!password || password.trim() === '') {
        return { valid: false, message: 'Password is required' };
    }
    
    if (password.length < 8) {
        return { valid: false, message: 'Password must be at least 8 characters' };
    }
    
    const rule = strong ? VALIDATION_RULES.strongPassword : VALIDATION_RULES.password;
    
    if (!rule.pattern.test(password)) {
        return { valid: false, message: rule.message };
    }
    
    return { valid: true, message: '' };
}

/**
 * Validate required field
 * @param {string} value - Value to validate
 * @param {string} fieldName - Field name for error message
 * @returns {Object} { valid: boolean, message: string }
 */
function validateRequired(value, fieldName = 'This field') {
    if (value === null || value === undefined || value === '' || (typeof value === 'string' && value.trim() === '')) {
        return { valid: false, message: `${fieldName} is required` };
    }
    
    return { valid: true, message: '' };
}

/**
 * Validate length
 * @param {string} value - Value to validate
 * @param {number} min - Minimum length
 * @param {number} max - Maximum length
 * @param {string} fieldName - Field name for error message
 * @returns {Object} { valid: boolean, message: string }
 */
function validateLength(value, min, max, fieldName = 'This field') {
    if (value === null || value === undefined) {
        return { valid: false, message: `${fieldName} is required` };
    }
    
    const length = typeof value === 'string' ? value.length : String(value).length;
    
    if (min !== null && length < min) {
        return { valid: false, message: `${fieldName} must be at least ${min} characters` };
    }
    
    if (max !== null && length > max) {
        return { valid: false, message: `${fieldName} must be at most ${max} characters` };
    }
    
    return { valid: true, message: '' };
}

/**
 * Validate pattern
 * @param {string} value - Value to validate
 * @param {RegExp} pattern - Pattern to match
 * @param {string} message - Error message
 * @returns {Object} { valid: boolean, message: string }
 */
function validatePattern(value, pattern, message) {
    if (!value || value.trim() === '') {
        return { valid: false, message: 'This field is required' };
    }
    
    if (!pattern.test(value)) {
        return { valid: false, message: message || 'Invalid format' };
    }
    
    return { valid: true, message: '' };
}

/**
 * Validate date range
 * @param {string} startDate - Start date
 * @param {string} endDate - End date
 * @returns {Object} { valid: boolean, message: string }
 */
function validateDateRange(startDate, endDate) {
    if (!startDate || !endDate) {
        return { valid: false, message: 'Both start and end dates are required' };
    }
    
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
        return { valid: false, message: 'Invalid date format' };
    }
    
    if (end < start) {
        return { valid: false, message: 'End date must be after start date' };
    }
    
    return { valid: true, message: '' };
}

/**
 * Validate file
 * @param {File} file - File to validate
 * @param {Array<string>} allowedTypes - Allowed MIME types
 * @param {number} maxSize - Maximum file size in bytes
 * @returns {Object} { valid: boolean, message: string }
 */
function validateFile(file, allowedTypes = [], maxSize = 5 * 1024 * 1024) { // Default 5MB
    if (!file) {
        return { valid: false, message: 'File is required' };
    }
    
    if (allowedTypes.length > 0 && !allowedTypes.includes(file.type)) {
        return { valid: false, message: `File type not allowed. Allowed types: ${allowedTypes.join(', ')}` };
    }
    
    if (file.size > maxSize) {
        const maxSizeMB = (maxSize / (1024 * 1024)).toFixed(2);
        return { valid: false, message: `File size exceeds maximum allowed size of ${maxSizeMB}MB` };
    }
    
    return { valid: true, message: '' };
}

/**
 * Show field error
 * @param {string} fieldId - Field ID
 * @param {string} message - Error message
 */
function showFieldError(fieldId, message) {
    const field = document.getElementById(fieldId) || document.querySelector(`[name="${fieldId}"]`);
    if (field) {
        field.classList.add('error');
        
        const errorElement = document.getElementById(`${fieldId}Error`) ||
                            field.parentElement.querySelector('.error-message');
        
        if (errorElement) {
            errorElement.textContent = message;
            errorElement.style.display = 'block';
        }
    }
}

/**
 * Clear field error
 * @param {string} fieldId - Field ID
 */
function clearFieldError(fieldId) {
    const field = document.getElementById(fieldId) || document.querySelector(`[name="${fieldId}"]`);
    if (field) {
        field.classList.remove('error');
        
        const errorElement = document.getElementById(`${fieldId}Error`) ||
                            field.parentElement.querySelector('.error-message');
        
        if (errorElement) {
            errorElement.textContent = '';
            errorElement.style.display = 'none';
        }
    }
}

/**
 * Validate form field
 * @param {HTMLElement} field - Form field element
 * @param {Object} rules - Validation rules
 * @returns {Object} { valid: boolean, message: string }
 */
function validateField(field, rules = {}) {
    const value = field.value;
    const fieldName = field.getAttribute('name') || field.id || 'This field';
    
    // Required validation
    if (rules.required) {
        const requiredResult = validateRequired(value, fieldName);
        if (!requiredResult.valid) {
            return requiredResult;
        }
    }
    
    // Skip other validations if field is empty and not required
    if (!value || value.trim() === '') {
        return { valid: true, message: '' };
    }
    
    // Email validation
    if (rules.email) {
        const emailResult = validateEmail(value);
        if (!emailResult.valid) {
            return emailResult;
        }
    }
    
    // Password validation
    if (rules.password) {
        const passwordResult = validatePassword(value, rules.strongPassword);
        if (!passwordResult.valid) {
            return passwordResult;
        }
    }
    
    // Length validation
    if (rules.minLength || rules.maxLength) {
        const lengthResult = validateLength(value, rules.minLength || null, rules.maxLength || null, fieldName);
        if (!lengthResult.valid) {
            return lengthResult;
        }
    }
    
    // Pattern validation
    if (rules.pattern) {
        const patternResult = validatePattern(value, rules.pattern, rules.patternMessage);
        if (!patternResult.valid) {
            return patternResult;
        }
    }
    
    // Custom validation function
    if (rules.custom && typeof rules.custom === 'function') {
        const customResult = rules.custom(value, field);
        if (!customResult.valid) {
            return customResult;
        }
    }
    
    return { valid: true, message: '' };
}

/**
 * Validate entire form
 * @param {string|HTMLElement} formId - Form ID or form element
 * @param {Object} validationRules - Validation rules object { fieldName: rules }
 * @returns {Object} { valid: boolean, errors: Object }
 */
function validateForm(formId, validationRules = {}) {
    const form = typeof formId === 'string' ? document.getElementById(formId) : formId;
    if (!form) {
        return { valid: false, errors: { form: 'Form not found' } };
    }
    
    const errors = {};
    let isValid = true;
    
    // Validate each field with rules
    Object.keys(validationRules).forEach(fieldName => {
        const field = form.querySelector(`[name="${fieldName}"]`) || 
                     form.querySelector(`#${fieldName}`);
        
        if (field) {
            const result = validateField(field, validationRules[fieldName]);
            if (!result.valid) {
                errors[fieldName] = result.message;
                isValid = false;
            }
        }
    });
    
    // Also validate fields with HTML5 required attribute
    const requiredFields = form.querySelectorAll('[required]');
    requiredFields.forEach(field => {
        const fieldName = field.getAttribute('name') || field.id;
        if (!fieldName || validationRules[fieldName]) {
            return; // Already validated
        }
        
        const result = validateRequired(field.value, fieldName);
        if (!result.valid) {
            errors[fieldName] = result.message;
            isValid = false;
        }
    });
    
    return { valid: isValid, errors };
}

// Export functions
if (typeof window !== 'undefined') {
    window.VALIDATION_RULES = VALIDATION_RULES;
    window.validateEmail = validateEmail;
    window.validatePassword = validatePassword;
    window.validateRequired = validateRequired;
    window.validateLength = validateLength;
    window.validatePattern = validatePattern;
    window.validateDateRange = validateDateRange;
    window.validateFile = validateFile;
    window.showFieldError = showFieldError;
    window.clearFieldError = clearFieldError;
    window.validateField = validateField;
    window.validateForm = validateForm;
}

