// ===== TrainUp - Company Application Details JavaScript =====

let currentApplication = null;

document.addEventListener('DOMContentLoaded', async () => {
    // Check authentication
    if (!isLoggedIn()) {
        window.location.href = '../../pages/auth/login.html';
        return;
    }

    const userData = getUserData();
    if (userData.userType !== 'COMPANY') {
        showAlert('Access denied. Companies only.', 'error');
        setTimeout(() => logout(), 2000);
        return;
    }

    // Load company info
    loadCompanyInfo(userData);

    // Get application ID from URL
    const urlParams = new URLSearchParams(window.location.search);
    const applicationId = urlParams.get('id');

    if (!applicationId) {
        showAlert('Invalid application ID', 'error');
        setTimeout(() => window.location.href = 'applications.html', 2000);
        return;
    }

    // Load application details
    await loadApplicationDetails(applicationId);
});

/**
 * Load company info
 */
function loadCompanyInfo(userData) {
    const profile = userData.profile;
    
    if (profile) {
        const companyName = profile.companyName;
        const initials = companyName.substring(0, 2).toUpperCase();
        
        document.getElementById('companyName').textContent = companyName;
        document.getElementById('userEmail').textContent = userData.email;
        document.getElementById('userAvatar').textContent = initials;
    }
}

/**
 * Load application details
 */
async function loadApplicationDetails(applicationId) {
    try {
        // Get application by ID directly
        const response = await apiRequest(`/applications/${applicationId}`, {
            method: 'GET'
        });

        if (response.success && response.data) {
            currentApplication = response.data;
            
            // Display application
            displayApplication(currentApplication);
            
            document.getElementById('loadingState').style.display = 'none';
            document.getElementById('applicationDetails').style.display = 'block';
        } else {
            throw new Error(response.message || 'Failed to load application');
        }

    } catch (error) {
        console.error('Error loading application:', error);
        
        // Check if error message contains "Student not found"
        let errorMessage = error.message || 'Failed to load application details';
        if (errorMessage.includes('Student not found') || errorMessage.includes('student')) {
            errorMessage = 'Student information is missing for this application. The student may have been deleted or the application data is incomplete.';
        }
        
        document.getElementById('loadingState').innerHTML = `
            <div class="empty-state">
                <i class="fas fa-exclamation-circle"></i>
                <h3>Error Loading Application</h3>
                <p>${errorMessage}</p>
                <a href="applications.html" class="btn btn-primary">
                    Back to Applications
                </a>
            </div>
        `;
    }
}

/**
 * Display application details
 */
function displayApplication(application) {
    const student = application.student || {};
    const internship = application.internship || {};
    const status = application.status || 'SUBMITTED';
    const statusClass = status.toLowerCase().replace('_', '-');
    
    // Check if student data exists
    if (!student || (!student.firstName && !student.lastName)) {
        document.getElementById('loadingState').innerHTML = `
            <div class="empty-state">
                <i class="fas fa-exclamation-circle"></i>
                <h3>Error Loading Application</h3>
                <p>Student information is missing for this application</p>
                <a href="applications.html" class="btn btn-primary">
                    Back to Applications
                </a>
            </div>
        `;
        return;
    }
    
    const statusColors = {
        'submitted': { bg: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6', icon: 'fa-paper-plane' },
        'pending-supervisor': { bg: 'rgba(245, 158, 11, 0.1)', color: '#f59e0b', icon: 'fa-clock' },
        'pending-company': { bg: 'rgba(245, 158, 11, 0.1)', color: '#f59e0b', icon: 'fa-clock' },
        'under-review': { bg: 'rgba(245, 158, 11, 0.1)', color: '#f59e0b', icon: 'fa-clock' },
        'shortlisted': { bg: 'rgba(139, 92, 246, 0.1)', color: '#8b5cf6', icon: 'fa-star' },
        'accepted': { bg: 'rgba(34, 197, 94, 0.1)', color: '#22c55e', icon: 'fa-check-circle' },
        'rejected': { bg: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', icon: 'fa-times-circle' },
        'withdrawn': { bg: 'rgba(107, 114, 128, 0.1)', color: '#6b7280', icon: 'fa-ban' }
    };
    
    const statusInfo = statusColors[statusClass] || statusColors['submitted'];
    const initials = getInitials(student.firstName, student.lastName);
    
    const html = `
        <div class="content-section">
            <!-- Application Header -->
            <div style="background: var(--primary-gradient-elegant); color: white; padding: 2rem; border-radius: var(--radius-lg); margin-bottom: 2rem;">
                <div style="display: flex; justify-content: space-between; align-items: start; flex-wrap: wrap; gap: 1rem;">
                    <div style="display: flex; gap: 1.5rem; align-items: center;">
                        <div style="width: 80px; height: 80px; background: rgba(255, 255, 255, 0.2); border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 2rem; font-weight: 700;">
                            ${initials}
                        </div>
                        <div>
                            <h2 style="color: white; margin-bottom: 0.5rem;">${student.firstName || ''} ${student.lastName || ''}</h2>
                            <p style="font-size: 1.125rem; opacity: 0.95; margin-bottom: 0.5rem;">
                                <i class="fas fa-graduation-cap"></i> ${student.university || 'University'} - ${student.major || 'Major'}
                            </p>
                            <p style="opacity: 0.9; font-size: 0.9375rem;">
                                <i class="fas fa-calendar"></i> Applied on ${formatDate(application.appliedDate || application.appliedAt)}
                            </p>
                        </div>
                    </div>
                    <div style="background: rgba(255, 255, 255, 0.2); padding: 1rem 1.5rem; border-radius: var(--radius-md);">
                        <div style="display: flex; align-items: center; gap: 0.75rem;">
                            <i class="fas ${statusInfo.icon}" style="font-size: 1.5rem;"></i>
                            <div>
                                <div style="font-size: 0.875rem; opacity: 0.9;">Status</div>
                                <div style="font-size: 1.25rem; font-weight: 700;">${formatStatus(status)}</div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Student Information -->
            <div class="content-section" style="margin-bottom: 2rem;">
                <h3 style="margin-bottom: 1.5rem;">
                    <i class="fas fa-user-graduate" style="color: var(--primary-color);"></i>
                    Student Information
                </h3>
                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 1rem;">
                    <div style="padding: 1rem; background: var(--bg-secondary); border-radius: var(--radius-md);">
                        <div style="font-size: 0.875rem; color: var(--text-muted); margin-bottom: 0.5rem;">
                            <i class="fas fa-id-card"></i> Student ID
                        </div>
                        <div style="font-weight: 600; color: var(--text-primary);">
                            ${student.studentId || student.id || 'N/A'}
                        </div>
                    </div>
                    
                    <div style="padding: 1rem; background: var(--bg-secondary); border-radius: var(--radius-md);">
                        <div style="font-size: 0.875rem; color: var(--text-muted); margin-bottom: 0.5rem;">
                            <i class="fas fa-envelope"></i> Email
                        </div>
                        <div style="font-weight: 600; color: var(--text-primary);">
                            ${student.email || 'N/A'}
                        </div>
                    </div>
                    
                    <div style="padding: 1rem; background: var(--bg-secondary); border-radius: var(--radius-md);">
                        <div style="font-size: 0.875rem; color: var(--text-muted); margin-bottom: 0.5rem;">
                            <i class="fas fa-university"></i> University
                        </div>
                        <div style="font-weight: 600; color: var(--text-primary);">
                            ${student.university || 'N/A'}
                        </div>
                    </div>
                    
                    <div style="padding: 1rem; background: var(--bg-secondary); border-radius: var(--radius-md);">
                        <div style="font-size: 0.875rem; color: var(--text-muted); margin-bottom: 0.5rem;">
                            <i class="fas fa-book"></i> Major
                        </div>
                        <div style="font-weight: 600; color: var(--text-primary);">
                            ${student.major || 'N/A'}
                        </div>
                    </div>
                </div>
            </div>

            <!-- Internship Information -->
            <div class="content-section" style="margin-bottom: 2rem;">
                <h3 style="margin-bottom: 1.5rem;">
                    <i class="fas fa-briefcase" style="color: var(--primary-color);"></i>
                    Internship Information
                </h3>
                <div style="background: var(--bg-secondary); padding: 1.5rem; border-radius: var(--radius-md); margin-bottom: 1rem;">
                    <h4 style="margin-bottom: 0.75rem; color: var(--text-primary);">${internship.title || 'Internship'}</h4>
                    ${internship.description ? `
                        <p style="color: var(--text-secondary); line-height: 1.8; margin-bottom: 1rem;">${internship.description}</p>
                    ` : ''}
                </div>
                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem;">
                    ${internship.location ? `
                        <div style="padding: 1rem; background: var(--bg-secondary); border-radius: var(--radius-md);">
                            <div style="font-size: 0.875rem; color: var(--text-muted); margin-bottom: 0.5rem;">
                                <i class="fas fa-map-marker-alt"></i> Location
                            </div>
                            <div style="font-weight: 600; color: var(--text-primary);">
                                ${internship.location}
                            </div>
                        </div>
                    ` : ''}
                    
                    ${internship.duration ? `
                        <div style="padding: 1rem; background: var(--bg-secondary); border-radius: var(--radius-md);">
                            <div style="font-size: 0.875rem; color: var(--text-muted); margin-bottom: 0.5rem;">
                                <i class="fas fa-clock"></i> Duration
                            </div>
                            <div style="font-weight: 600; color: var(--text-primary);">
                                ${internship.duration} months
                            </div>
                        </div>
                    ` : ''}
                    
                    ${internship.type ? `
                        <div style="padding: 1rem; background: var(--bg-secondary); border-radius: var(--radius-md);">
                            <div style="font-size: 0.875rem; color: var(--text-muted); margin-bottom: 0.5rem;">
                                <i class="fas fa-briefcase"></i> Type
                            </div>
                            <div style="font-weight: 600; color: var(--text-primary);">
                                ${internship.type}
                            </div>
                        </div>
                    ` : ''}
                </div>
            </div>

            <!-- Cover Letter -->
            ${application.coverLetter ? `
                <div class="content-section" style="margin-bottom: 2rem;">
                    <h3 style="margin-bottom: 1.5rem;">
                        <i class="fas fa-file-alt" style="color: var(--primary-color);"></i>
                        Cover Letter
                    </h3>
                    <div style="background: var(--bg-secondary); padding: 1.5rem; border-radius: var(--radius-md);">
                        <p style="color: var(--text-secondary); line-height: 1.8; white-space: pre-wrap;">${application.coverLetter}</p>
                    </div>
                </div>
            ` : ''}

            <!-- Application Status -->
            <div class="content-section" style="margin-bottom: 2rem;">
                <h3 style="margin-bottom: 1.5rem;">
                    <i class="fas fa-info-circle" style="color: var(--primary-color);"></i>
                    Application Status
                </h3>
                <div style="display: grid; gap: 1rem;">
                    <div style="display: flex; justify-content: space-between; padding: 1rem; background: ${statusInfo.bg}; border-left: 4px solid ${statusInfo.color}; border-radius: var(--radius-md);">
                        <div>
                            <div style="font-weight: 600; color: var(--text-primary); margin-bottom: 0.25rem;">Current Status</div>
                            <div style="color: ${statusInfo.color}; font-weight: 600;">${formatStatus(status)}</div>
                        </div>
                        <i class="fas ${statusInfo.icon}" style="font-size: 2rem; color: ${statusInfo.color};"></i>
                    </div>
                    
                    ${application.companyNotes ? `
                        <div style="padding: 1rem; background: var(--bg-secondary); border-radius: var(--radius-md);">
                            <div style="font-weight: 600; color: var(--text-primary); margin-bottom: 0.5rem;">
                                <i class="fas fa-comment"></i> Your Notes
                            </div>
                            <p style="color: var(--text-secondary); line-height: 1.6;">${application.companyNotes}</p>
                        </div>
                    ` : ''}
                    
                    ${application.rejectionReason ? `
                        <div style="padding: 1rem; background: rgba(239, 68, 68, 0.1); border-left: 4px solid var(--danger-color); border-radius: var(--radius-md);">
                            <div style="font-weight: 600; color: var(--danger-color); margin-bottom: 0.5rem;">
                                <i class="fas fa-exclamation-triangle"></i> Rejection Reason
                            </div>
                            <p style="color: var(--text-secondary); line-height: 1.6;">${application.rejectionReason}</p>
                        </div>
                    ` : ''}
                </div>
            </div>

            <!-- Actions -->
            <div class="content-section">
                <h3 style="margin-bottom: 1.5rem;">
                    <i class="fas fa-cog" style="color: var(--primary-color);"></i>
                    Actions
                </h3>
                <div style="display: flex; gap: 1rem; flex-wrap: wrap;">
                    ${application.cvUrl || application.cvFileData ? `
                        <button class="btn btn-outline" onclick="viewCV('${application.id}')">
                            <i class="fas fa-file-pdf"></i>
                            View CV
                        </button>
                    ` : ''}
                    
                    <button class="btn btn-primary" onclick="openReviewModal('${application.id}')">
                        <i class="fas fa-edit"></i>
                        Review Application
                    </button>
                    
                    ${application.status === 'ACCEPTED' ? `
                        <a href="evaluate-intern.html?id=${application.id}" class="btn btn-outline">
                            <i class="fas fa-star"></i>
                            Evaluate Intern
                        </a>
                    ` : ''}
                </div>
            </div>
        </div>
    `;
    
    document.getElementById('applicationDetails').innerHTML = html;
}

/**
 * Format status for display
 */
function formatStatus(status) {
    const statusMap = {
        'SUBMITTED': 'Submitted',
        'PENDING_SUPERVISOR': 'Pending Supervisor',
        'PENDING_COMPANY': 'Pending Company',
        'UNDER_REVIEW': 'Under Review',
        'SHORTLISTED': 'Shortlisted',
        'ACCEPTED': 'Accepted',
        'REJECTED': 'Rejected',
        'WITHDRAWN': 'Withdrawn'
    };
    return statusMap[status] || status;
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
 * Get initials from name
 */
function getInitials(firstName, lastName) {
    const first = firstName ? firstName.charAt(0).toUpperCase() : '';
    const last = lastName ? lastName.charAt(0).toUpperCase() : '';
    return first + last || 'S';
}

/**
 * View CV
 */
function viewCV(applicationId) {
    // Redirect to applications page with modal open
    window.location.href = `applications.html?viewCV=${applicationId}`;
}

/**
 * Open review modal
 */
function openReviewModal(applicationId) {
    // Redirect to applications page with review modal open
    window.location.href = `applications.html?review=${applicationId}`;
}

