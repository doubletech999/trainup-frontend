// ===== TrainUp - Internship Details JavaScript =====

let currentInternship = null;
let alreadyApplied = false;
let applicationStatus = null;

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

    // Load student info
    loadStudentInfo(userData);

    // Get internship ID from URL
    const urlParams = new URLSearchParams(window.location.search);
    const internshipId = urlParams.get('id');
    const autoApply = urlParams.get('apply') === 'true';

    if (!internshipId) {
        showAlert('Invalid internship ID', 'error');
        setTimeout(() => window.location.href = 'internships.html', 2000);
        return;
    }

    // Load internship details
    await loadInternshipDetails(internshipId);

    // Auto-open apply modal if requested
    if (autoApply && currentInternship && !alreadyApplied) {
        setTimeout(() => openApplyModal(), 500);
    }
});

/**
 * Load student info
 */
function loadStudentInfo(userData) {
    const profile = userData.profile;
    
    if (profile) {
        const fullName = `${profile.firstName} ${profile.lastName}`;
        const initials = getInitials(profile.firstName, profile.lastName);
        
        document.getElementById('studentName').textContent = fullName;
        document.getElementById('userEmail').textContent = userData.email;
        document.getElementById('userAvatar').textContent = initials;
    }
}

/**
 * Load internship details
 */
async function loadInternshipDetails(internshipId) {
    try {
        const response = await apiRequest(`/internships/${internshipId}`, {
            method: 'GET'
        });

        if (response.success) {
            currentInternship = response.data;
            
            // Check if already applied
            await checkIfApplied(internshipId);
            
            // Display internship
            displayInternship(currentInternship);
            
            document.getElementById('loadingState').style.display = 'none';
            document.getElementById('internshipDetails').style.display = 'block';
        } else {
            throw new Error(response.message || 'Failed to load internship');
        }

    } catch (error) {
        console.error('Error loading internship:', error);
        document.getElementById('loadingState').innerHTML = `
            <div class="empty-state">
                <i class="fas fa-exclamation-circle"></i>
                <h3>This Internship Has Ended</h3>
                <p>The internship is no longer available</p>
                <a href="internships.html" class="btn btn-primary">
                    Back to Internships
                </a>
            </div>
        `;
    }
}

/**
 * Check if student already applied
 */
async function checkIfApplied(internshipId) {
    try {
        const response = await apiRequest('/applications/my-applications', {
            method: 'GET'
        });

        if (response.success) {
            const applications = response.data || [];
            const application = applications.find(app => 
                app.internshipId === internshipId
            );
            
            if (application) {
                alreadyApplied = true;
                applicationStatus = application.status;
            } else {
                alreadyApplied = false;
                applicationStatus = null;
            }
        }
    } catch (error) {
        console.error('Error checking applications:', error);
    }
}

/**
 * Display internship
 */
function displayInternship(internship) {
    const company = internship.company || {};
    const companyInitials = company.name ? company.name.substring(0, 2).toUpperCase() : 'C';
    
    const isExpired = new Date(internship.applicationDeadline) < new Date();
    const canApply = !alreadyApplied && !isExpired && internship.status === 'ACTIVE';

    document.getElementById('internshipDetails').innerHTML = `
        <!-- Header Card -->
        <div style="background: linear-gradient(135deg, var(--primary-color) 0%, var(--primary-dark) 100%); color: white; padding: 3rem; border-radius: var(--radius-lg); margin-bottom: 2rem;">
            <div style="display: flex; align-items: start; gap: 2rem; flex-wrap: wrap;">
                <div style="width: 120px; height: 120px; background: white; color: var(--primary-color); border-radius: var(--radius-md); display: flex; align-items: center; justify-content: center; font-size: 3rem; font-weight: 700; flex-shrink: 0;">
                    ${companyInitials}
                </div>
                
                <div style="flex: 1; min-width: 250px;">
                    <h1 style="color: white; margin: 0 0 1rem 0;">${internship.title}</h1>
                    <h2 style="color: rgba(255,255,255,0.9); font-size: 1.5rem; font-weight: 500; margin-bottom: 1.5rem;">
                        ${company.name || 'Company'}
                    </h2>
                    
                    <div style="display: flex; gap: 2rem; flex-wrap: wrap; font-size: 0.95rem;">
                        <div style="display: flex; align-items: center; gap: 0.5rem;">
                            <i class="fas fa-map-marker-alt"></i>
                            <span>${internship.location}</span>
                        </div>
                        <div style="display: flex; align-items: center; gap: 0.5rem;">
                            <i class="fas fa-clock"></i>
                            <span>${internship.duration} months</span>
                        </div>
                        <div style="display: flex; align-items: center; gap: 0.5rem;">
                            <i class="fas fa-users"></i>
                            <span>${internship.numberOfPositions} positions</span>
                        </div>
                    </div>
                </div>

                <div style="display: flex; flex-direction: column; gap: 1rem; min-width: 200px;">
                    ${canApply ? `
                        <button class="btn" style="background: white; color: var(--primary-color); padding: 1rem 2rem; font-size: 1.1rem;" onclick="openApplyModal()">
                            <i class="fas fa-paper-plane"></i>
                            Apply Now
                        </button>
                    ` : alreadyApplied && applicationStatus === 'REJECTED' ? `
                        <div style="background: rgba(239, 68, 68, 0.2); padding: 1rem; border-radius: var(--radius-md); text-align: center; border: 1px solid rgba(239, 68, 68, 0.3);">
                            <i class="fas fa-times-circle" style="font-size: 2rem; margin-bottom: 0.5rem; color: #FCA5A5;"></i>
                            <div style="color: white; font-weight: 600;">Rejected</div>
                        </div>
                        <a href="my-applications.html" class="btn btn-outline" style="border-color: white; color: white;">
                            View Application
                        </a>
                    ` : alreadyApplied ? `
                        <div style="background: rgba(255,255,255,0.2); padding: 1rem; border-radius: var(--radius-md); text-align: center;">
                            <i class="fas fa-check-circle" style="font-size: 2rem; margin-bottom: 0.5rem;"></i>
                            <div>Already Applied</div>
                        </div>
                        <a href="my-applications.html" class="btn btn-outline" style="border-color: white; color: white;">
                            View Application
                        </a>
                    ` : isExpired ? `
                        <div style="background: rgba(255,255,255,0.2); padding: 1rem; border-radius: var(--radius-md); text-align: center;">
                            <i class="fas fa-times-circle" style="font-size: 2rem; margin-bottom: 0.5rem;"></i>
                            <div>Application Closed</div>
                        </div>
                    ` : `
                        <div style="background: rgba(255,255,255,0.2); padding: 1rem; border-radius: var(--radius-md); text-align: center;">
                            <i class="fas fa-info-circle" style="font-size: 2rem; margin-bottom: 0.5rem;"></i>
                            <div>Not Available</div>
                        </div>
                    `}
                    
                    <button class="btn btn-outline" style="border-color: white; color: white;" onclick="shareInternship()">
                        <i class="fas fa-share-alt"></i>
                        Share
                    </button>
                </div>
            </div>

            <!-- Deadline Warning -->
            ${!isExpired ? `
                <div style="background: rgba(255,255,255,0.15); padding: 1rem; border-radius: var(--radius-md); margin-top: 2rem; display: flex; align-items: center; gap: 1rem;">
                    <i class="fas fa-calendar-alt" style="font-size: 1.5rem;"></i>
                    <div>
                        <strong>Application Deadline:</strong> ${formatDate(internship.applicationDeadline)}
                        <div style="opacity: 0.9; font-size: 0.875rem; margin-top: 0.25rem;">
                            ${getDaysUntilDeadline(internship.applicationDeadline)} days remaining
                        </div>
                    </div>
                </div>
            ` : ''}
        </div>

        <!-- Main Content Grid -->
        <div style="display: grid; gap: 2rem; grid-template-columns: 1fr 350px;">
            <!-- Left Column -->
            <div style="display: grid; gap: 2rem;">
                <!-- Description -->
                <div class="content-section">
                    <h2 style="margin-bottom: 1rem;">
                        <i class="fas fa-align-left"></i>
                        About This Internship
                    </h2>
                    <p style="line-height: 1.8; color: var(--text-secondary); white-space: pre-wrap;">
                        ${internship.description}
                    </p>
                </div>

                <!-- Requirements -->
                ${internship.requirements && internship.requirements.length > 0 ? `
                    <div class="content-section">
                        <h2 style="margin-bottom: 1rem;">
                            <i class="fas fa-clipboard-check"></i>
                            Requirements
                        </h2>
                        <ul style="list-style: none; padding: 0; display: grid; gap: 0.75rem;">
                            ${internship.requirements.map(req => `
                                <li style="display: flex; align-items: start; padding: 1rem; background: var(--bg-secondary); border-radius: var(--radius-md); border-left: 4px solid var(--primary-color);">
                                    <i class="fas fa-check-circle" style="color: var(--success-color); margin-right: 1rem; margin-top: 0.25rem; flex-shrink: 0;"></i>
                                    <span>${req}</span>
                                </li>
                            `).join('')}
                        </ul>
                    </div>
                ` : ''}

                <!-- Responsibilities -->
                ${internship.responsibilities && internship.responsibilities.length > 0 ? `
                    <div class="content-section">
                        <h2 style="margin-bottom: 1rem;">
                            <i class="fas fa-tasks"></i>
                            Responsibilities
                        </h2>
                        <ul style="list-style: none; padding: 0; display: grid; gap: 0.75rem;">
                            ${internship.responsibilities.map(resp => `
                                <li style="display: flex; align-items: start; padding: 1rem; background: var(--bg-secondary); border-radius: var(--radius-md);">
                                    <i class="fas fa-arrow-right" style="color: var(--primary-color); margin-right: 1rem; margin-top: 0.25rem; flex-shrink: 0;"></i>
                                    <span>${resp}</span>
                                </li>
                            `).join('')}
                        </ul>
                    </div>
                ` : ''}

                <!-- Skills -->
                ${internship.skills && internship.skills.length > 0 ? `
                    <div class="content-section">
                        <h2 style="margin-bottom: 1rem;">
                            <i class="fas fa-tools"></i>
                            Required Skills
                        </h2>
                        <div style="display: flex; flex-wrap: wrap; gap: 0.75rem;">
                            ${internship.skills.map(skill => `
                                <span style="background: rgba(79, 70, 229, 0.1); color: var(--primary-color); padding: 0.75rem 1.25rem; border-radius: var(--radius-full); font-weight: 500;">
                                    ${skill}
                                </span>
                            `).join('')}
                        </div>
                    </div>
                ` : ''}
            </div>

            <!-- Right Column (Sidebar) -->
            <div style="display: grid; gap: 1.5rem; height: fit-content; position: sticky; top: 2rem;">
                <!-- Company Card -->
                <div class="content-section">
                    <h3 style="margin-bottom: 1rem;">
                        <i class="fas fa-building"></i>
                        About ${company.name || 'Company'}
                    </h3>
                    
                    ${company.description ? `
                        <p style="color: var(--text-secondary); line-height: 1.6; margin-bottom: 1rem;">
                            ${company.description}
                        </p>
                    ` : ''}
                    
                    <div style="display: grid; gap: 0.75rem; font-size: 0.9rem; color: var(--text-secondary);">
                        ${company.industry ? `
                            <div style="display: flex; align-items: center; gap: 0.75rem;">
                                <i class="fas fa-industry" style="width: 20px;"></i>
                                <span>${company.industry}</span>
                            </div>
                        ` : ''}
                        ${company.location ? `
                            <div style="display: flex; align-items: center; gap: 0.75rem;">
                                <i class="fas fa-map-marker-alt" style="width: 20px;"></i>
                                <span>${company.location}</span>
                            </div>
                        ` : ''}
                        ${company.website ? `
                            <div style="display: flex; align-items: center; gap: 0.75rem;">
                                <i class="fas fa-globe" style="width: 20px;"></i>
                                <a href="${company.website}" target="_blank" style="color: var(--primary-color);">
                                    Visit Website <i class="fas fa-external-link-alt" style="font-size: 0.75rem;"></i>
                                </a>
                            </div>
                        ` : ''}
                    </div>
                </div>

                <!-- Quick Info Card -->
                <div class="content-section" style="background: var(--bg-secondary);">
                    <h3 style="margin-bottom: 1rem;">
                        <i class="fas fa-info-circle"></i>
                        Quick Information
                    </h3>
                    
                    <div style="display: grid; gap: 0.75rem;">
                        <div style="display: flex; justify-content: space-between; padding: 0.5rem 0; border-bottom: 1px solid var(--border-color);">
                            <span style="color: var(--text-secondary);">Duration:</span>
                            <strong>${internship.duration} months</strong>
                        </div>
                        <div style="display: flex; justify-content: space-between; padding: 0.5rem 0; border-bottom: 1px solid var(--border-color);">
                            <span style="color: var(--text-secondary);">Positions:</span>
                            <strong>${internship.numberOfPositions}</strong>
                        </div>
                        <div style="display: flex; justify-content: space-between; padding: 0.5rem 0; border-bottom: 1px solid var(--border-color);">
                            <span style="color: var(--text-secondary);">Location:</span>
                            <strong>${internship.location}</strong>
                        </div>
                        ${internship.isPaid ? `
                            <div style="display: flex; justify-content: space-between; padding: 0.5rem 0; border-bottom: 1px solid var(--border-color);">
                                <span style="color: var(--text-secondary);">Stipend:</span>
                                <strong style="color: var(--success-color);">${internship.stipend ? '$' + internship.stipend : 'Paid'}</strong>
                            </div>
                        ` : ''}
                        <div style="display: flex; justify-content: space-between; padding: 0.5rem 0;">
                            <span style="color: var(--text-secondary);">Posted:</span>
                            <strong>${formatDate(internship.postedDate)}</strong>
                        </div>
                    </div>
                </div>

                <!-- Apply CTA Card -->
                ${canApply ? `
                    <div style="background: linear-gradient(135deg, var(--success-color) 0%, #059669 100%); color: white; padding: 1.5rem; border-radius: var(--radius-md); text-align: center;">
                        <i class="fas fa-rocket" style="font-size: 2.5rem; margin-bottom: 1rem;"></i>
                        <h3 style="color: white; margin-bottom: 0.5rem;">Ready to Apply?</h3>
                        <p style="opacity: 0.9; margin-bottom: 1.5rem; font-size: 0.9rem;">
                            Take the next step in your career journey
                        </p>
                        <button class="btn" style="background: white; color: var(--success-color); width: 100%;" onclick="openApplyModal()">
                            <i class="fas fa-paper-plane"></i>
                            Apply Now
                        </button>
                    </div>
                ` : ''}
            </div>
        </div>
    `;
}

/**
 * Get days until deadline
 */
function getDaysUntilDeadline(deadline) {
    const today = new Date();
    const deadlineDate = new Date(deadline);
    const diffTime = deadlineDate - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return Math.max(0, diffDays);
}

/**
 * Open apply modal
 */
function openApplyModal() {
    const userData = getUserData();
    const profile = userData.profile;

    // Show CV info
    const cvInfo = document.getElementById('cvInfo');
    if (profile && profile.cvUrl) {
        cvInfo.innerHTML = `
            <div style="display: flex; align-items: center; justify-content: space-between;">
                <div style="display: flex; align-items: center; gap: 0.75rem;">
                    <i class="fas fa-file-pdf" style="font-size: 2rem; color: var(--danger-color);"></i>
                    <div>
                        <strong>CV on file</strong>
                        <div style="font-size: 0.875rem; color: var(--text-secondary);">Ready to submit</div>
                    </div>
                </div>
                <a href="${profile.cvUrl}" target="_blank" class="btn btn-sm btn-outline">
                    <i class="fas fa-eye"></i>
                    View
                </a>
            </div>
        `;
    } else {
        cvInfo.innerHTML = `
            <div style="color: var(--warning-color); display: flex; align-items: center; gap: 0.75rem;">
                <i class="fas fa-exclamation-triangle" style="font-size: 1.5rem;"></i>
                <div>
                    <strong>No CV uploaded</strong>
                    <div style="font-size: 0.875rem;">Please upload your CV in profile settings</div>
                </div>
            </div>
        `;
    }

    // Clear cover letter and error
    const coverLetterField = document.getElementById('coverLetter');
    coverLetterField.value = '';
    hideCoverLetterError();
    hideApplicationError();
    updateCoverLetterCount();

    // Setup real-time validation
    coverLetterField.addEventListener('input', function() {
        updateCoverLetterCount();
        validateCoverLetter();
    });

    // Setup submit button
    document.getElementById('submitApplicationBtn').onclick = submitApplication;

    // Show modal
    document.getElementById('applyModal').classList.add('active');
}

/**
 * Close apply modal
 */
function closeApplyModal() {
    document.getElementById('applyModal').classList.remove('active');
    document.getElementById('coverLetter').value = '';
    hideCoverLetterError();
    hideApplicationError();
    updateCoverLetterCount();
}

/**
 * Update cover letter character count
 */
function updateCoverLetterCount() {
    const coverLetter = document.getElementById('coverLetter').value;
    const length = coverLetter.length;
    const countElement = document.getElementById('coverLetterLength');
    
    if (countElement) {
        countElement.textContent = length;
        
        // Change color based on length
        const countContainer = document.getElementById('coverLetterCount');
        if (length < 100) {
            countContainer.style.color = 'var(--danger-color)';
        } else {
            countContainer.style.color = 'var(--success-color)';
        }
    }
}

/**
 * Show cover letter error message
 */
function showCoverLetterError(message) {
    const errorElement = document.getElementById('coverLetterError');
    const errorText = document.getElementById('coverLetterErrorText');
    const coverLetterField = document.getElementById('coverLetter');
    
    if (errorElement && errorText) {
        errorText.textContent = message;
        errorElement.style.display = 'flex';
        errorElement.style.alignItems = 'center';
        errorElement.style.gap = '0.5rem';
        
        // Add error class to textarea
        if (coverLetterField) {
            coverLetterField.style.borderColor = 'var(--danger-color)';
        }
    }
}

/**
 * Hide cover letter error message
 */
function hideCoverLetterError() {
    const errorElement = document.getElementById('coverLetterError');
    const coverLetterField = document.getElementById('coverLetter');
    
    if (errorElement) {
        errorElement.style.display = 'none';
    }
    
    // Remove error styling from textarea
    if (coverLetterField) {
        coverLetterField.style.borderColor = '';
    }
}

/**
 * Validate cover letter
 */
function validateCoverLetter() {
    const coverLetter = document.getElementById('coverLetter').value.trim();
    
    if (!coverLetter) {
        hideCoverLetterError();
        return false;
    }
    
    if (coverLetter.length < 100) {
        hideCoverLetterError();
        return false;
    }
    
    hideCoverLetterError();
    return true;
}

/**
 * Show application error message in modal
 */
function showApplicationError(message) {
    const errorElement = document.getElementById('applicationError');
    const errorText = document.getElementById('applicationErrorText');
    
    if (errorElement && errorText) {
        errorText.textContent = message;
        errorElement.style.display = 'flex';
        errorElement.style.alignItems = 'center';
        errorElement.style.gap = '0.5rem';
        
        // Scroll to error
        errorElement.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
}

/**
 * Hide application error message
 */
function hideApplicationError() {
    const errorElement = document.getElementById('applicationError');
    
    if (errorElement) {
        errorElement.style.display = 'none';
    }
}

/**
 * Submit application - ✅ FIXED ENDPOINT AND REQUEST BODY
 */
async function submitApplication() {
    const coverLetter = document.getElementById('coverLetter').value.trim();
    const userData = getUserData();
    const profile = userData.profile;

    // Validation with inline error messages
    if (!coverLetter) {
        showCoverLetterError('Please write a cover letter');
        document.getElementById('coverLetter').focus();
        return;
    }

    if (!profile || !profile.cvUrl) {
        showAlert('Please upload your CV before applying', 'error');
        return;
    }

    if (!validateCoverLetter()) {
        document.getElementById('coverLetter').focus();
        return;
    }

    try {
        showAlert('Submitting your application...', 'info');

        // ✅ FIXED: Correct endpoint and request body matching backend CreateApplicationRequest
        const response = await apiRequest('/applications', {
            method: 'POST',
            body: JSON.stringify({
                internshipId: currentInternship.id,
                coverLetter: coverLetter,
                cvUrl: profile.cvUrl  // Added cvUrl from profile
            })
        });

        if (response.success) {
            closeApplyModal();
            showAlert('Application submitted successfully! 🎉', 'success');
            
            // Mark as applied
            alreadyApplied = true;
            applicationStatus = 'SUBMITTED';
            
            // Reload page to update UI
            setTimeout(() => {
                window.location.reload();
            }, 2000);
        } else {
            // Show error in modal
            showApplicationError(response.message || 'Failed to submit application');
        }

    } catch (error) {
        console.error('Error submitting application:', error);
        const errorMessage = error.message || 'Failed to submit application';
        
        // Check if it's the active application error
        if (errorMessage.includes('already have an active application') || 
            errorMessage.includes('active application this semester')) {
            showApplicationError(errorMessage);
        } else {
            showApplicationError(errorMessage);
        }
    }
}

/**
 * Share internship
 */
function shareInternship() {
    const url = window.location.href;
    
    if (navigator.share) {
        navigator.share({
            title: currentInternship.title,
            text: `Check out this internship at ${currentInternship.company?.name || 'this company'}!`,
            url: url
        }).catch(err => console.log('Error sharing:', err));
    } else {
        // Fallback: Copy to clipboard
        navigator.clipboard.writeText(url).then(() => {
            showAlert('Link copied to clipboard!', 'success');
        });
    }
}
