// ===== TrainUp - Supervisor Applications JavaScript =====

let allApplications = [];
let selectedApplication = null;
let currentFilter = 'all';

/**
 * Show field error
 */
function showFieldError(fieldId, message) {
    const errorElement = document.getElementById(fieldId + 'Error');
    if (errorElement) {
        errorElement.textContent = message;
        errorElement.style.display = 'block';
    }
    const field = document.getElementById(fieldId);
    if (field) {
        field.style.borderColor = 'var(--danger-color)';
    }
}

/**
 * Clear field error
 */
function clearFieldError(fieldId) {
    const errorElement = document.getElementById(fieldId + 'Error');
    if (errorElement) {
        errorElement.textContent = '';
        errorElement.style.display = 'none';
    }
    const field = document.getElementById(fieldId);
    if (field) {
        field.style.borderColor = '';
    }
}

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

    // Load supervisor info
    loadSupervisorInfo(userData);

    // Load applications
    await loadApplications();
});

/**
 * Load supervisor info in sidebar
 */
function loadSupervisorInfo(userData) {
    const profile = userData.profile;
    
    if (profile) {
        const fullName = `${profile.firstName} ${profile.lastName}`;
        const initials = getInitials(profile.firstName, profile.lastName);
        
        document.getElementById('supervisorName').textContent = fullName;
        document.getElementById('userEmail').textContent = userData.email;
        document.getElementById('userAvatar').textContent = initials;
    }
}

/**
 * Load pending applications
 */
async function loadApplications() {
    try {
        console.log('Loading pending applications from:', API_ENDPOINTS.SUPERVISOR.PENDING_APPLICATIONS);
        
        const response = await apiRequest(API_ENDPOINTS.SUPERVISOR.PENDING_APPLICATIONS, {
            method: 'GET'
        });

        console.log('Applications response:', response);

        if (response.success && response.data) {
            // Backend now returns both PENDING_SUPERVISOR and PENDING_COMPANY applications
            allApplications = Array.isArray(response.data) ? response.data : [];
            
            console.log('Loaded applications:', allApplications.length);
            filterApplications(currentFilter);
        } else {
            throw new Error(response.message || 'Failed to load applications');
        }
    } catch (error) {
        console.error('Error loading applications:', error);
        showAlert(error.message || 'Failed to load applications. Please try again.', 'error');
        document.getElementById('applicationsList').innerHTML = `
            <div class="empty-state">
                <i class="fas fa-exclamation-circle"></i>
                <h3>Error Loading Applications</h3>
                <p>${error.message || 'Please try again later'}</p>
                <button class="btn btn-primary" onclick="loadApplications()" style="margin-top: 0.75rem;">
                    Refresh
                </button>
            </div>
        `;
    }
}

/**
 * Display applications
 */
function displayApplications(applications) {
    const container = document.getElementById('applicationsList');

    if (applications.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-inbox"></i>
                <h3>No Pending Applications</h3>
                <p>There are no applications pending your review at this time.</p>
                <p style="font-size: 0.875rem; color: var(--text-secondary); margin-top: 0.5rem;">
                    Applications will appear here when students apply to internships.
                </p>
                <button class="btn btn-primary" onclick="loadApplications()" style="margin-top: 0.75rem;">
                    Refresh
                </button>
            </div>
        `;
        return;
    }

    container.innerHTML = applications.map(app => {
        const student = app.student || {};
        const internship = app.internship || {};
        const company = internship.company || {};
        const studentNameParam = encodeURIComponent(`${student.firstName || ''} ${student.lastName || ''}`.trim() || 'Student');
        
        return `
            <div class="application-card" style="margin-bottom: 1.5rem; padding: 1.5rem; background: white; border-radius: var(--radius-lg); box-shadow: var(--shadow-sm);">
                <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 1rem;">
                    <div>
                        <h3 style="margin: 0 0 0.5rem 0; color: var(--text-primary);">
                            ${student.firstName || ''} ${student.lastName || ''}
                        </h3>
                        <p style="margin: 0; color: var(--text-secondary);">
                            <i class="fas fa-briefcase"></i> ${internship.title || 'Internship'}
                        </p>
                        <p style="margin: 0.25rem 0 0 0; color: var(--text-secondary);">
                            <i class="fas fa-building"></i> ${company.name || 'Company'}
                        </p>
                    </div>
                    <span class="status-badge pending" style="background: rgba(245, 158, 11, 0.1); color: #f59e0b; padding: 0.5rem 1rem; border-radius: var(--radius-md); font-weight: 600;">
                        ${getApplicationStatusText(app.status)}
                    </span>
                </div>

                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem; margin: 1rem 0; padding: 1rem; background: var(--bg-secondary); border-radius: var(--radius-md);">
                    <div>
                        <strong style="display: block; color: var(--text-secondary); font-size: 0.875rem; margin-bottom: 0.25rem;">
                            <i class="fas fa-envelope"></i> Email
                        </strong>
                        <span>${student.email || 'N/A'}</span>
                    </div>
                    <div>
                        <strong style="display: block; color: var(--text-secondary); font-size: 0.875rem; margin-bottom: 0.25rem;">
                            <i class="fas fa-university"></i> University
                        </strong>
                        <span>${student.university || 'N/A'}</span>
                    </div>
                    <div>
                        <strong style="display: block; color: var(--text-secondary); font-size: 0.875rem; margin-bottom: 0.25rem;">
                            <i class="fas fa-graduation-cap"></i> Major
                        </strong>
                        <span>${student.major || 'N/A'}</span>
                    </div>
                    <div>
                        <strong style="display: block; color: var(--text-secondary); font-size: 0.875rem; margin-bottom: 0.25rem;">
                            <i class="fas fa-calendar"></i> Applied Date
                        </strong>
                        <span>${formatDate(app.appliedDate)}</span>
                    </div>
                </div>

                ${app.coverLetter ? `
                    <div style="margin: 1rem 0; padding: 1rem; background: var(--bg-secondary); border-radius: var(--radius-md);">
                        <strong style="display: block; margin-bottom: 0.5rem; color: var(--text-primary);">
                            <i class="fas fa-file-alt"></i> Cover Letter
                        </strong>
                        <p style="color: var(--text-secondary); line-height: 1.6; margin: 0;">
                            ${app.coverLetter.substring(0, 200)}${app.coverLetter.length > 200 ? '...' : ''}
                        </p>
                    </div>
                ` : ''}

                <div class="action-buttons" style="display: flex; gap: 0.75rem; margin-top: 1rem;">
                    ${app.cvUrl ? `
                        <button class="btn btn-outline btn-sm" onclick="viewCV('${app.id}')">
                            <i class="fas fa-file-pdf"></i>
                            View CV
                        </button>
                    ` : ''}
                    ${student.id ? `
                        <button class="btn btn-outline btn-sm" onclick="startConversationWithStudent('${student.id}', '${studentNameParam}')">
                            <i class="fas fa-comments"></i>
                            Message Student
                        </button>
                    ` : ''}
                    ${app.status === 'PENDING_SUPERVISOR' || app.status === 'SUBMITTED' ? `
                        <button class="btn btn-primary btn-sm" onclick="openReviewModal('${app.id}')">
                            <i class="fas fa-eye"></i>
                            Review Application
                        </button>
                    ` : `
                        <button class="btn btn-outline btn-sm" onclick="openReviewModal('${app.id}')">
                            <i class="fas fa-eye"></i>
                            View Details
                        </button>
                    `}
                </div>
            </div>
        `;
    }).join('');
}

/**
 * Open review modal
 */
function openReviewModal(applicationId) {
    selectedApplication = allApplications.find(app => app.id === applicationId);
    
    if (!selectedApplication) {
        console.error('Application not found:', applicationId);
        showAlert('Application not found', 'error');
        return;
    }
    
    const student = selectedApplication.student || {};
    const internship = selectedApplication.internship || {};
    const company = internship.company || {};
    
    document.getElementById('reviewModalBody').innerHTML = `
        <div style="display: grid; gap: 1.5rem;">
            <div>
                <h3 style="margin-bottom: 1rem; color: var(--text-primary);">
                    <i class="fas fa-user-graduate"></i> Student Information
                </h3>
                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 1rem;">
                    <div>
                        <strong style="display: block; color: var(--text-secondary); font-size: 0.875rem; margin-bottom: 0.25rem;">Name</strong>
                        <span>${student.firstName || ''} ${student.lastName || ''}</span>
                    </div>
                    <div>
                        <strong style="display: block; color: var(--text-secondary); font-size: 0.875rem; margin-bottom: 0.25rem;">Email</strong>
                        <span>${student.email || 'N/A'}</span>
                    </div>
                    <div>
                        <strong style="display: block; color: var(--text-secondary); font-size: 0.875rem; margin-bottom: 0.25rem;">University</strong>
                        <span>${student.university || 'N/A'}</span>
                    </div>
                    <div>
                        <strong style="display: block; color: var(--text-secondary); font-size: 0.875rem; margin-bottom: 0.25rem;">Major</strong>
                        <span>${student.major || 'N/A'}</span>
                    </div>
                    ${student.yearOfStudy ? `
                        <div>
                            <strong style="display: block; color: var(--text-secondary); font-size: 0.875rem; margin-bottom: 0.25rem;">Year of Study</strong>
                            <span>${student.yearOfStudy}</span>
                        </div>
                    ` : ''}
                    ${student.grade ? `
                        <div>
                            <strong style="display: block; color: var(--text-secondary); font-size: 0.875rem; margin-bottom: 0.25rem;">Grade</strong>
                            <span>${student.grade} / 100</span>
                        </div>
                    ` : ''}
                </div>
            </div>

            <div>
                <h3 style="margin-bottom: 1rem; color: var(--text-primary);">
                    <i class="fas fa-briefcase"></i> Internship Details
                </h3>
                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 1rem;">
                    <div>
                        <strong style="display: block; color: var(--text-secondary); font-size: 0.875rem; margin-bottom: 0.25rem;">Title</strong>
                        <span>${internship.title || 'N/A'}</span>
                    </div>
                    <div>
                        <strong style="display: block; color: var(--text-secondary); font-size: 0.875rem; margin-bottom: 0.25rem;">Company</strong>
                        <span>${company.name || 'N/A'}</span>
                    </div>
                    ${internship.location ? `
                        <div>
                            <strong style="display: block; color: var(--text-secondary); font-size: 0.875rem; margin-bottom: 0.25rem;">Location</strong>
                            <span>${internship.location}</span>
                        </div>
                    ` : ''}
                </div>
            </div>

            ${selectedApplication.coverLetter ? `
                <div>
                    <h3 style="margin-bottom: 1rem; color: var(--text-primary);">
                        <i class="fas fa-file-alt"></i> Cover Letter
                    </h3>
                    <div style="padding: 1rem; background: var(--bg-secondary); border-radius: var(--radius-md); max-height: 300px; overflow-y: auto;">
                        <p style="color: var(--text-secondary); line-height: 1.8; white-space: pre-wrap; margin: 0;">
                            ${selectedApplication.coverLetter}
                        </p>
                    </div>
                </div>
            ` : ''}

            <div class="form-group">
                <label for="reviewNotes">
                    <i class="fas fa-comment"></i>
                    Review Notes
                </label>
                <textarea
                    id="reviewNotes"
                    rows="4"
                    placeholder="Add any notes about this application..."
                    oninput="clearFieldError('reviewNotes')"
                ></textarea>
                <span class="error-message" id="reviewNotesError" style="display: none; color: var(--danger-color); font-size: 0.875rem; margin-top: 0.5rem;"></span>
            </div>
        </div>
    `;
    
    // Show/hide approve/reject buttons based on status
    const approveBtn = document.getElementById('approveBtn');
    const rejectBtn = document.getElementById('rejectBtn');
    
    if (approveBtn && rejectBtn) {
        if (selectedApplication.status === 'PENDING_COMPANY') {
            // Already approved - hide action buttons
            approveBtn.style.display = 'none';
            rejectBtn.style.display = 'none';
        } else {
            // Show buttons for PENDING_SUPERVISOR or SUBMITTED
            approveBtn.style.display = 'inline-flex';
            rejectBtn.style.display = 'inline-flex';
        }
    }
    
    // Show modal
    const modal = document.getElementById('reviewModal');
    if (modal) {
        modal.classList.add('active');
        modal.style.display = 'flex';
    } else {
        console.error('Review modal not found');
    }
}

/**
 * Close review modal
 */
function closeReviewModal() {
    const modal = document.getElementById('reviewModal');
    if (modal) {
        modal.classList.remove('active');
        modal.style.display = 'none';
    }
    selectedApplication = null;
    const notesField = document.getElementById('reviewNotes');
    if (notesField) {
        notesField.value = '';
        clearFieldError('reviewNotes');
    }
    
    // Reset buttons visibility
    const approveBtn = document.getElementById('approveBtn');
    const rejectBtn = document.getElementById('rejectBtn');
    if (approveBtn) approveBtn.style.display = 'inline-flex';
    if (rejectBtn) rejectBtn.style.display = 'inline-flex';
    
    // Hide alert when modal closes
    if (typeof hideAlert === 'function') {
        hideAlert();
    }
}

/**
 * Approve application
 */
async function approveApplication() {
    if (!selectedApplication) return;

    try {
        showAlert('Approving application...', 'info');
        
        const notes = document.getElementById('reviewNotes').value.trim();
        const requestBody = notes ? { notes } : {};
        
        const response = await apiRequest(
            API_ENDPOINTS.SUPERVISOR.REVIEW_APPLICATION(selectedApplication.id) + '?approve=true',
            {
                method: 'PUT',
                body: JSON.stringify(requestBody)
            }
        );
        
        if (response.success) {
            showAlert('Application approved and forwarded to company successfully!', 'success');
            closeReviewModal();
            await loadApplications();
        } else {
            showAlert(response.message || 'Failed to approve application', 'error');
        }
    } catch (error) {
        console.error('Error approving application:', error);
        showAlert(error.message || 'Failed to approve application. Please try again.', 'error');
    }
}

/**
 * Reject application
 */
async function rejectApplication() {
    if (!selectedApplication) return;

    const notesFieldId = 'reviewNotes';
    const notesField = document.getElementById(notesFieldId);
    const notes = notesField ? notesField.value.trim() : '';

    // Clear previous errors
    clearFieldError(notesFieldId);

    // Validate notes for rejection
    if (!notes) {
        showFieldError(notesFieldId, 'Please write a note explaining the reason for rejection');
        showAlert('Please write a note explaining the reason for rejection', 'error');
        if (notesField) {
            notesField.focus();
        }
        return;
    }

    if (!confirm('Are you sure you want to reject this application?')) {
        return;
    }

    try {
        showAlert('Rejecting application...', 'info');
        
        const response = await apiRequest(
            API_ENDPOINTS.SUPERVISOR.REVIEW_APPLICATION(selectedApplication.id) + '?approve=false',
            {
                method: 'PUT',
                body: JSON.stringify({ notes })
            }
        );
        
        if (response.success) {
            showAlert('Application rejected successfully', 'success');
            closeReviewModal();
            await loadApplications();
        } else {
            showAlert(response.message || 'Failed to reject application', 'error');
        }
    } catch (error) {
        console.error('Error rejecting application:', error);
        showAlert(error.message || 'Failed to reject application. Please try again.', 'error');
    }
}

/**
 * View CV
 */
function viewCV(applicationId) {
    const app = allApplications.find(a => a.id === applicationId);
    if (app && app.cvUrl) {
        window.open(app.cvUrl, '_blank');
    } else {
        showAlert('CV not available', 'error');
    }
}

/**
 * Format date
 */
function formatDate(dateString) {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
}

/**
 * Get application status text for display
 */
function getApplicationStatusText(status) {
    const statusMap = {
        'SUBMITTED': 'Pending Review',
        'PENDING_SUPERVISOR': 'Pending Review',
        'PENDING_COMPANY': 'Pending Review Company',
        'UNDER_REVIEW': 'Under Review',
        'SHORTLISTED': 'Shortlisted',
        'ACCEPTED': 'Accepted',
        'REJECTED': 'Rejected',
        'WITHDRAWN': 'Withdrawn'
    };
    return statusMap[status] || status;
}

/**
 * Filter applications
 */
function filterApplications(filter) {
    currentFilter = filter;
    
    // Update active tab
    document.querySelectorAll('.filter-tab').forEach(tab => {
        tab.classList.remove('active');
    });
    const activeTab = document.querySelector(`[data-filter="${filter}"]`);
    if (activeTab) {
        activeTab.classList.add('active');
    }
    
    // Filter and display
    let filtered = allApplications;
    
    if (filter === 'new') {
        // Show PENDING_SUPERVISOR and PENDING_COMPANY (approved by supervisor)
        filtered = allApplications.filter(app => 
            app.status === 'PENDING_SUPERVISOR' || app.status === 'PENDING_COMPANY'
        );
    } else if (filter === 'all') {
        // Show all applications
        filtered = allApplications;
    }
    
    displayApplications(filtered);
}

// Make functions globally available
window.loadApplications = loadApplications;
window.openReviewModal = openReviewModal;
window.closeReviewModal = closeReviewModal;
window.approveApplication = approveApplication;
window.rejectApplication = rejectApplication;
window.viewCV = viewCV;
window.clearFieldError = clearFieldError;
window.showFieldError = showFieldError;
window.filterApplications = filterApplications;
window.startConversationWithStudent = startConversationWithStudent;

/**
 * Start conversation with student
 */
function startConversationWithStudent(studentId, studentNameParam) {
    if (!studentId) return;
    const studentName = studentNameParam ? decodeURIComponent(studentNameParam) : 'Student';
    const targetName = encodeURIComponent(studentName);
    window.location.href = `messages.html?studentId=${studentId}&studentName=${targetName}`;
}

