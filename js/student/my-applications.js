// ===== TrainUp - My Applications JavaScript =====

let allApplications = [];
let currentFilter = 'all';

document.addEventListener('DOMContentLoaded', async () => {
    // Check if user is logged in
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

    // Load user info
    loadUserInfo(userData);

    // Load applications
    await loadApplications();
});

/**
 * Load user info in sidebar
 */
function loadUserInfo(userData) {
    const profile = userData.profile;
    
    if (profile) {
        const fullName = `${profile.firstName} ${profile.lastName}`;
        const initials = getInitials(profile.firstName, profile.lastName);
        
        document.getElementById('userName').textContent = fullName;
        document.getElementById('userEmail').textContent = userData.email;
        document.getElementById('userAvatar').textContent = initials;
    }
}

/**
 * Load applications
 */
async function loadApplications() {
    try {
        const response = await getMyApplications();

        if (response.success) {
            allApplications = response.data || [];
            displayApplications(allApplications);
        } else {
            throw new Error('Failed to load applications');
        }

    } catch (error) {
        console.error('Error loading applications:', error);
        
        const container = document.getElementById('applicationsList');
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-exclamation-circle"></i>
                <h3>Error Loading Applications</h3>
                <p>Please refresh the page to try again</p>
                <button class="btn btn-primary" onclick="location.reload()">
                    Refresh Page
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
    document.getElementById('applicationsCount').textContent = applications.length;

    if (applications.length === 0) {
        const message = currentFilter === 'all' 
            ? "You haven't applied to any internships yet"
            : `No ${formatStatus(currentFilter).toLowerCase()} applications found`;
            
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-inbox"></i>
                <h3>No Applications Found</h3>
                <p>${message}</p>
                ${currentFilter === 'all' ? `
                    <a href="internships.html" class="btn btn-primary">Browse Internships</a>
                ` : ''}
            </div>
        `;
        return;
    }

    container.innerHTML = applications.map((app, index) => {
        // ✅ Get internship info from nested object
        const internship = app.internship || {};
        const company = internship.company || {};
        const companyInitials = company.name ? company.name.substring(0, 2).toUpperCase() : 'C';
        const companyNameParam = encodeURIComponent(company.name || 'Company');
        const hasDetails = app.coverLetter || app.companyNotes || app.rejectionReason || app.cvUrl;
        const cardId = `app-card-${index}`;
        
        return `
            <div class="application-card-accordion">
                <div class="application-card-header" onclick="toggleApplicationDetails('${cardId}')">
                    <div style="display: flex; align-items: center; gap: 1rem; flex: 1;">
                    <div class="company-logo">${companyInitials}</div>
                        <div class="internship-title" style="flex: 1;">
                        <h3>${internship.title || 'Internship'}</h3>
                        <p class="company-name">${company.name || 'Company'} • Applied on ${formatDate(app.appliedDate)}</p>
                        </div>
                    </div>
                    <div style="display: flex; align-items: center; gap: 1rem;">
                    <span class="status-badge ${getStatusClass(app.status)}">
                            ${app.status === 'REJECTED' ? '<i class="fas fa-info-circle" style="margin-right: 0.25rem;"></i>' : ''}
                        ${formatStatus(app.status)}
                    </span>
                        ${hasDetails ? `
                            <button class="expand-btn" id="expand-btn-${cardId}">
                                <i class="fas fa-chevron-down"></i>
                            </button>
                        ` : ''}
                    </div>
                </div>

                <div class="application-card-body" id="${cardId}" style="display: none;">
                    <div class="internship-meta" style="margin: 1rem 0;">
                    <div class="meta-item">
                        <i class="fas fa-map-marker-alt"></i>
                        <span>${internship.location || 'N/A'}</span>
                    </div>
                    <div class="meta-item">
                        <i class="fas fa-clock"></i>
                        <span>${internship.duration || 0} months</span>
                    </div>
                    ${app.reviewedDate ? `
                        <div class="meta-item">
                            <i class="fas fa-calendar-check"></i>
                            <span>Reviewed ${formatDate(app.reviewedDate)}</span>
                        </div>
                    ` : ''}
                </div>

                ${app.coverLetter ? `
                        <div class="application-detail-section">
                            <div class="detail-header" onclick="toggleDetailSection('cover-letter-${index}')">
                                <strong>
                                    <i class="fas fa-file-alt"></i> Your Cover Letter
                        </strong>
                                <i class="fas fa-chevron-down"></i>
                            </div>
                            <div class="detail-content" id="cover-letter-${index}" style="display: none;">
                                <p>${app.coverLetter}</p>
                            </div>
                    </div>
                ` : ''}

                ${app.companyNotes ? `
                        <div class="application-detail-section">
                            <div class="detail-header" onclick="toggleDetailSection('company-notes-${index}')">
                                <strong>
                                    <i class="fas fa-comment"></i> Company Notes
                        </strong>
                                <i class="fas fa-chevron-down"></i>
                            </div>
                            <div class="detail-content" id="company-notes-${index}" style="display: none;">
                                <p>${app.companyNotes}</p>
                            </div>
                    </div>
                ` : ''}

                ${app.rejectionReason ? `
                        <div class="application-detail-section rejection-section">
                            <div class="detail-header" onclick="toggleDetailSection('rejection-${index}')">
                                <strong>
                                    <i class="fas fa-info-circle"></i> Feedback
                        </strong>
                                <i class="fas fa-chevron-down"></i>
                            </div>
                            <div class="detail-content" id="rejection-${index}" style="display: none;">
                                <p>${app.rejectionReason}</p>
                            </div>
                    </div>
                ` : ''}

                    <div class="internship-footer" style="margin-top: 1rem; padding-top: 1rem; border-top: 1px solid var(--border-color);">
                        <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem;">
                    <div class="meta-item">
                        ${app.cvUrl ? `
                            <a href="${app.cvUrl}" target="_blank" style="color: var(--primary-color);">
                                <i class="fas fa-file-pdf"></i> View CV
                            </a>
                        ` : ''}
                    </div>
                    <div class="internship-actions">
                        <a href="internship-details.html?id=${internship.id}" class="btn btn-outline btn-sm">
                            <i class="fas fa-eye"></i>
                            View Internship
                        </a>
                        <button class="btn btn-outline btn-sm" onclick="startConversationWithSupervisor()">
                            <i class="fas fa-user-tie"></i>
                            Message Supervisor
                        </button>
                        ${canWithdraw(app.status) ? `
                            <button class="btn btn-outline btn-sm" onclick="withdrawApplication('${app.id}')" style="color: var(--danger-color); border-color: var(--danger-color);">
                                <i class="fas fa-times"></i>
                                Withdraw
                            </button>
                        ` : ''}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

/**
 * Filter applications
 */
function filterApplications(status) {
    currentFilter = status;
    
    // Update active tab
    document.querySelectorAll('.filter-tab').forEach(tab => {
        tab.classList.remove('active');
    });
    document.querySelector(`[data-filter="${status}"]`).classList.add('active');
    
    // Filter and display
    let filtered = allApplications;
    
    if (status !== 'all') {
        filtered = allApplications.filter(app => app.status === status);
    }
    
    displayApplications(filtered);
}

/**
 * Get CSS class for status badge
 */
function getStatusClass(status) {
    const classMap = {
        'SUBMITTED': 'submitted',
        'UNDER_REVIEW': 'under-review',
        'SHORTLISTED': 'shortlisted',
        'ACCEPTED': 'accepted',
        'REJECTED': 'rejected',
        'WITHDRAWN': 'withdrawn'
    };
    return classMap[status] || 'submitted';
}

/**
 * Format status for display
 */
function formatStatus(status) {
    const statusMap = {
        'SUBMITTED': 'Submitted',
        'UNDER_REVIEW': 'Under Review',
        'SHORTLISTED': 'Shortlisted',
        'ACCEPTED': 'Accepted',
        'REJECTED': 'Rejected',
        'WITHDRAWN': 'Withdrawn'
    };
    return statusMap[status] || status;
}

/**
 * Check if application can be withdrawn
 */
function canWithdraw(status) {
    return status === 'SUBMITTED' || status === 'UNDER_REVIEW';
}

/**
 * Withdraw application - ✅ READY FOR BACKEND IMPLEMENTATION
 */
async function withdrawApplication(applicationId) {
    if (!confirm('Are you sure you want to withdraw this application?')) {
        return;
    }
    
    try {
        // ✅ Call withdraw endpoint when backend is ready
        const response = await apiRequest(`/applications/${applicationId}/withdraw`, {
            method: 'DELETE'
        });
        
        if (response.success) {
            showAlert('Application withdrawn successfully', 'success');
            // Reload applications
            await loadApplications();
        } else {
            showAlert(response.message || 'Failed to withdraw application', 'error');
        }
    } catch (error) {
        console.error('Error withdrawing application:', error);
        // ❌ Backend endpoint not implemented yet
        showAlert('Withdraw feature will be available soon!', 'info');
    }
}

/**
 * Toggle application details (accordion)
 */
function toggleApplicationDetails(cardId) {
    const cardBody = document.getElementById(cardId);
    const expandBtn = document.getElementById(`expand-btn-${cardId}`);
    
    if (!cardBody) return;
    
    const isVisible = cardBody.style.display !== 'none';
    
    if (isVisible) {
        cardBody.style.display = 'none';
        if (expandBtn) {
            expandBtn.querySelector('i').classList.remove('fa-chevron-up');
            expandBtn.querySelector('i').classList.add('fa-chevron-down');
        }
    } else {
        cardBody.style.display = 'block';
        if (expandBtn) {
            expandBtn.querySelector('i').classList.remove('fa-chevron-down');
            expandBtn.querySelector('i').classList.add('fa-chevron-up');
        }
    }
}

/**
 * Toggle detail section
 */
function toggleDetailSection(sectionId) {
    const section = document.getElementById(sectionId);
    if (!section) return;
    
    const isVisible = section.style.display !== 'none';
    section.style.display = isVisible ? 'none' : 'block';
    
    // Update chevron icon
    const header = section.previousElementSibling;
    if (header) {
        const icon = header.querySelector('.fa-chevron-down, .fa-chevron-up');
        if (icon) {
            icon.classList.toggle('fa-chevron-down');
            icon.classList.toggle('fa-chevron-up');
        }
    }
}

// Make functions globally available
window.filterApplications = filterApplications;
window.withdrawApplication = withdrawApplication;
window.startConversationWithSupervisor = startConversationWithSupervisor;
window.toggleApplicationDetails = toggleApplicationDetails;
window.toggleDetailSection = toggleDetailSection;

/**
 * Start conversation with supervisor
 */
async function startConversationWithSupervisor() {
    try {
        // Get supervisor information
        const response = await apiRequest(API_ENDPOINTS.STUDENTS.MY_SUPERVISOR, {
            method: 'GET'
        });

        if (response.success && response.data) {
            const supervisor = response.data;
            const supervisorId = supervisor.id;
            const supervisorProfile = supervisor.supervisorProfile || {};
            const supervisorName = supervisorProfile.firstName && supervisorProfile.lastName
                ? `${supervisorProfile.firstName} ${supervisorProfile.lastName}`
                : supervisor.email.split('@')[0];
            const targetName = encodeURIComponent(supervisorName);
            
            window.location.href = `messages.html?supervisorId=${supervisorId}&supervisorName=${targetName}`;
        } else {
            showAlert('Supervisor not found. Please contact support.', 'error');
        }
    } catch (error) {
        console.error('Error getting supervisor:', error);
        showAlert('Failed to get supervisor information. Please try again.', 'error');
    }
}
