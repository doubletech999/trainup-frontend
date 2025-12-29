// ===== TrainUp - Supervisor Dashboard JavaScript =====

let dashboardRetryCount = 0;
const MAX_RETRIES = 3;
const RETRY_DELAY = 2000; // 2 seconds

document.addEventListener('DOMContentLoaded', async () => {
    // Check if user is logged in and is a supervisor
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

    // Check maintenance mode
    await redirectIfMaintenanceMode(userData.userType);

    // Load supervisor info
    loadSupervisorInfo(userData);

    // Load dashboard data
    await loadDashboardData();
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
        document.getElementById('welcomeName').textContent = profile.lastName;
    }
}

/**
 * Load dashboard data
 */
async function loadDashboardData() {
    try {
        // Load all data in parallel
        const [
            companiesResponse,
            internshipsResponse,
            applicationsResponse,
            studentsResponse,
            statsResponse
        ] = await Promise.all([
            getPendingCompanies(),
            getPendingInternships(),
            getPendingApplications(),
            getAllStudents(),
            getSupervisorStatistics()
        ]);

        // Update stats
        if (companiesResponse.success) {
            const companies = companiesResponse.data || [];
            document.getElementById('pendingCompanies').textContent = companies.length;
            displayPendingCompanies(companies.slice(0, 3));
        }

        if (internshipsResponse.success) {
            const internships = internshipsResponse.data || [];
            document.getElementById('pendingInternships').textContent = internships.length;
            displayPendingInternships(internships.slice(0, 3));
        }

        if (applicationsResponse.success) {
            const applications = applicationsResponse.data || [];
            document.getElementById('pendingApplications').textContent = applications.length;
            displayPendingApplications(applications.slice(0, 3));
        }

        if (studentsResponse.success) {
            const students = studentsResponse.data || [];
            document.getElementById('totalStudents').textContent = students.length;
        }

        if (statsResponse.success) {
            const stats = statsResponse.data || {};
            if (stats.summary) {
                document.getElementById('totalStudents').textContent = stats.summary.totalStudents ?? 0;
                document.getElementById('activeInternships').textContent = stats.summary.activeInternships ?? 0;
            } else {
                const activeCount = await getActiveInternshipsCount();
                document.getElementById('activeInternships').textContent = activeCount;
            }
            displayRecentActivities(stats.recentActivities || []);
        } else {
            // Fallback if stats API fails
            const activeCount = await getActiveInternshipsCount();
            document.getElementById('activeInternships').textContent = activeCount;
            displayRecentActivities([]);
        }
        
        // Reset retry count on success
        dashboardRetryCount = 0;

    } catch (error) {
        console.error('Error loading dashboard data:', error);
        
        // Handle 401 errors - redirect to login
        if (error.message.includes('401') || error.status === 401) {
            showAlert('Your session has expired. Redirecting to login...', 'error');
            setTimeout(() => {
                logout();
            }, 2000);
            return;
        }
        
        // Retry logic
        if (dashboardRetryCount < MAX_RETRIES) {
            dashboardRetryCount++;
            const retryMessage = `Failed to load dashboard data. Retrying... (${dashboardRetryCount}/${MAX_RETRIES})`;
            showAlert(retryMessage, 'warning');
            
            // Retry after delay
            setTimeout(() => {
                loadDashboardData();
            }, RETRY_DELAY);
        } else {
            // Max retries reached
            showAlert('Failed to load dashboard data after multiple attempts. Please check your connection.', 'error');
            dashboardRetryCount = 0;
        }
    }
}

/**
 * Get pending companies
 */
async function getPendingCompanies() {
    return await apiRequest('/supervisor/companies/pending', {
        method: 'GET'
    });
}

/**
 * Get pending internships
 */
async function getPendingInternships() {
    return await apiRequest('/supervisor/internships/pending', {
        method: 'GET'
    });
}

/**
 * Get pending applications
 */
async function getPendingApplications() {
    return await apiRequest('/supervisor/applications/pending', {
        method: 'GET'
    });
}

/**
 * Get all students
 */
async function getAllStudents() {
    return await apiRequest('/supervisor/students', {
        method: 'GET'
    });
}

/**
 * Get active internships count
 */
async function getActiveInternshipsCount() {
    try {
        const response = await getAllInternships();
        if (response.success) {
            return response.data.filter(i => i.status === 'ACTIVE').length;
        }
    } catch (error) {
        console.error('Error getting active internships:', error);
    }
    return 0;
}

/**
 * Display recent student activities
 */
function displayRecentActivities(activities) {
    const container = document.getElementById('recentActivities');
    if (!container) return;

    if (!activities.length) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-clipboard-check"></i>
                <h3>No Recent Activity</h3>
                <p>Student updates will appear here as soon as you have new activity.</p>
            </div>
        `;
        return;
    }

    container.innerHTML = activities.map(activity => {
        const statusClass = (activity.status || 'info').toLowerCase().replace(/_/g, '-');
        return `
            <div class="activity-item">
                <div>
                    <strong>${activity.title || 'Student Activity'}</strong>
                    <p class="activity-description">${activity.description || ''}</p>
                    <div class="activity-meta">
                        <span class="status-badge ${statusClass}">${activity.status || 'UPDATE'}</span>
                        <span><i class="fas fa-clock"></i> ${formatDateTime(activity.timestamp)}</span>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

function formatDateTime(timestamp) {
    if (!timestamp) return 'N/A';
    const date = new Date(timestamp);
    if (Number.isNaN(date.getTime())) {
        return timestamp;
    }
    return date.toLocaleString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

/**
 * Display pending companies
 */
function displayPendingCompanies(companies) {
    const container = document.getElementById('pendingCompaniesList');

    if (companies.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-check-circle"></i>
                <h3>All Caught Up!</h3>
                <p>No companies pending verification</p>
            </div>
        `;
        return;
    }

    container.innerHTML = companies.map(company => {
        const profile = company.companyProfile || {};
        const initials = profile.companyName ? profile.companyName.substring(0, 2).toUpperCase() : 'C';
        
        return `
            <div class="internship-card">
                <div class="internship-header">
                    <div class="company-logo">${initials}</div>
                    <div class="internship-title">
                        <h3>${profile.companyName || 'Company'}</h3>
                        <p class="company-name">${profile.industry || 'Industry'}</p>
                    </div>
                    <span class="status-badge submitted">Pending</span>
                </div>

                <div class="internship-meta">
                    <div class="meta-item">
                        <i class="fas fa-map-marker-alt"></i>
                        <span>${profile.location || 'N/A'}</span>
                    </div>
                    <div class="meta-item">
                        <i class="fas fa-users"></i>
                        <span>${profile.companySize || 'N/A'} employees</span>
                    </div>
                    <div class="meta-item">
                        <i class="fas fa-envelope"></i>
                        <span>${company.email || 'N/A'}</span>
                    </div>
                    ${profile.website ? `
                        <div class="meta-item">
                            <i class="fas fa-globe"></i>
                            <a href="${profile.website}" target="_blank" style="color: var(--primary-color);">
                                Website
                            </a>
                        </div>
                    ` : ''}
                </div>

                ${profile.description ? `
                    <p style="margin: 1rem 0; color: var(--text-secondary); line-height: 1.6;">
                        ${profile.description.substring(0, 150)}${profile.description.length > 150 ? '...' : ''}
                    </p>
                ` : ''}

                <div class="internship-footer">
                    <div class="internship-actions">
                        <button class="btn btn-outline btn-sm" onclick="rejectCompany('${company.id}')">
                            <i class="fas fa-times"></i>
                            Reject
                        </button>
                        <button class="btn btn-primary btn-sm" onclick="approveCompany('${company.id}')">
                            <i class="fas fa-check"></i>
                            Approve
                        </button>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

/**
 * Display pending applications
 */
function displayPendingApplications(applications) {
    const container = document.getElementById('pendingApplicationsList');

    if (applications.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-check-circle"></i>
                <h3>All Caught Up!</h3>
                <p>No applications pending review</p>
            </div>
        `;
        return;
    }

    container.innerHTML = applications.map(app => {
        const student = app.student || {};
        const internship = app.internship || {};
        const company = internship.company || {};
        const studentInitials = (student.firstName?.[0] || '') + (student.lastName?.[0] || '') || 'S';
        
        return `
            <div class="internship-card">
                <div class="internship-header">
                    <div class="company-logo">${studentInitials}</div>
                    <div class="internship-title">
                        <h3>${student.firstName || ''} ${student.lastName || ''}</h3>
                        <p class="company-name">${internship.title || 'Internship'} at ${company.name || 'Company'}</p>
                    </div>
                    <span class="status-badge submitted">Pending Review</span>
                </div>

                <div class="internship-meta">
                    <div class="meta-item">
                        <i class="fas fa-university"></i>
                        <span>${student.university || 'N/A'}</span>
                    </div>
                    <div class="meta-item">
                        <i class="fas fa-graduation-cap"></i>
                        <span>${student.major || 'N/A'}</span>
                    </div>
                    <div class="meta-item">
                        <i class="fas fa-calendar"></i>
                        <span>Applied: ${formatDate(app.appliedDate)}</span>
                    </div>
                </div>

                ${app.coverLetter ? `
                    <p style="margin: 1rem 0; color: var(--text-secondary); line-height: 1.6;">
                        ${app.coverLetter.substring(0, 150)}${app.coverLetter.length > 150 ? '...' : ''}
                    </p>
                ` : ''}

                <div class="internship-footer">
                    <div class="internship-actions">
                        <button class="btn btn-outline btn-sm" onclick="viewApplicationDetails('${app.id}')">
                            <i class="fas fa-eye"></i>
                            View Details
                        </button>
                        <button class="btn btn-primary btn-sm" onclick="reviewApplication('${app.id}')">
                            <i class="fas fa-check"></i>
                            Review
                        </button>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

/**
 * Display pending internships
 */
function displayPendingInternships(internships) {
    const container = document.getElementById('pendingInternshipsList');

    if (internships.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-check-circle"></i>
                <h3>All Caught Up!</h3>
                <p>No internships pending review</p>
            </div>
        `;
        return;
    }

    container.innerHTML = internships.map(internship => {
        const company = internship.company || {};
        const companyInitials = company.name ? company.name.substring(0, 2).toUpperCase() : 'C';
        
        return `
            <div class="internship-card">
                <div class="internship-header">
                    <div class="company-logo">${companyInitials}</div>
                    <div class="internship-title">
                        <h3>${internship.title}</h3>
                        <p class="company-name">${company.name || 'Company'}</p>
                    </div>
                    <span class="status-badge submitted">Pending Review</span>
                </div>

                <p style="margin-bottom: 1rem; color: var(--text-secondary);">
                    ${internship.description.substring(0, 150)}${internship.description.length > 150 ? '...' : ''}
                </p>

                <div class="internship-meta">
                    <div class="meta-item">
                        <i class="fas fa-map-marker-alt"></i>
                        <span>${internship.location}</span>
                    </div>
                    <div class="meta-item">
                        <i class="fas fa-clock"></i>
                        <span>${internship.duration} months</span>
                    </div>
                    <div class="meta-item">
                        <i class="fas fa-users"></i>
                        <span>${internship.numberOfPositions} positions</span>
                    </div>
                    <div class="meta-item">
                        <i class="fas fa-calendar"></i>
                        <span>Deadline: ${formatDate(internship.applicationDeadline)}</span>
                    </div>
                </div>

                ${internship.skills && internship.skills.length > 0 ? `
                    <div class="internship-tags">
                        ${internship.skills.slice(0, 4).map(skill => 
                            `<span class="tag">${skill}</span>`
                        ).join('')}
                    </div>
                ` : ''}

                <div class="internship-footer">
                    <div class="internship-actions">
                        <button class="btn btn-outline btn-sm" onclick="viewInternshipDetails('${internship.id}')">
                            <i class="fas fa-eye"></i>
                            View Details
                        </button>
                        <button class="btn btn-outline btn-sm" onclick="rejectInternship('${internship.id}')">
                            <i class="fas fa-times"></i>
                            Reject
                        </button>
                        <button class="btn btn-primary btn-sm" onclick="approveInternship('${internship.id}')">
                            <i class="fas fa-check"></i>
                            Approve
                        </button>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

/**
 * Approve company
 */
async function approveCompany(companyId) {
    if (!confirm('Are you sure you want to approve this company?')) {
        return;
    }

    try {
        showAlert('Approving company...', 'info');
        
        const response = await apiRequest(`/supervisor/companies/${companyId}/verify?approve=true`, {
            method: 'PUT'
        });

        if (response.success) {
            showAlert('Company approved successfully!', 'success');
            await loadDashboardData();
        } else {
            showAlert(response.message || 'Failed to approve company', 'error');
        }
    } catch (error) {
        console.error('Error approving company:', error);
        showAlert(error.message || 'Failed to approve company', 'error');
    }
}

/**
 * Reject company
 */
async function rejectCompany(companyId) {
    if (!confirm('Are you sure you want to reject this company?')) {
        return;
    }

    try {
        showAlert('Rejecting company...', 'info');
        
        const response = await apiRequest(`/supervisor/companies/${companyId}/verify?approve=false`, {
            method: 'PUT'
        });

        if (response.success) {
            showAlert('Company rejected successfully!', 'success');
            await loadDashboardData();
        } else {
            showAlert(response.message || 'Failed to reject company', 'error');
        }
    } catch (error) {
        console.error('Error rejecting company:', error);
        showAlert(error.message || 'Failed to reject company', 'error');
    }
}

/**
 * Approve internship
 */
async function approveInternship(internshipId) {
    if (!confirm('Are you sure you want to approve this internship?')) {
        return;
    }

    try {
        showAlert('Approving internship...', 'info');
        
        const response = await apiRequest(`/supervisor/internships/${internshipId}/review?approve=true`, {
            method: 'PUT'
        });

        if (response.success) {
            showAlert('Internship approved successfully!', 'success');
            await loadDashboardData();
        } else {
            showAlert(response.message || 'Failed to approve internship', 'error');
        }
    } catch (error) {
        console.error('Error approving internship:', error);
        showAlert(error.message || 'Failed to approve internship', 'error');
    }
}

/**
 * Reject internship
 */
async function rejectInternship(internshipId) {
    const notes = prompt('Please provide a reason for rejection:');
    
    if (!notes) {
        showAlert('Rejection reason is required', 'error');
        return;
    }

    try {
        showAlert('Rejecting internship...', 'info');
        
        const response = await apiRequest(
            `/supervisor/internships/${internshipId}/review?approve=false&notes=${encodeURIComponent(notes)}`, 
            {
                method: 'PUT'
            }
        );

        if (response.success) {
            showAlert('Internship rejected successfully!', 'success');
            await loadDashboardData();
        } else {
            showAlert(response.message || 'Failed to reject internship', 'error');
        }
    } catch (error) {
        console.error('Error rejecting internship:', error);
        showAlert(error.message || 'Failed to reject internship', 'error');
    }
}

/**
 * View internship details
 */
function viewInternshipDetails(internshipId) {
    window.location.href = `internship-details.html?id=${internshipId}`;
}

/**
 * View application details
 */
function viewApplicationDetails(applicationId) {
    window.location.href = `applications.html#${applicationId}`;
}

/**
 * Review application - redirect to applications page
 */
function reviewApplication(applicationId) {
    window.location.href = `applications.html#${applicationId}`;
}

/**
 * Format date helper
 */
function formatDate(dateString) {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) {
        return dateString;
    }
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

/**
 * Refresh supervisor dashboard manually
 */
async function refreshSupervisorDashboard() {
    const button = document.getElementById('supervisorRefreshBtn');
    const originalLabel = button ? button.innerHTML : null;

    if (button) {
        button.disabled = true;
        button.innerHTML = 'Refreshing...';
    }

    showAlert('Refreshing dashboard...', 'info');

    try {
        await loadDashboardData();
        showAlert('Dashboard updated successfully!', 'success');
    } catch (error) {
        console.error('Error refreshing supervisor dashboard:', error);
        showAlert('Unable to refresh dashboard. Please try again.', 'error');
    } finally {
        if (button) {
            button.disabled = false;
            button.innerHTML = originalLabel || 'Refresh';
        }
    }
}

// Make functions globally available
window.refreshSupervisorDashboard = refreshSupervisorDashboard;
window.viewApplicationDetails = viewApplicationDetails;
window.reviewApplication = reviewApplication;
