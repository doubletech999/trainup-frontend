// ===== TrainUp - Global Error Handler =====

/**
 * Error Handler Utility
 * Provides centralized error handling with user-friendly messages
 */

// Error Code Mappings (from Backend ErrorCode enum)
const ERROR_CODES = {
    // Validation Errors (400)
    VALIDATION_ERROR: 'VALIDATION_ERROR',
    INVALID_INPUT: 'INVALID_INPUT',
    
    // Authentication Errors (401)
    UNAUTHORIZED: 'UNAUTHORIZED',
    INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
    TOKEN_EXPIRED: 'TOKEN_EXPIRED',
    TOKEN_INVALID: 'TOKEN_INVALID',
    
    // Authorization Errors (403)
    ACCESS_DENIED: 'ACCESS_DENIED',
    FORBIDDEN_OPERATION: 'FORBIDDEN_OPERATION',
    
    // Resource Errors (404)
    RESOURCE_NOT_FOUND: 'RESOURCE_NOT_FOUND',
    USER_NOT_FOUND: 'USER_NOT_FOUND',
    INTERNSHIP_NOT_FOUND: 'INTERNSHIP_NOT_FOUND',
    APPLICATION_NOT_FOUND: 'APPLICATION_NOT_FOUND',
    
    // Conflict Errors (409)
    DUPLICATE_RESOURCE: 'DUPLICATE_RESOURCE',
    DUPLICATE_EMAIL: 'DUPLICATE_EMAIL',
    DUPLICATE_APPLICATION: 'DUPLICATE_APPLICATION',
    
    // Business Logic Errors (400)
    ILLEGAL_ARGUMENT: 'ILLEGAL_ARGUMENT',
    ILLEGAL_STATE: 'ILLEGAL_STATE',
    OPERATION_NOT_ALLOWED: 'OPERATION_NOT_ALLOWED',
    
    // Server Errors (500)
    INTERNAL_ERROR: 'INTERNAL_ERROR',
    DATABASE_ERROR: 'DATABASE_ERROR',
    EXTERNAL_SERVICE_ERROR: 'EXTERNAL_SERVICE_ERROR',
    
    // File Upload Errors (400)
    FILE_TOO_LARGE: 'FILE_TOO_LARGE',
    INVALID_FILE_TYPE: 'INVALID_FILE_TYPE',
    FILE_UPLOAD_FAILED: 'FILE_UPLOAD_FAILED',
    
    // Rate Limiting (429)
    RATE_LIMIT_EXCEEDED: 'RATE_LIMIT_EXCEEDED'
};

/**
 * User-friendly error messages
 */
const ERROR_MESSAGES = {
    [ERROR_CODES.VALIDATION_ERROR]: 'Please check your input and try again.',
    [ERROR_CODES.INVALID_INPUT]: 'Invalid input provided. Please check your data.',
    
    [ERROR_CODES.UNAUTHORIZED]: 'You are not authorized to access this resource.',
    [ERROR_CODES.INVALID_CREDENTIALS]: 'Invalid email or password. Please check your credentials and try again.',
    [ERROR_CODES.TOKEN_EXPIRED]: 'Your session has expired. Please login again.',
    [ERROR_CODES.TOKEN_INVALID]: 'Invalid session. Please login again.',
    
    [ERROR_CODES.ACCESS_DENIED]: 'You do not have permission to perform this action.',
    [ERROR_CODES.FORBIDDEN_OPERATION]: 'This operation is not allowed.',
    
    [ERROR_CODES.RESOURCE_NOT_FOUND]: 'The requested resource was not found.',
    [ERROR_CODES.USER_NOT_FOUND]: 'User not found.',
    [ERROR_CODES.INTERNSHIP_NOT_FOUND]: 'Internship not found.',
    [ERROR_CODES.APPLICATION_NOT_FOUND]: 'Application not found.',
    
    [ERROR_CODES.DUPLICATE_RESOURCE]: 'This resource already exists.',
    [ERROR_CODES.DUPLICATE_EMAIL]: 'This email is already registered. Please use a different email or login.',
    [ERROR_CODES.DUPLICATE_APPLICATION]: 'You have already applied to this internship.',
    
    [ERROR_CODES.ILLEGAL_ARGUMENT]: 'Invalid data provided. Please check your input.',
    [ERROR_CODES.ILLEGAL_STATE]: 'This operation cannot be performed at this time.',
    [ERROR_CODES.OPERATION_NOT_ALLOWED]: 'This operation is not allowed in the current state.',
    
    [ERROR_CODES.INTERNAL_ERROR]: 'An unexpected error occurred. Please try again later.',
    [ERROR_CODES.DATABASE_ERROR]: 'A database error occurred. Please try again later.',
    [ERROR_CODES.EXTERNAL_SERVICE_ERROR]: 'An external service error occurred. Please try again later.',
    
    [ERROR_CODES.FILE_TOO_LARGE]: 'File size exceeds the maximum allowed size. Please choose a smaller file.',
    [ERROR_CODES.INVALID_FILE_TYPE]: 'Invalid file type. Please check the allowed file types.',
    [ERROR_CODES.FILE_UPLOAD_FAILED]: 'File upload failed. Please try again.',
    
    [ERROR_CODES.RATE_LIMIT_EXCEEDED]: 'Too many requests. Please wait a moment and try again.'
};

/**
 * Get user-friendly error message from error object
 * @param {Object} error - Error object from API
 * @returns {string} User-friendly error message
 */
function getErrorMessage(error) {
    // If error has errorCode, use it
    if (error.errorCode && ERROR_MESSAGES[error.errorCode]) {
        return ERROR_MESSAGES[error.errorCode];
    }
    
    // If error has data.errorCode, use it
    if (error.data && error.data.errorCode && ERROR_MESSAGES[error.data.errorCode]) {
        return ERROR_MESSAGES[error.data.errorCode];
    }
    
    // If error has a custom message, use it
    if (error.message) {
        return error.message;
    }
    
    // If error has data.message, use it (check this before status codes for more specific messages)
    if (error.data && error.data.message) {
        return error.data.message;
    }
    
    // Handle HTTP status codes
    if (error.status) {
        switch (error.status) {
            case 400:
                return error.data && error.data.message ? error.data.message : 'Invalid request. Please check your input.';
            case 401:
                return ERROR_MESSAGES[ERROR_CODES.INVALID_CREDENTIALS];
            case 403:
                return ERROR_MESSAGES[ERROR_CODES.ACCESS_DENIED];
            case 404:
                return ERROR_MESSAGES[ERROR_CODES.RESOURCE_NOT_FOUND];
            case 409:
                return error.data && error.data.message ? error.data.message : ERROR_MESSAGES[ERROR_CODES.DUPLICATE_RESOURCE];
            case 429:
                return ERROR_MESSAGES[ERROR_CODES.RATE_LIMIT_EXCEEDED];
            case 500:
                return ERROR_MESSAGES[ERROR_CODES.INTERNAL_ERROR];
            case 503:
                return 'Service temporarily unavailable. Please try again later.';
            default:
                return error.data && error.data.message ? error.data.message : 'An error occurred. Please try again.';
        }
    }
    
    // Network errors
    if (error.status === 0 || !error.status) {
        if (error.message && (error.message.includes('Failed to fetch') || error.message.includes('NetworkError'))) {
            return 'Cannot connect to server. Please ensure the backend server is running on http://localhost:8080';
        }
        return 'Network error. Please check your connection and try again.';
    }
    
    // Default message - show more details if available
    if (error.message) {
        return error.message;
    }
    
    return 'An unexpected error occurred. Please try again later.';
}

/**
 * Get error type for styling
 * @param {Object} error - Error object from API
 * @returns {string} Error type ('error', 'warning', 'info')
 */
function getErrorType(error) {
    // Rate limiting is a warning
    if (error.errorCode === ERROR_CODES.RATE_LIMIT_EXCEEDED || error.status === 429) {
        return 'warning';
    }
    
    // Validation errors are info (less severe)
    if (error.errorCode === ERROR_CODES.VALIDATION_ERROR || 
        error.errorCode === ERROR_CODES.INVALID_INPUT ||
        error.status === 400) {
        return 'info';
    }
    
    // Default to error
    return 'error';
}

/**
 * Handle API error and show user-friendly message
 * @param {Object} error - Error object from API
 * @param {Object} options - Options for error handling
 * @param {Function} options.onError - Custom error handler
 * @param {boolean} options.showAlert - Whether to show alert (default: true)
 * @param {boolean} options.logError - Whether to log error (default: true)
 * @returns {Object} Error information
 */
function handleError(error, options = {}) {
    const {
        onError = null,
        showAlert: shouldShowAlert = true,
        logError: shouldLogError = true
    } = options;
    
    // Log error for debugging
    if (shouldLogError) {
        console.error('Error Handler:', {
            error,
            errorCode: error.errorCode || (error.data && error.data.errorCode),
            status: error.status,
            message: error.message || (error.data && error.data.message)
        });
    }
    
    // Get user-friendly message
    const message = getErrorMessage(error);
    const type = getErrorType(error);
    
    // Call custom error handler if provided
    if (onError && typeof onError === 'function') {
        onError(error, message, type);
        return { message, type, error };
    }
    
    // Show alert if enabled
    if (shouldShowAlert && typeof showAlert === 'function') {
        showAlert(message, type);
    }
    
    // Handle specific error codes
    handleSpecificErrors(error);
    
    return { message, type, error };
}

/**
 * Handle specific error codes with custom actions
 * @param {Object} error - Error object from API
 */
function handleSpecificErrors(error) {
    const errorCode = error.errorCode || (error.data && error.data.errorCode);
    const status = error.status;
    
    // Handle authentication errors
    if (errorCode === ERROR_CODES.TOKEN_EXPIRED || 
        errorCode === ERROR_CODES.TOKEN_INVALID ||
        errorCode === ERROR_CODES.UNAUTHORIZED ||
        status === 401) {
        // Only redirect if not on login/register page
        if (window.location.pathname && 
            !window.location.pathname.includes('login.html') && 
            !window.location.pathname.includes('register.html') &&
            typeof logout === 'function') {
            setTimeout(() => {
                logout();
            }, 2000);
        }
    }
    
    // Handle rate limiting
    if (errorCode === ERROR_CODES.RATE_LIMIT_EXCEEDED || status === 429) {
        // Could implement retry logic here
        console.warn('Rate limit exceeded. Please wait before retrying.');
    }
}

/**
 * Extract validation errors from error response
 * @param {Object} error - Error object from API
 * @returns {Object} Validation errors object { fieldName: errorMessage }
 */
function getValidationErrors(error) {
    // Check if error has validation data
    if (error.data && typeof error.data === 'object' && error.data !== null) {
        // Check if it's a validation error with field errors
        if (error.errorCode === ERROR_CODES.VALIDATION_ERROR || 
            error.status === 400) {
            // The data object should contain field errors
            // Backend returns: { "fieldName": "error message" }
            const validationErrors = {};
            
            // Fields to ignore (these are API response fields, not form fields)
            const ignoredFields = ['success', 'message', 'errorCode', 'data', 'timestamp', 'path'];
            
            // Check if data is directly the validation errors map
            Object.keys(error.data).forEach(key => {
                // Skip ignored fields
                if (ignoredFields.includes(key)) {
                    return;
                }
                
                // Handle nested field errors like "studentProfile.major"
                if (key.includes('.')) {
                    const parts = key.split('.');
                    if (parts.length === 2) {
                        // Map to form field name (e.g., "studentProfile.major" -> "major")
                        validationErrors[parts[1]] = error.data[key];
                    } else {
                        // For deeper nesting, use the last part
                        validationErrors[parts[parts.length - 1]] = error.data[key];
                    }
                } else if (typeof error.data[key] === 'string') {
                    // Direct field error
                    validationErrors[key] = error.data[key];
                }
            });
            
            return validationErrors;
        }
    }
    
    return {};
}

/**
 * Show validation errors on form fields
 * @param {Object} validationErrors - Validation errors object { fieldName: errorMessage }
 * @param {string} formId - Form ID (optional, for scoping)
 */
function showValidationErrors(validationErrors, formId = null) {
    console.log('Showing validation errors:', validationErrors);
    
    Object.keys(validationErrors).forEach(fieldName => {
        // Handle nested field names like "studentProfile.major" -> "major"
        const actualFieldName = fieldName.includes('.') 
            ? fieldName.split('.').pop() 
            : fieldName;
        
        // Try multiple selectors
        let field = null;
        
        // Try by name attribute
        if (formId) {
            field = document.querySelector(`#${formId} [name="${actualFieldName}"]`) ||
                    document.querySelector(`#${formId} #${actualFieldName}`);
        } else {
            field = document.querySelector(`[name="${actualFieldName}"]`) ||
                    document.getElementById(actualFieldName);
        }
        
        if (field) {
            // Show error on field
            field.classList.add('error');
            
            // Show error message
            const errorElement = document.getElementById(`${actualFieldName}Error`) ||
                                field.parentElement.querySelector('.error-message') ||
                                field.closest('.form-group')?.querySelector('.error-message');
            
            if (errorElement) {
                errorElement.textContent = validationErrors[fieldName];
                errorElement.style.display = 'block';
            } else {
                // If no error element found, log for debugging
                console.warn(`Could not find error element for field: ${actualFieldName}`);
            }
        } else {
            // If field not found, log for debugging
            console.warn(`Could not find field: ${actualFieldName} (original: ${fieldName})`);
        }
    });
}

/**
 * Clear all validation errors
 * @param {string} formId - Form ID (optional, for scoping)
 */
function clearValidationErrors(formId = null) {
    const form = formId ? document.getElementById(formId) : document;
    const errorFields = form.querySelectorAll('.error');
    const errorMessages = form.querySelectorAll('.error-message');
    
    errorFields.forEach(field => field.classList.remove('error'));
    errorMessages.forEach(msg => {
        msg.textContent = '';
        msg.style.display = 'none';
    });
}

// Export functions
if (typeof window !== 'undefined') {
    window.ERROR_CODES = ERROR_CODES;
    window.getErrorMessage = getErrorMessage;
    window.getErrorType = getErrorType;
    window.handleError = handleError;
    window.getValidationErrors = getValidationErrors;
    window.showValidationErrors = showValidationErrors;
    window.clearValidationErrors = clearValidationErrors;
}

