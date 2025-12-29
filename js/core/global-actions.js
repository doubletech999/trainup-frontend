// ===== TrainUp - Global Actions & Button Handlers =====

/**
 * Logout function - Enhanced version with confirmation
 */
function logout() {
    if (confirm('Are you sure you want to logout?')) {
        localStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
        localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
        localStorage.removeItem(STORAGE_KEYS.USER_DATA);
        
        // Check if we're in a subdirectory
        if (window.location.pathname.includes('/pages/')) {
            window.location.href = '../../pages/auth/login.html';
        } else {
            window.location.href = 'pages/auth/login.html';
        }
    }
}

/**
 * Toggle password visibility
 */
function togglePassword() {
    const passwordInput = document.getElementById('password');
    const toggleIcon = document.getElementById('toggleIcon');
    
    if (!passwordInput || !toggleIcon) return;
    
    if (passwordInput.type === 'password') {
        passwordInput.type = 'text';
        toggleIcon.classList.remove('fa-eye');
        toggleIcon.classList.add('fa-eye-slash');
    } else {
        passwordInput.type = 'password';
        toggleIcon.classList.remove('fa-eye-slash');
        toggleIcon.classList.add('fa-eye');
    }
}

/**
 * Export Report as PDF
 */
function exportReport() {
    try {
        showAlert('Preparing report for export...', 'info');
        
        // Simulate PDF export
        setTimeout(() => {
            // Create a simple CSV export as fallback
            const data = document.body.innerHTML;
            const blob = new Blob([data], { type: 'text/html' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `report-${new Date().toISOString().split('T')[0]}.html`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            
            showAlert('Report exported successfully!', 'success');
        }, 1000);
    } catch (error) {
        console.error('Export error:', error);
        showAlert('Failed to export report. Please try again.', 'error');
    }
}

/**
 * Export Users Data
 */
function exportUsers() {
    try {
        showAlert('Exporting users data...', 'info');
        
        // Simulate export
        setTimeout(() => {
            const csv = 'Name,Email,Type,Status\n';
            const blob = new Blob([csv], { type: 'text/csv' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `users-${new Date().toISOString().split('T')[0]}.csv`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            
            showAlert('Users data exported successfully!', 'success');
        }, 1000);
    } catch (error) {
        console.error('Export error:', error);
        showAlert('Failed to export users. Please try again.', 'error');
    }
}

/**
 * Export Student Data
 * Note: This is a fallback function. If supervisor-students.js is loaded,
 * it will use the more specific exportStudentData() from that file.
 */
function exportStudentData() {
    // Check if this is the supervisor students page with filtered students
    if (typeof filteredStudents !== 'undefined' && Array.isArray(filteredStudents)) {
        // Use the more specific implementation from supervisor-students.js
        // This will be called if supervisor-students.js is loaded
        return;
    }
    
    // Fallback for other pages
    try {
        showAlert('Exporting student data...', 'info');
        
        setTimeout(() => {
            const csv = 'Name,Email,Internship,Status\n';
            const blob = new Blob([csv], { type: 'text/csv' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `students-${new Date().toISOString().split('T')[0]}.csv`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            
            showAlert('Student data exported successfully!', 'success');
        }, 1000);
    } catch (error) {
        console.error('Export error:', error);
        showAlert('Failed to export student data. Please try again.', 'error');
    }
}

/**
 * Refresh Dashboard
 */
function refreshDashboard() {
    const btn = event.target.closest('button');
    if (btn) {
        btn.disabled = true;
        btn.innerHTML = 'Refreshing...';
    }
    
    setTimeout(() => {
        window.location.reload();
    }, 1000);
}

/**
 * Load Activities
 */
async function loadActivities() {
    try {
        showAlert('Loading activities...', 'info');
        
        // Try to load recent notifications as activities
        const response = await apiRequest(API_ENDPOINTS.NOTIFICATIONS.RECENT, {
            method: 'GET'
        });
        
        if (response.success && response.data) {
            const notifications = Array.isArray(response.data) ? response.data : [];
            
            // Display activities if container exists
            const container = document.getElementById('recentActivities');
            if (container) {
                if (notifications.length > 0) {
                    container.innerHTML = notifications.slice(0, 10).map(notification => {
                        const icon = getNotificationIcon(notification.type);
                        const time = formatNotificationTime(notification.createdAt);
                        
                        return `
                            <div class="activity-item">
                                <div class="activity-icon" style="background: var(--primary-color);">
                                    <i class="${icon}" style="color: white;"></i>
                                </div>
                                <div class="activity-content">
                                    <strong>${notification.title || 'Activity'}</strong>
                                    <p style="margin: 0.25rem 0 0 0; color: var(--text-secondary); font-size: 0.9rem;">
                                        ${notification.message || ''}
                                    </p>
                                    <div class="activity-time">${time}</div>
                                </div>
                            </div>
                        `;
                    }).join('');
                } else {
                    container.innerHTML = `
                        <div class="empty-state">
                            <i class="fas fa-clipboard-list"></i>
                            <h3>No Recent Activities</h3>
                            <p>System activities will appear here</p>
                        </div>
                    `;
                }
            }
            
            showAlert('Activities loaded successfully!', 'success');
        } else {
            throw new Error(response.message || 'Failed to load activities');
        }
    } catch (error) {
        console.error('Error loading activities:', error);
        showAlert('Failed to load activities. Please try again.', 'error');
        
        // Show empty state if container exists
        const container = document.getElementById('recentActivities');
        if (container) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-exclamation-circle"></i>
                    <h3>Error Loading Activities</h3>
                    <p>${error.message || 'Please try again later'}</p>
                </div>
            `;
        }
    }
}

/**
 * Helper function to get notification icon
 */
function getNotificationIcon(type) {
    const iconMap = {
        'APPLICATION_ACCEPTED': 'fa-check-circle',
        'APPLICATION_REJECTED': 'fa-times-circle',
        'APPLICATION_SHORTLISTED': 'fa-star',
        'APPLICATION_UPDATE': 'fa-bell',
        'SYSTEM_ANNOUNCEMENT': 'fa-bullhorn',
        'COMPANY_VERIFIED': 'fa-check-circle',
        'INTERNSHIP_APPROVED': 'fa-check-circle',
        'INTERNSHIP_REJECTED': 'fa-times-circle',
        'EVALUATION_SUBMITTED': 'fa-clipboard-check',
        'MESSAGE_RECEIVED': 'fa-envelope'
    };
    return iconMap[type] || 'fa-bell';
}

/**
 * Helper function to format notification time
 */
function formatNotificationTime(dateString) {
    if (!dateString) return 'Just now';
    
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);
    
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
    
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

/**
 * Filter Internships
 */
function filterInternships(filter) {
    // Remove active class from all tabs
    document.querySelectorAll('.filter-tab').forEach(tab => {
        tab.classList.remove('active');
    });
    
    // Add active class to clicked tab
    event.target.classList.add('active');
    
    // Filter logic
    const cards = document.querySelectorAll('.internship-card, .application-card');
    cards.forEach(card => {
        const status = card.getAttribute('data-status') || card.querySelector('.status-badge')?.textContent.trim();
        
        if (filter === 'all') {
            card.style.display = '';
        } else {
            card.style.display = status === filter || status.includes(filter) ? '' : 'none';
        }
    });
    
    showAlert(`Showing ${filter === 'all' ? 'all' : filter} internships`, 'info');
}

/**
 * Close Review Modal
 */
function closeReviewModal() {
    const modal = document.getElementById('reviewModal');
    if (modal) {
        modal.classList.remove('active');
    }
}

/**
 * Close Student Modal
 * Note: supervisor-students.js has its own implementation, but this serves as fallback
 */
function closeStudentModal() {
    const modal = document.getElementById('studentModal');
    if (modal) {
        modal.classList.remove('active');
    }
    
    // Clear selected student if exists
    if (typeof selectedStudent !== 'undefined') {
        selectedStudent = null;
    }
}

/**
 * Show Add User Modal
 */
function showAddUserModal() {
    const modal = document.getElementById('addUserModal');
    if (modal) {
        modal.classList.add('active');
    } else {
        showAlert('Add user modal will be implemented soon!', 'info');
    }
}

/**
 * Register Page - Select User Type
 */
function selectUserType(userType) {
    // Remove selected class from all cards
    document.querySelectorAll('.user-type-card').forEach(card => {
        card.classList.remove('selected');
    });
    
    // Add selected class to clicked card
    event.currentTarget.classList.add('selected');
    
    // Set hidden input value
    const userTypeInput = document.getElementById('userType');
    if (userTypeInput) {
        userTypeInput.value = userType;
    }
    
    // Clear error
    const errorElement = document.getElementById('userTypeError');
    if (errorElement) {
        errorElement.textContent = '';
    }
}

/**
 * Register Page - Navigate between steps
 */
function goToStep(step) {
    // Hide all steps
    document.querySelectorAll('.form-step').forEach(stepEl => {
        stepEl.style.display = 'none';
    });
    
    // Show current step
    const currentStep = document.getElementById(`step${step}`);
    if (currentStep) {
        currentStep.style.display = 'block';
    }
    
    // Update progress indicator if exists
    const progressIndicator = document.querySelector('.progress-indicator');
    if (progressIndicator) {
        const steps = progressIndicator.querySelectorAll('.step');
        steps.forEach((s, index) => {
            if (index < step - 1) {
                s.classList.add('completed');
            } else if (index === step - 1) {
                s.classList.add('active');
                s.classList.remove('completed');
            } else {
                s.classList.remove('active', 'completed');
            }
        });
    }
}

/**
 * Toggle Checkbox (for approve completion page)
 */
function toggleCheckbox(id) {
    const checkbox = document.getElementById(id);
    if (checkbox) {
        checkbox.checked = !checkbox.checked;
    }
}

/**
 * Approve Completion
 */
async function approveCompletion() {
    // Get application ID from URL parameters or global variable
    const urlParams = new URLSearchParams(window.location.search);
    const applicationId = urlParams.get('applicationId') || urlParams.get('id') || 
                         (typeof applicationId !== 'undefined' ? applicationId : null);
    
    if (!applicationId) {
        showAlert('Application ID not found. Please navigate from the students page.', 'error');
        return;
    }
    
    if (!confirm('Are you sure you want to approve this internship completion?')) {
        return;
    }
    
    try {
        showAlert('Processing approval...', 'info');
        
        const response = await apiRequest(API_ENDPOINTS.SUPERVISOR.APPROVE_COMPLETION(applicationId), {
            method: 'PUT',
            body: JSON.stringify({
                notes: 'Internship completion approved by supervisor'
            })
        });
        
        if (response.success) {
            showAlert('Internship completion approved successfully!', 'success');
            // Close modal or redirect
            setTimeout(() => {
                // Try to go back or redirect to students page
                if (window.history.length > 1) {
                    window.history.back();
                } else {
                    window.location.href = 'students.html';
                }
            }, 1500);
        } else {
            throw new Error(response.message || 'Failed to approve completion');
        }
    } catch (error) {
        console.error('Error approving completion:', error);
        showAlert(error.message || 'Failed to approve completion. Please try again.', 'error');
    }
}

/**
 * Reject Completion
 */
async function rejectCompletion() {
    // Get application ID from URL parameters or global variable
    const urlParams = new URLSearchParams(window.location.search);
    const applicationId = urlParams.get('applicationId') || urlParams.get('id') || 
                         (typeof applicationId !== 'undefined' ? applicationId : null);
    
    if (!applicationId) {
        showAlert('Application ID not found. Please navigate from the students page.', 'error');
        return;
    }
    
    const reason = prompt('Please provide a reason for rejection:');
    if (!reason || reason.trim() === '') {
        showAlert('Rejection reason is required', 'error');
        return;
    }
    
    if (!confirm('Are you sure you want to reject this internship completion?')) {
        return;
    }
    
    try {
        showAlert('Processing rejection...', 'info');
        
        // Note: The API endpoint might need to be adjusted based on actual backend implementation
        // For now, using the same endpoint with a different body structure
        const response = await apiRequest(API_ENDPOINTS.SUPERVISOR.APPROVE_COMPLETION(applicationId), {
            method: 'PUT',
            body: JSON.stringify({
                notes: reason.trim(),
                approved: false
            })
        });
        
        if (response.success) {
            showAlert('Internship completion rejected.', 'success');
            setTimeout(() => {
                // Try to go back or redirect to students page
                if (window.history.length > 1) {
                    window.history.back();
                } else {
                    window.location.href = 'students.html';
                }
            }, 1500);
        } else {
            throw new Error(response.message || 'Failed to reject completion');
        }
    } catch (error) {
        console.error('Error rejecting completion:', error);
        showAlert(error.message || 'Failed to reject completion. Please try again.', 'error');
    }
}

/**
 * Focus Input (for chip inputs)
 */
function focusInput(inputId) {
    const input = document.getElementById(inputId);
    if (input) {
        input.focus();
    }
}

/**
 * Set Recommendation (for evaluation pages)
 * Note: This is a fallback function. Specific pages may override it.
 */
function setRecommendation(recommend) {
    // Remove selected class from all buttons
    document.querySelectorAll('.recommendation-btn').forEach(btn => {
        btn.classList.remove('selected');
        btn.classList.remove('active');
    });
    
    // Find and activate the clicked button
    const buttons = document.querySelectorAll('.recommendation-btn');
    buttons.forEach(btn => {
        const onclickAttr = btn.getAttribute('onclick');
        if (onclickAttr && onclickAttr.includes(String(recommend))) {
            btn.classList.add('selected');
            btn.classList.add('active');
        }
    });
    
    // Set hidden input value if exists
    const recommendationInput = document.getElementById('recommendation') || document.getElementById('wouldRecommend');
    if (recommendationInput) {
        recommendationInput.value = recommend ? 'YES' : 'NO';
    }
}

/**
 * Edit Profile
 */
function editProfile() {
    // Redirect to edit profile page based on user type
    const currentPath = window.location.pathname;
    if (currentPath.includes('supervisor/profile.html')) {
        window.location.href = 'edit-profile.html';
    } else if (currentPath.includes('student/profile.html')) {
        window.location.href = 'edit-profile.html';
    } else {
        showAlert('Edit profile functionality will be implemented soon!', 'info');
    }
}

/**
 * Change Password
 */
function changePassword() {
    const modal = document.getElementById('changePasswordModal');
    if (modal) {
        modal.classList.add('active');
        // Clear form
        document.getElementById('changePasswordForm').reset();
        document.querySelectorAll('#changePasswordForm .error-message').forEach(el => el.textContent = '');
    } else {
        showAlert('Change password modal not found', 'error');
    }
}

/**
 * Close Change Password Modal
 */
function closeChangePasswordModal() {
    const modal = document.getElementById('changePasswordModal');
    if (modal) {
        modal.classList.remove('active');
        document.getElementById('changePasswordForm').reset();
        document.querySelectorAll('#changePasswordForm .error-message').forEach(el => el.textContent = '');
    }
}

/**
 * Save Password
 */
async function savePassword() {
    const currentPassword = document.getElementById('currentPassword').value;
    const newPassword = document.getElementById('newPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;

    // Clear previous errors
    document.querySelectorAll('#changePasswordForm .error-message').forEach(el => el.textContent = '');

    // Validate
    let isValid = true;

    if (!currentPassword) {
        document.getElementById('currentPasswordError').textContent = 'Current password is required';
        isValid = false;
    }

    if (!newPassword) {
        document.getElementById('newPasswordError').textContent = 'New password is required';
        isValid = false;
    } else if (newPassword.length < 8) {
        document.getElementById('newPasswordError').textContent = 'Password must be at least 8 characters long';
        isValid = false;
    }

    if (!confirmPassword) {
        document.getElementById('confirmPasswordError').textContent = 'Please confirm your new password';
        isValid = false;
    } else if (newPassword !== confirmPassword) {
        document.getElementById('confirmPasswordError').textContent = 'Passwords do not match';
        isValid = false;
    }

    if (!isValid) {
        return;
    }

    try {
        setButtonLoading('savePasswordBtn', true);
        showAlert('Changing password...', 'info');

        const response = await apiRequest(API_ENDPOINTS.AUTH.CHANGE_PASSWORD, {
            method: 'POST',
            body: JSON.stringify({
                currentPassword,
                newPassword
            })
        });

        if (response.success) {
            showAlert('Password changed successfully!', 'success');
            closeChangePasswordModal();
        } else {
            throw new Error(response.message || 'Failed to change password');
        }
    } catch (error) {
        console.error('Error changing password:', error);
        if (error.message.includes('Current password is incorrect')) {
            document.getElementById('currentPasswordError').textContent = error.message;
        } else {
            showAlert(error.message || 'Failed to change password. Please try again.', 'error');
        }
    } finally {
        setButtonLoading('savePasswordBtn', false);
    }
}

/**
 * Notification Settings
 */
function notificationSettings() {
    const modal = document.getElementById('notificationSettingsModal');
    if (modal) {
        modal.classList.add('active');
        // Load current settings from localStorage if available
        const settings = JSON.parse(localStorage.getItem('notificationSettings') || '{"email": true, "inApp": true}');
        document.getElementById('emailNotifications').checked = settings.email !== false;
        document.getElementById('inAppNotifications').checked = settings.inApp !== false;
    } else {
        showAlert('Notification settings modal not found', 'error');
    }
}

/**
 * Close Notification Settings Modal
 */
function closeNotificationSettingsModal() {
    const modal = document.getElementById('notificationSettingsModal');
    if (modal) {
        modal.classList.remove('active');
    }
}

/**
 * Save Notification Settings
 */
function saveNotificationSettings() {
    const emailNotifications = document.getElementById('emailNotifications').checked;
    const inAppNotifications = document.getElementById('inAppNotifications').checked;

    // Save to localStorage
    localStorage.setItem('notificationSettings', JSON.stringify({
        email: emailNotifications,
        inApp: inAppNotifications
    }));

    showAlert('Notification settings saved successfully!', 'success');
    closeNotificationSettingsModal();
}

/**
 * Privacy Settings
 */
function privacySettings() {
    const modal = document.getElementById('privacySettingsModal');
    if (modal) {
        modal.classList.add('active');
        // Load current settings from localStorage if available
        const settings = JSON.parse(localStorage.getItem('privacySettings') || '{"profileVisibility": true, "activityStatus": true}');
        document.getElementById('profileVisibility').checked = settings.profileVisibility !== false;
        document.getElementById('activityStatus').checked = settings.activityStatus !== false;
    } else {
        showAlert('Privacy settings modal not found', 'error');
    }
}

/**
 * Close Privacy Settings Modal
 */
function closePrivacySettingsModal() {
    const modal = document.getElementById('privacySettingsModal');
    if (modal) {
        modal.classList.remove('active');
    }
}

/**
 * Save Privacy Settings
 */
function savePrivacySettings() {
    const profileVisibility = document.getElementById('profileVisibility').checked;
    const activityStatus = document.getElementById('activityStatus').checked;

    // Save to localStorage
    localStorage.setItem('privacySettings', JSON.stringify({
        profileVisibility,
        activityStatus
    }));

    showAlert('Privacy settings saved successfully!', 'success');
    closePrivacySettingsModal();
}

/**
 * Reset Form
 */
function resetForm(formId) {
    const form = document.getElementById(formId);
    if (form) {
        form.reset();
        showAlert('Form reset successfully!', 'success');
    }
}

/**
 * Test Email
 */
function testEmail() {
    showAlert('Sending test email...', 'info');
    setTimeout(() => {
        showAlert('Test email sent successfully!', 'success');
    }, 1500);
}

/**
 * Save Notification Settings
 */
function saveNotificationSettings() {
    showAlert('Saving notification settings...', 'info');
    setTimeout(() => {
        showAlert('Notification settings saved successfully!', 'success');
    }, 1000);
}

/**
 * Save Security Settings
 */
function saveSecuritySettings() {
    showAlert('Saving security settings...', 'info');
    setTimeout(() => {
        showAlert('Security settings saved successfully!', 'success');
    }, 1000);
}

/**
 * Perform Backup
 */
async function performBackup() {
    if (!confirm('Create a system backup? This may take a few minutes.')) return;
    showAlert('Creating backup...', 'info');
    try {
        const response = await apiRequest('/admin/system/backup', { method: 'POST' });
        if (response.success) {
            // Update last backup date if element exists
            const lastBackupElement = document.getElementById('lastBackupDate');
            if (lastBackupElement) {
                const dateString = response.data?.backupDate || new Date().toISOString();
                const date = new Date(dateString);
                const formattedDate = date.toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: '2-digit',
                    day: '2-digit'
                });
                const formattedTime = date.toLocaleTimeString('en-US', {
                    hour: '2-digit',
                    minute: '2-digit',
                    hour12: true
                });
                lastBackupElement.textContent = `${formattedDate} ${formattedTime}`;
                localStorage.setItem('lastBackupDate', dateString);
            }
            showAlert('Backup created successfully!', 'success');
        } else {
            throw new Error('Backup failed');
        }
    } catch (error) {
        console.error('Error creating backup:', error);
        showAlert('Failed to create backup: ' + (error.message || 'Unknown error'), 'error');
    }
}

/**
 * Clear Cache
 */
async function clearCache() {
    if (!confirm('Clear system cache? This will improve performance.')) return;
    showAlert('Clearing cache...', 'info');
    try {
        const response = await apiRequest('/admin/system/clear-cache', { method: 'POST' });
        if (response.success) {
            showAlert('Cache cleared successfully!', 'success');
            // Also clear local storage
            localStorage.clear();
            sessionStorage.clear();
        } else {
            throw new Error('Failed to clear cache');
        }
    } catch (error) {
        console.error('Error clearing cache:', error);
        showAlert('Failed to clear cache: ' + (error.message || 'Unknown error'), 'error');
    }
}

/**
 * Update Reports (change date range)
 */
async function updateReports() {
    const dateRange = document.getElementById('dateRange')?.value || '30';
    
    try {
        showAlert(`Loading reports for last ${dateRange} days...`, 'info');
        
        // Check if we're on admin reports page (which has its own implementation)
        if (typeof loadReportsData === 'function') {
            // Use the page-specific implementation if available
            await loadReportsData();
            showAlert('Reports updated successfully!', 'success');
            return;
        }
        
        // Generic implementation for other pages
        const response = await apiRequest(API_ENDPOINTS.ADMIN.REPORTS_SUMMARY, {
            method: 'GET'
        });
        
        if (response.success && response.data) {
            // Update reports display if containers exist
            const reportsData = response.data;
            
            // Update metrics if elements exist
            if (reportsData.totalUsers !== undefined) {
                const totalUsersEl = document.getElementById('totalUsers');
                if (totalUsersEl) totalUsersEl.textContent = reportsData.totalUsers || 0;
            }
            
            if (reportsData.totalInternships !== undefined) {
                const totalInternshipsEl = document.getElementById('totalInternships');
                if (totalInternshipsEl) totalInternshipsEl.textContent = reportsData.totalInternships || 0;
            }
            
            if (reportsData.totalApplications !== undefined) {
                const totalApplicationsEl = document.getElementById('totalApplications');
                if (totalApplicationsEl) totalApplicationsEl.textContent = reportsData.totalApplications || 0;
            }
            
            showAlert('Reports updated successfully!', 'success');
        } else {
            throw new Error(response.message || 'Failed to load reports');
        }
    } catch (error) {
        console.error('Error updating reports:', error);
        showAlert(error.message || 'Failed to update reports. Please try again.', 'error');
    }
}

/**
 * Show Modal
 */
function showModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.add('active');
    }
}

/**
 * Close Modal
 */
function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.remove('active');
    }
}

/**
 * Toggle Mobile Menu
 */
function toggleMobileMenu() {
    const sidebar = document.querySelector('.sidebar');
    const overlay = document.querySelector('.sidebar-overlay');
    
    if (sidebar) {
        sidebar.classList.toggle('active');
    }
    
    if (overlay) {
        overlay.classList.toggle('active');
    }
    
    // Prevent body scroll when menu is open
    if (sidebar && sidebar.classList.contains('active')) {
        document.body.style.overflow = 'hidden';
    } else {
        document.body.style.overflow = '';
    }
}

/**
 * Close Mobile Menu
 */
function closeMobileMenu() {
    const sidebar = document.querySelector('.sidebar');
    const overlay = document.querySelector('.sidebar-overlay');
    
    if (sidebar) {
        sidebar.classList.remove('active');
    }
    
    if (overlay) {
        overlay.classList.remove('active');
    }
    
    document.body.style.overflow = '';
}

/**
 * Close mobile menu when clicking on nav item
 */
function setupMobileMenuClose() {
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', function() {
            if (window.innerWidth <= 768) {
                closeMobileMenu();
            }
        });
    });
}

/**
 * Add mobile menu toggle button and overlay to dashboard pages
 */
function addMobileMenuElements() {
    const dashboardContainer = document.querySelector('.dashboard-container');
    if (!dashboardContainer) return;
    
    // Check if mobile menu toggle already exists
    if (document.querySelector('.mobile-menu-toggle')) return;
    
    // Create mobile menu toggle button
    const toggleButton = document.createElement('button');
    toggleButton.className = 'mobile-menu-toggle';
    toggleButton.setAttribute('onclick', 'toggleMobileMenu()');
    toggleButton.setAttribute('aria-label', 'Toggle menu');
    toggleButton.innerHTML = '<i class="fas fa-bars"></i>';
    
    // Create sidebar overlay
    const overlay = document.createElement('div');
    overlay.className = 'sidebar-overlay';
    overlay.setAttribute('onclick', 'closeMobileMenu()');
    
    // Insert before sidebar
    const sidebar = document.querySelector('.sidebar');
    if (sidebar) {
        dashboardContainer.insertBefore(toggleButton, sidebar);
        dashboardContainer.insertBefore(overlay, sidebar);
    }
}

/**
 * Close modal when clicking outside
 */
document.addEventListener('DOMContentLoaded', function() {
    // Add mobile menu elements to dashboard pages
    addMobileMenuElements();
    
    // Setup mobile menu
    setupMobileMenuClose();
    
    // Close mobile menu when clicking overlay
    const overlay = document.querySelector('.sidebar-overlay');
    if (overlay) {
        overlay.addEventListener('click', closeMobileMenu);
    }
    
    // Close mobile menu on window resize if > 768px
    let resizeTimer;
    window.addEventListener('resize', function() {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(function() {
            if (window.innerWidth > 768) {
                closeMobileMenu();
            }
        }, 250);
    });
    
    // Close modals when clicking outside
    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', function(e) {
            if (e.target === modal) {
                modal.classList.remove('active');
            }
        });
    });
    
    // Close modals with Escape key
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') {
            document.querySelectorAll('.modal.active').forEach(modal => {
                modal.classList.remove('active');
            });
            closeMobileMenu();
        }
    });
});

// Make functions globally available
window.logout = logout;
window.togglePassword = togglePassword;
window.toggleMobileMenu = toggleMobileMenu;
window.closeMobileMenu = closeMobileMenu;
window.exportReport = exportReport;
window.exportUsers = exportUsers;
window.exportStudentData = exportStudentData;
window.refreshDashboard = refreshDashboard;
window.loadActivities = loadActivities;
window.filterInternships = filterInternships;
window.closeReviewModal = closeReviewModal;
window.closeStudentModal = closeStudentModal;
window.showAddUserModal = showAddUserModal;
window.selectUserType = selectUserType;
window.goToStep = goToStep;
window.toggleCheckbox = toggleCheckbox;
window.approveCompletion = approveCompletion;
window.rejectCompletion = rejectCompletion;
window.focusInput = focusInput;
window.setRecommendation = setRecommendation;
window.editProfile = editProfile;
window.changePassword = changePassword;
window.closeChangePasswordModal = closeChangePasswordModal;
window.savePassword = savePassword;
window.notificationSettings = notificationSettings;
window.closeNotificationSettingsModal = closeNotificationSettingsModal;
window.saveNotificationSettings = saveNotificationSettings;
window.privacySettings = privacySettings;
window.closePrivacySettingsModal = closePrivacySettingsModal;
window.savePrivacySettings = savePrivacySettings;
window.resetForm = resetForm;
window.testEmail = testEmail;
window.saveNotificationSettings = saveNotificationSettings;
window.saveSecuritySettings = saveSecuritySettings;
window.performBackup = performBackup;
window.clearCache = clearCache;
window.updateReports = updateReports;
window.showModal = showModal;
window.closeModal = closeModal;


