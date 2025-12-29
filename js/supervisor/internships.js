// ===== TrainUp - Supervisor Internships JavaScript =====

let allInternships = [];
let filteredInternships = [];
let selectedInternship = null;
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

    // Load internships
    await loadInternships();
    
    // Setup filter tabs styling
    setupFilterTabs();
});

/**
 * Load supervisor info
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
 * Load internships
 */
async function loadInternships(status = 'all') {
    try {
        const url = status === 'all' || !status 
            ? '/supervisor/internships?status=all'
            : `/supervisor/internships?status=${status}`;
            
        const response = await apiRequest(url, {
            method: 'GET'
        });

        if (response.success) {
            allInternships = response.data || [];
            updateFilterCounts();
            filterInternships(currentFilter);
        } else {
            throw new Error('Failed to load internships');
        }

    } catch (error) {
        console.error('Error loading internships:', error);
        
        const container = document.getElementById('internshipsList');
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-exclamation-circle"></i>
                <h3>Error Loading Internships</h3>
                <p>Please refresh the page to try again</p>
                <button class="btn btn-primary" onclick="location.reload()">
                    Refresh Page
                </button>
            </div>
        `;
    }
}

/**
 * Filter internships by status
 */
function filterInternships(status) {
    currentFilter = status;
    
    // Update active tab - support both old and new class names
    document.querySelectorAll('.filter-tab, .filter-tab-enhanced').forEach(tab => {
        tab.classList.remove('active');
        if (tab.dataset.status === status) {
            tab.classList.add('active');
        }
    });
    
    // Filter internships
    if (status === 'all') {
        filteredInternships = allInternships;
    } else if (status === 'archived') {
        filteredInternships = allInternships.filter(internship => {
            return internship.archived === true || (internship.status === 'COMPLETED' && internship.archived === true);
        });
    } else {
        filteredInternships = allInternships.filter(internship => {
            // Exclude archived internships from other filters
            if (internship.archived === true) {
                return false;
            }
            return internship.status && internship.status.toLowerCase() === status.toLowerCase();
        });
    }
    
    displayInternships(filteredInternships);
}

/**
 * Update filter counts
 */
function updateFilterCounts() {
    const counts = {
        all: allInternships.length,
        pending_review: allInternships.filter(i => i.status === 'PENDING_REVIEW').length,
        active: allInternships.filter(i => i.status === 'ACTIVE').length,
        completed: allInternships.filter(i => i.status === 'COMPLETED').length,
        rejected: allInternships.filter(i => i.status === 'REJECTED').length,
        archived: allInternships.filter(i => i.archived === true || (i.status === 'COMPLETED' && i.archived === true)).length
    };
    
    // Update filter tab counts
    document.getElementById('countAll').textContent = counts.all;
    document.getElementById('countPending').textContent = counts.pending_review;
    document.getElementById('countActive').textContent = counts.active;
    document.getElementById('countCompleted').textContent = counts.completed;
    document.getElementById('countRejected').textContent = counts.rejected;
    if (document.getElementById('countArchived')) {
        document.getElementById('countArchived').textContent = counts.archived;
    }
    
    // Update statistics cards
    if (document.getElementById('statTotal')) {
        document.getElementById('statTotal').textContent = counts.all;
    }
    if (document.getElementById('statPending')) {
        document.getElementById('statPending').textContent = counts.pending_review;
    }
    if (document.getElementById('statActive')) {
        document.getElementById('statActive').textContent = counts.active;
    }
    if (document.getElementById('statCompleted')) {
        document.getElementById('statCompleted').textContent = counts.completed;
    }
}

/**
 * Setup filter tabs styling (legacy support)
 */
function setupFilterTabs() {
    // This function is kept for backward compatibility
    // The new enhanced filter tabs are styled in the HTML file
}

/**
 * Display internships
 */
function displayInternships(internships) {
    const container = document.getElementById('internshipsList');
    const countElement = document.getElementById('internshipsCount');
    const pluralElement = document.getElementById('internshipsCountPlural');
    
    if (countElement) {
        countElement.textContent = internships.length;
    }
    
    if (pluralElement) {
        pluralElement.textContent = internships.length === 1 ? '' : 's';
    }
    
    // Update filtered count
    if (currentFilter !== 'all' && countElement) {
        countElement.textContent = `${internships.length}`;
    }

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
        
        const statusBadge = getStatusBadge(internship.status);
        const canArchive = internship.status === 'ACTIVE' || internship.status === 'CLOSED' || internship.status === 'COMPLETED';
        const isArchived = internship.archived === true;
        
        return `
            <div class="internship-card">
                <div class="internship-header">
                    <div class="company-logo">
                        ${companyInitials}
                    </div>
                    <div class="internship-title">
                        <h3>${internship.title}</h3>
                        <p class="company-name">${company.name || 'Company'}</p>
                    </div>
                    <div style="flex-shrink: 0;">
                        ${statusBadge}
                    </div>
                </div>

                <p style="margin: 1.25rem 0; color: var(--text-secondary); line-height: 1.7; font-size: 0.9375rem;">
                    ${internship.description.substring(0, 250)}${internship.description.length > 250 ? '...' : ''}
                </p>

                <div style="background: linear-gradient(135deg, var(--bg-secondary) 0%, #F8FAFC 100%); padding: 1.25rem; border-radius: var(--radius-lg); margin: 1.25rem 0; border: 1px solid var(--border-light);">
                    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 1.25rem;">
                        <div style="display: flex; align-items: center; gap: 0.75rem;">
                            <div style="width: 40px; height: 40px; background: #496CEB; border-radius: var(--radius-md); display: flex; align-items: center; justify-content: center; color: white; flex-shrink: 0;">
                                <i class="fas fa-map-marker-alt"></i>
                            </div>
                            <div>
                                <div style="color: var(--text-secondary); font-size: 0.8125rem; font-weight: 500; margin-bottom: 0.25rem;">Location</div>
                                <div style="color: var(--text-primary); font-weight: 600; font-size: 0.9375rem;">${internship.location}</div>
                            </div>
                        </div>
                        <div style="display: flex; align-items: center; gap: 0.75rem;">
                            <div style="width: 40px; height: 40px; background: linear-gradient(135deg, #496CEB 0%, #496CEB 100%); border-radius: var(--radius-md); display: flex; align-items: center; justify-content: center; color: white; flex-shrink: 0;">
                                <i class="fas fa-clock"></i>
                            </div>
                            <div>
                                <div style="color: var(--text-secondary); font-size: 0.8125rem; font-weight: 500; margin-bottom: 0.25rem;">Duration</div>
                                <div style="color: var(--text-primary); font-weight: 600; font-size: 0.9375rem;">${internship.duration} months</div>
                            </div>
                        </div>
                        <div style="display: flex; align-items: center; gap: 0.75rem;">
                            <div style="width: 40px; height: 40px; background: linear-gradient(135deg, #496CEB 0%, #496CEB 100%); border-radius: var(--radius-md); display: flex; align-items: center; justify-content: center; color: white; flex-shrink: 0;">
                                <i class="fas fa-users"></i>
                            </div>
                            <div>
                                <div style="color: var(--text-secondary); font-size: 0.8125rem; font-weight: 500; margin-bottom: 0.25rem;">Positions</div>
                                <div style="color: var(--text-primary); font-weight: 600; font-size: 0.9375rem;">${internship.numberOfPositions} available</div>
                            </div>
                        </div>
                        <div style="display: flex; align-items: center; gap: 0.75rem;">
                            <div style="width: 40px; height: 40px; background: linear-gradient(135deg, #496CEB 0%, #496CEB 100%); border-radius: var(--radius-md); display: flex; align-items: center; justify-content: center; color: white; flex-shrink: 0;">
                                <i class="fas fa-calendar"></i>
                            </div>
                            <div>
                                <div style="color: var(--text-secondary); font-size: 0.8125rem; font-weight: 500; margin-bottom: 0.25rem;">Deadline</div>
                                <div style="color: var(--text-primary); font-weight: 600; font-size: 0.9375rem;">${formatDate(internship.applicationDeadline)}</div>
                            </div>
                        </div>
                    </div>
                </div>

                ${internship.requirements && internship.requirements.length > 0 ? `
                    <div style="margin: 1rem 0;">
                        <strong style="display: block; margin-bottom: 0.5rem;">
                            <i class="fas fa-clipboard-check"></i> Requirements
                        </strong>
                        <ul style="list-style: none; padding: 0; display: grid; gap: 0.5rem;">
                            ${internship.requirements.slice(0, 3).map(req => `
                                <li style="display: flex; align-items: start; color: var(--text-secondary);">
                                    <i class="fas fa-check" style="color: var(--success-color); margin-right: 0.5rem; margin-top: 0.25rem;"></i>
                                    <span>${req}</span>
                                </li>
                            `).join('')}
                            ${internship.requirements.length > 3 ? `
                                <li style="color: var(--primary-color); cursor: pointer;" onclick="viewInternshipDetails('${internship.id}')">
                                    <i class="fas fa-plus"></i> View ${internship.requirements.length - 3} more requirements
                                </li>
                            ` : ''}
                        </ul>
                    </div>
                ` : ''}

                ${internship.skills && internship.skills.length > 0 ? `
                    <div class="internship-tags">
                        ${internship.skills.slice(0, 5).map(skill => 
                            `<span class="tag">${skill}</span>`
                        ).join('')}
                        ${internship.skills.length > 5 ? `
                            <span class="tag" style="background: var(--primary-color); color: white;">
                                +${internship.skills.length - 5} more
                            </span>
                        ` : ''}
                    </div>
                ` : ''}

                <div style="display: flex; align-items: center; justify-content: space-between; padding-top: 1.25rem; margin-top: 1.25rem; border-top: 1px solid var(--border-color);">
                    <div style="display: flex; align-items: center; gap: 0.5rem; color: var(--text-light); font-size: 0.875rem;">
                        <i class="fas fa-calendar-plus" style="color: var(--primary-color);"></i>
                        <span>Posted on ${formatDate(internship.createdAt)}</span>
                    </div>
                    
                    <div class="internship-actions" style="display: flex; gap: 0.75rem; flex-wrap: wrap;">
                        <button class="btn btn-outline btn-sm" onclick="viewInternshipDetails('${internship.id}')" style="display: flex; align-items: center; gap: 0.5rem;">
                            <i class="fas fa-eye"></i>
                            <span>View Details</span>
                        </button>
                        ${internship.status === 'PENDING_REVIEW' ? `
                            <button class="btn btn-outline btn-sm" onclick="quickReject('${internship.id}')" 
                                    style="border-color: var(--danger-color); color: var(--danger-color); display: flex; align-items: center; gap: 0.5rem;">
                                <i class="fas fa-times"></i>
                                <span>Reject</span>
                            </button>
                            <button class="btn btn-primary btn-sm" onclick="quickApprove('${internship.id}')" style="display: flex; align-items: center; gap: 0.5rem; background: linear-gradient(135deg, #496CEB 0%, #3A5BD9 100%);">
                                <i class="fas fa-check"></i>
                                <span>Approve & Publish</span>
                            </button>
                        ` : ''}
                        ${isArchived ? `
                            <button class="btn btn-outline btn-sm" onclick="unarchiveInternship('${internship.id}')" 
                                    style="border-color: var(--warning-color); color: var(--warning-color); display: flex; align-items: center; gap: 0.5rem;">
                                <i class="fas fa-undo"></i>
                                <span>Unarchive</span>
                            </button>
                        ` : canArchive ? `
                            <button class="btn btn-outline btn-sm" onclick="archiveInternship('${internship.id}')" 
                                    style="border-color: var(--primary-color); color: var(--primary-color); display: flex; align-items: center; gap: 0.5rem;">
                                <i class="fas fa-archive"></i>
                                <span>Archive</span>
                            </button>
                        ` : ''}
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

/**
 * View internship details in modal
 */
function viewInternshipDetails(internshipId) {
    selectedInternship = allInternships.find(i => i.id === internshipId);
    
    if (!selectedInternship) return;
    
    const company = selectedInternship.company || {};
    
    document.getElementById('internshipDetails').innerHTML = `
        <div style="text-align: center; padding: 2rem; background: linear-gradient(135deg, var(--primary-color) 0%, var(--primary-dark) 100%); color: white; border-radius: var(--radius-md); margin-bottom: 1.5rem;">
            <div style="width: 100px; height: 100px; background: white; color: var(--primary-color); border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 3rem; font-weight: 700; margin: 0 auto 1rem;">
                ${company.name ? company.name.substring(0, 2).toUpperCase() : 'C'}
            </div>
            <h2 style="color: white; margin-bottom: 0.5rem;">${selectedInternship.title}</h2>
            <p style="opacity: 0.9;">${company.name || 'Company'}</p>
        </div>

        <div style="display: grid; gap: 1.5rem;">
            <!-- Basic Information -->
            <div>
                <h3 style="margin-bottom: 1rem; padding-bottom: 0.5rem; border-bottom: 2px solid var(--primary-color);">
                    <i class="fas fa-info-circle"></i> Basic Information
                </h3>
                <div style="display: grid; gap: 0.75rem;">
                    <div style="display: flex; justify-content: space-between; padding: 0.5rem 0; border-bottom: 1px solid var(--border-color);">
                        <strong>Location:</strong>
                        <span>${selectedInternship.location}</span>
                    </div>
                    <div style="display: flex; justify-content: space-between; padding: 0.5rem 0; border-bottom: 1px solid var(--border-color);">
                        <strong>Duration:</strong>
                        <span>${selectedInternship.duration} months</span>
                    </div>
                    <div style="display: flex; justify-content: space-between; padding: 0.5rem 0; border-bottom: 1px solid var(--border-color);">
                        <strong>Positions:</strong>
                        <span>${selectedInternship.numberOfPositions} available</span>
                    </div>
                    <div style="display: flex; justify-content: space-between; padding: 0.5rem 0; border-bottom: 1px solid var(--border-color);">
                        <strong>Type:</strong>
                        <span>${selectedInternship.type || 'N/A'}</span>
                    </div>
                    <div style="display: flex; justify-content: space-between; padding: 0.5rem 0; border-bottom: 1px solid var(--border-color);">
                        <strong>Application Deadline:</strong>
                        <span>${formatDate(selectedInternship.applicationDeadline)}</span>
                    </div>
                    <div style="display: flex; justify-content: space-between; padding: 0.5rem 0;">
                        <strong>Posted:</strong>
                        <span>${formatDate(selectedInternship.createdAt)}</span>
                    </div>
                </div>
            </div>

            <!-- Description -->
            <div>
                <h3 style="margin-bottom: 1rem; padding-bottom: 0.5rem; border-bottom: 2px solid var(--primary-color);">
                    <i class="fas fa-align-left"></i> Description
                </h3>
                <p style="line-height: 1.8; color: var(--text-secondary); white-space: pre-wrap;">
                    ${selectedInternship.description}
                </p>
            </div>

            <!-- Requirements -->
            ${selectedInternship.requirements && selectedInternship.requirements.length > 0 ? `
                <div>
                    <h3 style="margin-bottom: 1rem; padding-bottom: 0.5rem; border-bottom: 2px solid var(--primary-color);">
                        <i class="fas fa-clipboard-check"></i> Requirements
                    </h3>
                    <ul style="list-style: none; padding: 0; display: grid; gap: 0.75rem;">
                        ${selectedInternship.requirements.map(req => `
                            <li style="display: flex; align-items: start; padding: 0.75rem; background: var(--bg-secondary); border-radius: var(--radius-sm);">
                                <i class="fas fa-check-circle" style="color: var(--success-color); margin-right: 0.75rem; margin-top: 0.25rem;"></i>
                                <span style="color: var(--text-secondary);">${req}</span>
                            </li>
                        `).join('')}
                    </ul>
                </div>
            ` : ''}

            <!-- Skills -->
            ${selectedInternship.skills && selectedInternship.skills.length > 0 ? `
                <div>
                    <h3 style="margin-bottom: 1rem; padding-bottom: 0.5rem; border-bottom: 2px solid var(--primary-color);">
                        <i class="fas fa-tools"></i> Required Skills
                    </h3>
                    <div style="display: flex; flex-wrap: wrap; gap: 0.5rem;">
                        ${selectedInternship.skills.map(skill => `
                            <span style="background: var(--primary-light); color: var(--primary-color); padding: 0.5rem 1rem; border-radius: var(--radius-full); font-size: 0.875rem; font-weight: 500;">
                                ${skill}
                            </span>
                        `).join('')}
                    </div>
                </div>
            ` : ''}

            <!-- Responsibilities -->
            ${selectedInternship.responsibilities && selectedInternship.responsibilities.length > 0 ? `
                <div>
                    <h3 style="margin-bottom: 1rem; padding-bottom: 0.5rem; border-bottom: 2px solid var(--primary-color);">
                        <i class="fas fa-tasks"></i> Responsibilities
                    </h3>
                    <ul style="list-style: none; padding: 0; display: grid; gap: 0.75rem;">
                        ${selectedInternship.responsibilities.map(resp => `
                            <li style="display: flex; align-items: start; padding: 0.75rem; background: var(--bg-secondary); border-radius: var(--radius-sm);">
                                <i class="fas fa-arrow-right" style="color: var(--primary-color); margin-right: 0.75rem; margin-top: 0.25rem;"></i>
                                <span style="color: var(--text-secondary);">${resp}</span>
                            </li>
                        `).join('')}
                    </ul>
                </div>
            ` : ''}

            <!-- Benefits -->
            ${selectedInternship.benefits && selectedInternship.benefits.length > 0 ? `
                <div>
                    <h3 style="margin-bottom: 1rem; padding-bottom: 0.5rem; border-bottom: 2px solid var(--primary-color);">
                        <i class="fas fa-gift"></i> Benefits
                    </h3>
                    <ul style="list-style: none; padding: 0; display: grid; gap: 0.75rem;">
                        ${selectedInternship.benefits.map(benefit => `
                            <li style="display: flex; align-items: start; padding: 0.75rem; background: #F0F9FF; border-radius: var(--radius-sm); border-left: 4px solid var(--info-color);">
                                <i class="fas fa-star" style="color: var(--warning-color); margin-right: 0.75rem; margin-top: 0.25rem;"></i>
                                <span style="color: var(--text-secondary);">${benefit}</span>
                            </li>
                        `).join('')}
                    </ul>
                </div>
            ` : ''}

            <!-- Company Information -->
            <div>
                <h3 style="margin-bottom: 1rem; padding-bottom: 0.5rem; border-bottom: 2px solid var(--primary-color);">
                    <i class="fas fa-building"></i> About Company
                </h3>
                <div style="background: var(--bg-secondary); padding: 1.5rem; border-radius: var(--radius-md);">
                    <h4 style="margin-bottom: 0.75rem;">${company.name || 'Company'}</h4>
                    ${company.description ? `
                        <p style="color: var(--text-secondary); line-height: 1.6; margin-bottom: 1rem;">
                            ${company.description}
                        </p>
                    ` : ''}
                    <div style="display: grid; gap: 0.5rem; color: var(--text-secondary); font-size: 0.875rem;">
                        ${company.industry ? `<div><i class="fas fa-industry"></i> ${company.industry}</div>` : ''}
                        ${company.location ? `<div><i class="fas fa-map-marker-alt"></i> ${company.location}</div>` : ''}
                        ${company.website ? `
                            <div>
                                <i class="fas fa-globe"></i> 
                                <a href="${company.website}" target="_blank" style="color: var(--primary-color);">
                                    Visit Website
                                </a>
                            </div>
                        ` : ''}
                    </div>
                </div>
            </div>
        </div>
    `;
    
    // Clear previous notes and errors
    const notesField = document.getElementById('reviewNotes');
    if (notesField) {
        notesField.value = '';
        clearFieldError('reviewNotes');
    }
    
    // Setup modal buttons - use setTimeout to ensure DOM is ready
    setTimeout(() => {
        const approveBtn = document.getElementById('approveBtn');
        const rejectBtn = document.getElementById('rejectBtn');
        
        if (approveBtn) {
            // Remove any existing onclick handlers
            approveBtn.removeAttribute('onclick');
            approveBtn.onclick = null;
            
            // Add new event listener
            approveBtn.addEventListener('click', function(e) {
                e.preventDefault();
                e.stopPropagation();
                console.log('Approve button clicked');
                approveInternshipFromModal();
            });
        } else {
            console.error('Approve button not found');
        }
        
        if (rejectBtn) {
            // Remove any existing onclick handlers
            rejectBtn.removeAttribute('onclick');
            rejectBtn.onclick = null;
            
            // Add new event listener
            rejectBtn.addEventListener('click', function(e) {
                e.preventDefault();
                e.stopPropagation();
                console.log('Reject button clicked');
                rejectInternshipFromModal();
            });
        } else {
            console.error('Reject button not found');
        }
    }, 100);
    
    // Show modal
    const modal = document.getElementById('reviewModal');
    if (modal) {
        modal.classList.add('active');
        modal.style.display = 'flex';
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
    selectedInternship = null;
    const notesField = document.getElementById('reviewNotes');
    if (notesField) {
        notesField.value = '';
        clearFieldError('reviewNotes');
    }
    // Hide alert when modal closes
    if (typeof hideAlert === 'function') {
        hideAlert();
    }
}

/**
 * Quick approve
 */
async function quickApprove(internshipId) {
    if (!confirm('Are you sure you want to approve and publish this internship?')) {
        return;
    }

    await approveInternship(internshipId);
}

/**
 * Quick reject
 */
async function quickReject(internshipId) {
    const notes = prompt('Please provide a reason for rejection (required):');
    
    if (!notes || notes.trim() === '') {
        showAlert('Rejection reason is required', 'error');
        return;
    }

    await rejectInternship(internshipId, notes);
}

/**
 * Approve internship from modal
 */
async function approveInternshipFromModal() {
    if (!selectedInternship) {
        console.error('No internship selected');
        showAlert('No internship selected', 'error');
        return;
    }
    
    const notesField = document.getElementById('reviewNotes');
    const notes = notesField ? notesField.value.trim() : '';
    const internshipId = selectedInternship.id;
    
    try {
        showAlert('Approving internship...', 'info');
        
        // Close modal first
        closeReviewModal();
        
        // Then approve
        let url = `/supervisor/internships/${internshipId}/review?approve=true`;
        if (notes) {
            url += `&notes=${encodeURIComponent(notes)}`;
        }
        
        const response = await apiRequest(url, {
            method: 'PUT'
        });

        if (response.success) {
            showAlert('Internship approved and published successfully!', 'success');
            await loadInternships();
        } else {
            showAlert(response.message || 'Failed to approve internship', 'error');
        }
    } catch (error) {
        console.error('Error in approveInternshipFromModal:', error);
        showAlert(error.message || 'Failed to approve internship. Please try again.', 'error');
    }
}

/**
 * Reject internship from modal
 */
async function rejectInternshipFromModal() {
    if (!selectedInternship) return;
    
    const notesFieldId = 'reviewNotes';
    const notesField = document.getElementById(notesFieldId);
    const notes = notesField ? notesField.value.trim() : '';
    
    // Clear previous errors
    clearFieldError(notesFieldId);
    
    // Validate notes for rejection
    if (!notes) {
        showFieldError(notesFieldId, 'Please write a note explaining the reason for the rejection');
        showAlert('Please write a note explaining the reason for the rejection', 'error');
        if (notesField) {
            notesField.focus();
        }
        return;
    }
    
    if (!confirm('Are you sure you want to reject this internship?')) {
        return;
    }
    
    closeReviewModal();
    await rejectInternship(selectedInternship.id, notes);
}

/**
 * Approve internship
 */
async function approveInternship(internshipId, notes = '') {
    try {
        showAlert('Approving internship...', 'info');
        
        let url = `/supervisor/internships/${internshipId}/review?approve=true`;
        if (notes) {
            url += `&notes=${encodeURIComponent(notes)}`;
        }
        
        const response = await apiRequest(url, {
            method: 'PUT'
        });

        if (response.success) {
            showAlert('Internship approved and published successfully!', 'success');
            await loadInternships();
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
async function rejectInternship(internshipId, notes) {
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
            await loadInternships();
        } else {
            showAlert(response.message || 'Failed to reject internship', 'error');
        }
    } catch (error) {
        console.error('Error rejecting internship:', error);
        showAlert(error.message || 'Failed to reject internship', 'error');
    }
}

/**
 * Get status badge HTML
 */
function getStatusBadge(status) {
    const statusMap = {
        'PENDING_REVIEW': { text: 'Pending Review', class: 'submitted' },
        'ACTIVE': { text: 'Active', class: 'active' },
        'COMPLETED': { text: 'Completed', class: 'completed' },
        'REJECTED': { text: 'Rejected', class: 'rejected' },
        'CLOSED': { text: 'Closed', class: 'closed' },
        'ARCHIVED': { text: 'Archived', class: 'archived' }
    };
    
    const statusInfo = statusMap[status] || { text: status || 'Unknown', class: 'submitted' };
    return `<span class="status-badge ${statusInfo.class}">${statusInfo.text}</span>`;
}

/**
 * Archive internship
 */
async function archiveInternship(internshipId) {
    if (!confirm('Are you sure you want to archive this internship? Archived internships will be marked as completed.')) {
        return;
    }

    try {
        showAlert('Archiving internship...', 'info');
        
        const response = await apiRequest(`/supervisor/internships/${internshipId}/archive`, {
            method: 'PUT'
        });

        if (response.success) {
            showAlert('Internship archived successfully!', 'success');
            await loadInternships();
        } else {
            showAlert(response.message || 'Failed to archive internship', 'error');
        }
    } catch (error) {
        console.error('Error archiving internship:', error);
        showAlert(error.message || 'Failed to archive internship', 'error');
    }
}

/**
 * Unarchive internship
 */
async function unarchiveInternship(internshipId) {
    if (!confirm('Are you sure you want to unarchive this internship? It will be restored to ACTIVE status.')) {
        return;
    }

    try {
        showAlert('Unarchiving internship...', 'info');
        
        const response = await apiRequest(`/supervisor/internships/${internshipId}/unarchive`, {
            method: 'PUT'
        });

        if (response.success) {
            showAlert('Internship unarchived successfully!', 'success');
            await loadInternships();
        } else {
            showAlert(response.message || 'Failed to unarchive internship', 'error');
        }
    } catch (error) {
        console.error('Error unarchiving internship:', error);
        showAlert(error.message || 'Failed to unarchive internship', 'error');
    }
}

// Make functions globally available
window.closeReviewModal = closeReviewModal;
window.quickApprove = quickApprove;
window.quickReject = quickReject;
window.approveInternshipFromModal = approveInternshipFromModal;
window.rejectInternshipFromModal = rejectInternshipFromModal;
window.clearFieldError = clearFieldError;
window.showFieldError = showFieldError;
window.filterInternships = filterInternships;
window.archiveInternship = archiveInternship;
window.unarchiveInternship = unarchiveInternship;
