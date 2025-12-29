// ===== TrainUp - Student Evaluations JavaScript =====

let allEvaluations = [];
let activeInternships = []; // Applications with active internships
let pendingCompanies = [];
let currentFilter = 'all';

document.addEventListener('DOMContentLoaded', async () => {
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

    loadUserInfo(userData);
    await loadActiveInternships();
    await loadEvaluations();
    await loadPendingCompanies();
    
    // Initialize charts after data is loaded
    setTimeout(() => {
        initializeCharts();
    }, 500);
});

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
 * Load active internships with their evaluations
 */
async function loadActiveInternships() {
    try {
        // Get all applications
        const applicationsResponse = await getMyApplications();
        
        if (!applicationsResponse.success) {
            throw new Error('Failed to load applications');
        }

        const applications = applicationsResponse.data || [];
        
        // Filter only ACCEPTED applications
        const acceptedApplications = applications.filter(app => app.status === 'ACCEPTED');
        
        // Load internship details and evaluations for each application
        activeInternships = await Promise.all(
            acceptedApplications.map(async (application) => {
                try {
                    // Get internship details
                    const internshipResponse = await getInternshipById(application.internshipId);
                    const internship = internshipResponse.success ? internshipResponse.data : null;
                    
                    // Get monthly evaluations
                    const monthlyEvalsResponse = await getMonthlyEvaluationsByApplication(application.id);
                    const monthlyEvaluations = monthlyEvalsResponse.success ? monthlyEvalsResponse.data : [];
                    
                    // Get final evaluation from supervisor
                    const finalEvalResponse = await getFinalEvaluationByApplication(application.id);
                    const finalEvaluation = finalEvalResponse.success ? finalEvalResponse.data : null;
                    
                    return {
                        application,
                        internship,
                        monthlyEvaluations,
                        finalEvaluation
                    };
                } catch (error) {
                    console.error(`Error loading data for application ${application.id}:`, error);
                    return {
                        application,
                        internship: null,
                        monthlyEvaluations: [],
                        finalEvaluation: null
                    };
                }
            })
        );
        
        // Filter out internships that don't have valid data
        activeInternships = activeInternships.filter(item => item.internship !== null);
        
        // Load timeline for first application if available
        if (activeInternships.length > 0 && typeof loadTimeline === 'function') {
            await loadTimeline(activeInternships[0].application.id);
        }
        
    } catch (error) {
        console.error('Error loading active internships:', error);
        activeInternships = [];
    }
}

/**
 * Load evaluations - ✅ BACKEND ENDPOINT EXISTS
 */
async function loadEvaluations() {
    try {
        // ✅ Backend endpoint: GET /evaluations/student/my-evaluations
        const response = await apiRequest('/evaluations/student/my-evaluations', {
            method: 'GET'
        });

        if (response.success) {
            allEvaluations = response.data || [];
            updateRatingSummary();
        } else {
            throw new Error('Failed to load evaluations');
        }

    } catch (error) {
        console.error('Error loading evaluations:', error);
        allEvaluations = [];
    }
    
    // Display based on current filter
    if (currentFilter === 'all' || currentFilter === 'COMPANY' || currentFilter === 'SUPERVISOR') {
        displayEvaluations(allEvaluations);
    } else {
        displayActiveInternships();
    }
}

/**
 * Load pending companies - Companies that need student evaluation
 */
async function loadPendingCompanies() {
    try {
        // Get completed internships (where internship end date has passed)
        const now = new Date();
        pendingCompanies = activeInternships
            .filter(item => {
                if (!item.internship || !item.internship.endDate) return false;
                const endDate = new Date(item.internship.endDate);
                return endDate < now; // Internship has ended
            })
            .map(item => ({
                applicationId: item.application.id,
                internshipId: item.internship.id,
                companyId: item.internship.companyId,
                companyName: item.internship.companyName || 'Company',
                internshipTitle: item.internship.title,
                endDate: item.internship.endDate
            }));
        
        // Check if student has already evaluated each company
        // This would require checking if there's an evaluation with evaluatorType = STUDENT
        // For now, we'll show all completed internships
        
    } catch (error) {
        console.error('Error loading pending companies:', error);
        pendingCompanies = [];
    }
}

function updateRatingSummary() {
    const companyEvals = allEvaluations.filter(e => e.evaluatorType === 'COMPANY');
    const supervisorEvals = allEvaluations.filter(e => e.evaluatorType === 'SUPERVISOR');
    
    const totalRatings = allEvaluations.map(e => e.overallRating).filter(r => r);
    const avgRating = totalRatings.length > 0 
        ? (totalRatings.reduce((a, b) => a + b, 0) / totalRatings.length).toFixed(1)
        : '-';
    
    document.getElementById('overallRating').textContent = avgRating;
    document.getElementById('totalEvaluations').textContent = allEvaluations.length;
    document.getElementById('companyEvaluations').textContent = companyEvals.length;
    document.getElementById('supervisorEvaluations').textContent = supervisorEvals.length;
}

function filterEvaluations(filter) {
    currentFilter = filter;
    
    document.querySelectorAll('.filter-tab').forEach(tab => {
        tab.classList.remove('active');
    });
    document.querySelector(`[data-filter="${filter}"]`).classList.add('active');
    
    let filtered = allEvaluations;
    
    if (filter === 'COMPANY' || filter === 'SUPERVISOR') {
        filtered = allEvaluations.filter(e => e.evaluatorType === filter);
        document.getElementById('evaluationsList').style.display = 'block';
        document.getElementById('companiesToEvaluate').style.display = 'none';
        displayEvaluations(filtered);
    } else if (filter === 'PENDING') {
        displayPendingCompanies();
        document.getElementById('evaluationsList').style.display = 'none';
        document.getElementById('companiesToEvaluate').style.display = 'block';
    } else {
        // Show active internships with monthly evaluations
        document.getElementById('evaluationsList').style.display = 'block';
        document.getElementById('companiesToEvaluate').style.display = 'none';
        displayActiveInternships();
    }
}

/**
 * Display active internships with monthly evaluations
 */
function displayActiveInternships() {
    const container = document.getElementById('evaluationsList');
    
    if (activeInternships.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-briefcase"></i>
                <h3>No Active Internships</h3>
                <p>You don't have any active internships at the moment</p>
            </div>
        `;
        document.getElementById('evaluationsCount').textContent = '0';
        return;
    }
    
    let totalCount = 0;
    container.innerHTML = activeInternships.map(item => {
        const { application, internship, monthlyEvaluations, finalEvaluation } = item;
        
        if (!internship) return '';
        
        // Calculate internship duration in months
        const startDate = new Date(internship.startDate);
        const endDate = new Date(internship.endDate);
        const durationMonths = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24 * 30));
        
        // Get current month number (1-based)
        const now = new Date();
        const currentMonth = Math.max(1, Math.min(durationMonths, 
            Math.floor((now - startDate) / (1000 * 60 * 60 * 24 * 30)) + 1));
        
        // Generate month cards
        let monthCardsHTML = '';
        for (let monthNum = 1; monthNum <= durationMonths; monthNum++) {
            const monthDate = new Date(startDate);
            monthDate.setMonth(monthDate.getMonth() + monthNum - 1);
            
            // Check if evaluation exists for this month
            const monthEval = monthlyEvaluations.find(e => e.monthNumber === monthNum);
            
            // Calculate evaluation period (from start of month to end of month)
            const monthStartDate = new Date(monthDate.getFullYear(), monthDate.getMonth(), 1);
            monthStartDate.setHours(0, 0, 0, 0); // Start of first day
            
            const lastDayOfMonth = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 0);
            lastDayOfMonth.setHours(23, 59, 59, 999); // End of last day
            
            // Evaluation is open from start of month until end of month (closes before start of next month)
            const evaluationStartDate = new Date(monthStartDate);
            const evaluationEndDate = new Date(lastDayOfMonth);
            
            // Check if it's time for evaluation (entire month)
            const isEvaluationTime = now >= evaluationStartDate && now <= evaluationEndDate;
            const canView = monthEval !== undefined && monthEval.status === 'COMPLETED';
            const isDisabled = !canView && (!isEvaluationTime || monthNum > currentMonth);
            
            const monthName = monthDate.toLocaleString('en-US', { month: 'long', year: 'numeric' });
            const daysRemaining = isEvaluationTime && !canView 
                ? Math.max(0, Math.ceil((evaluationEndDate - now) / (1000 * 60 * 60 * 24)) + 1)
                : null;
            
            monthCardsHTML += `
                <div class="month-card ${isDisabled ? 'disabled' : ''}" 
                     style="padding: 1rem; border: 2px solid ${isDisabled ? '#E5E7EB' : '#2563EB'}; 
                            border-radius: 12px; cursor: ${isDisabled ? 'not-allowed' : 'pointer'};
                            background: ${isDisabled ? '#F9FAFB' : '#FFFFFF'};
                            opacity: ${isDisabled ? '0.6' : '1'};
                            transition: all 0.3s ease;"
                     ${isDisabled ? '' : `onclick="viewMonthlyEvaluation('${application.id}', ${monthNum})"`}
                     onmouseover="${isDisabled ? '' : "this.style.transform='translateY(-2px)'; this.style.boxShadow='0 4px 12px rgba(37,99,235,0.15)'"}"
                     onmouseout="${isDisabled ? '' : "this.style.transform='translateY(0)'; this.style.boxShadow='none'"}">
                    <div style="text-align: center;">
                        <div style="font-size: 1.5rem; font-weight: 700; color: ${isDisabled ? '#9CA3AF' : '#2563EB'}; margin-bottom: 0.5rem;">
                            Month ${monthNum}
                        </div>
                        <div style="font-size: 0.875rem; color: ${isDisabled ? '#9CA3AF' : '#6B7280'}; margin-bottom: 0.5rem;">
                            ${monthName}
                        </div>
                        ${canView ? `
                            <button class="btn btn-sm btn-success" style="width: 100%; margin-top: 0.5rem;" onclick="event.stopPropagation(); viewMonthlyEvaluation('${application.id}', ${monthNum})">
                                <i class="fas fa-eye"></i> View Evaluation
                            </button>
                        ` : isEvaluationTime && !canView ? `
                            <div style="padding: 0.5rem; background: #FEF3C7; border-radius: 8px; color: #92400E; font-size: 0.75rem; font-weight: 600; margin-top: 0.5rem;">
                                <i class="fas fa-clock"></i> ${daysRemaining} ${daysRemaining === 1 ? 'day' : 'days'} remaining
                            </div>
                            <div style="font-size: 0.7rem; color: #6B7280; margin-top: 0.25rem;">
                                Waiting for company
                            </div>
                        ` : `
                            <div style="padding: 0.5rem; background: #F3F4F6; border-radius: 8px; color: #6B7280; font-size: 0.75rem; font-weight: 600; margin-top: 0.5rem;">
                                <i class="fas fa-lock"></i> Not available yet
                            </div>
                        `}
                    </div>
                </div>
            `;
        }
        
        totalCount++;
        
        return `
            <div class="evaluation-card" style="margin-bottom: 2rem;">
                <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 1.5rem;">
                    <div style="flex: 1;">
                        <h3 style="margin: 0 0 0.5rem 0; font-size: 1.5rem;">
                            ${internship.title || 'Internship'}
                        </h3>
                        <div style="display: flex; align-items: center; gap: 1rem; color: var(--text-secondary); font-size: 0.875rem;">
                            <span><i class="fas fa-building"></i> ${internship.companyName || 'Company'}</span>
                            <span>•</span>
                            <span><i class="fas fa-calendar"></i> ${formatDate(internship.startDate)} - ${formatDate(internship.endDate)}</span>
                            <span>•</span>
                            <span><i class="fas fa-clock"></i> ${durationMonths} ${durationMonths === 1 ? 'Month' : 'Months'}</span>
                        </div>
                    </div>
                </div>
                
                <!-- Monthly Evaluations Section -->
                <div style="margin-bottom: 2rem;">
                    <h4 style="margin-bottom: 1rem; color: var(--text-primary); font-size: 1.125rem;">
                        <i class="fas fa-calendar-alt"></i> Monthly Company Evaluations
                    </h4>
                    <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 1rem;">
                        ${monthCardsHTML}
                    </div>
                </div>
                
                <!-- Final Supervisor Evaluation -->
                ${finalEvaluation ? `
                    <div style="padding: 1.5rem; background: linear-gradient(135deg, #F0F9FF 0%, #E0F2FE 100%); 
                                border-radius: 12px; border-left: 4px solid #0EA5E9; margin-bottom: 1rem;">
                        <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 1rem;">
                            <div>
                                <h4 style="margin: 0 0 0.5rem 0; color: #0EA5E9; font-size: 1.125rem;">
                                    <i class="fas fa-user-tie"></i> Final Supervisor Evaluation
                                </h4>
                                <div style="color: #6B7280; font-size: 0.875rem;">
                                    <i class="fas fa-calendar"></i> ${formatDate(finalEvaluation.submittedAt)}
                                </div>
                            </div>
                            <div style="text-align: right;">
                                <div class="rating-stars">
                                    ${getRatingStars(finalEvaluation.overallRating || 0)}
                                </div>
                                <div style="font-size: 0.875rem; color: #6B7280; margin-top: 0.25rem;">
                                    ${(finalEvaluation.overallRating || 0).toFixed(1)} / 5.0
                                </div>
                            </div>
                        </div>
                        <button class="btn btn-outline btn-sm" onclick="viewFinalEvaluation('${application.id}')">
                            <i class="fas fa-eye"></i> View Full Evaluation
                        </button>
                    </div>
                ` : ''}
                
                <!-- Student Evaluation Section (After Internship Ends) -->
                ${new Date(internship.endDate) < new Date() ? `
                    <div style="padding: 1.5rem; background: #FEF3C7; border-radius: 12px; border-left: 4px solid #F59E0B;">
                        <h4 style="margin: 0 0 0.5rem 0; color: #92400E; font-size: 1.125rem;">
                            <i class="fas fa-star"></i> Evaluate Company
                        </h4>
                        <p style="color: #78350F; font-size: 0.875rem; margin-bottom: 1rem;">
                            Your internship has ended. Share your experience to help other students!
                        </p>
                        <a href="evaluate-company.html?applicationId=${application.id}" class="btn btn-warning btn-sm">
                            <i class="fas fa-star"></i> Write Review
                        </a>
                    </div>
                ` : ''}
            </div>
        `;
    }).join('');
    
    document.getElementById('evaluationsCount').textContent = totalCount;
}

function displayEvaluations(evaluations) {
    const container = document.getElementById('evaluationsList');
    document.getElementById('evaluationsCount').textContent = evaluations.length;

    if (evaluations.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-star"></i>
                <h3>No Evaluations Yet</h3>
                <p>Complete internships to receive evaluations from companies and supervisors</p>
            </div>
        `;
        return;
    }

    container.innerHTML = evaluations.map(evaluation => {
        const rating = evaluation.overallRating || 0;
        const badge = getPerformanceBadge(rating);
        const isCompany = evaluation.evaluatorType === 'COMPANY';
        const evaluator = evaluation.evaluator || {};
        const internship = evaluation.internship || {};
        
        return `
            <div class="evaluation-card">
                <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 1rem;">
                    <div style="flex: 1;">
                        <div style="display: flex; align-items: center; gap: 1rem; margin-bottom: 0.5rem;">
                            <h3 style="margin: 0;">
                                ${evaluator.name || (isCompany ? 'Company' : 'Academic Supervisor')}
                            </h3>
                            ${badge}
                        </div>
                        <div style="display: flex; align-items: center; gap: 0.5rem; color: var(--text-secondary); font-size: 0.875rem;">
                            <i class="fas ${isCompany ? 'fa-building' : 'fa-user-tie'}"></i>
                            <span>${isCompany ? 'Company Evaluation' : 'Supervisor Evaluation'}</span>
                            <span>•</span>
                            <i class="fas fa-calendar"></i>
                            <span>${formatDate(evaluation.createdAt)}</span>
                        </div>
                    </div>
                    
                    <div style="text-align: right;">
                        <div class="rating-stars">
                            ${getRatingStars(rating)}
                        </div>
                        <div style="font-size: 0.875rem; color: var(--text-secondary); margin-top: 0.25rem;">
                            ${rating.toFixed(1)} / 5.0
                        </div>
                    </div>
                </div>

                ${internship.title ? `
                    <div style="padding: 1rem; background: var(--bg-secondary); border-radius: var(--radius-md); margin-bottom: 1rem;">
                        <strong style="display: block; margin-bottom: 0.25rem;">
                            <i class="fas fa-briefcase"></i> Internship Position
                        </strong>
                        <span>${internship.title}</span>
                        ${internship.company ? `<span style="color: var(--text-secondary);"> • ${internship.company}</span>` : ''}
                    </div>
                ` : ''}

                <!-- Rating Breakdown with Stars -->
                <div style="display: grid; gap: 1rem; margin: 1rem 0;">
                    ${evaluation.technicalSkills ? `
                        <div style="display: flex; justify-content: space-between; align-items: center; padding: 1rem; background: var(--bg-secondary); border-radius: var(--radius-md);">
                            <div style="flex: 1;">
                                <div style="font-weight: 600; margin-bottom: 0.5rem; color: var(--text-primary);">Technical Skills</div>
                                <div class="rating-stars" style="font-size: 1.125rem;">
                                    ${getRatingStars(evaluation.technicalSkills)}
                            </div>
                            </div>
                            <div style="font-size: 1.25rem; font-weight: 700; color: var(--primary-color);">
                                ${evaluation.technicalSkills}/5
                            </div>
                        </div>
                    ` : ''}
                    ${evaluation.communication ? `
                        <div style="display: flex; justify-content: space-between; align-items: center; padding: 1rem; background: var(--bg-secondary); border-radius: var(--radius-md);">
                            <div style="flex: 1;">
                                <div style="font-weight: 600; margin-bottom: 0.5rem; color: var(--text-primary);">Communication</div>
                                <div class="rating-stars" style="font-size: 1.125rem;">
                                    ${getRatingStars(evaluation.communication)}
                            </div>
                            </div>
                            <div style="font-size: 1.25rem; font-weight: 700; color: var(--primary-color);">
                                ${evaluation.communication}/5
                            </div>
                        </div>
                    ` : ''}
                    ${evaluation.professionalism ? `
                        <div style="display: flex; justify-content: space-between; align-items: center; padding: 1rem; background: var(--bg-secondary); border-radius: var(--radius-md);">
                            <div style="flex: 1;">
                                <div style="font-weight: 600; margin-bottom: 0.5rem; color: var(--text-primary);">Professionalism</div>
                                <div class="rating-stars" style="font-size: 1.125rem;">
                                    ${getRatingStars(evaluation.professionalism)}
                            </div>
                            </div>
                            <div style="font-size: 1.25rem; font-weight: 700; color: var(--primary-color);">
                                ${evaluation.professionalism}/5
                            </div>
                        </div>
                    ` : ''}
                    ${evaluation.workEthic ? `
                        <div style="display: flex; justify-content: space-between; align-items: center; padding: 1rem; background: var(--bg-secondary); border-radius: var(--radius-md);">
                            <div style="flex: 1;">
                                <div style="font-weight: 600; margin-bottom: 0.5rem; color: var(--text-primary);">Work Ethic</div>
                                <div class="rating-stars" style="font-size: 1.125rem;">
                                    ${getRatingStars(evaluation.workEthic)}
                            </div>
                            </div>
                            <div style="font-size: 1.25rem; font-weight: 700; color: var(--primary-color);">
                                ${evaluation.workEthic}/5
                            </div>
                        </div>
                    ` : ''}
                </div>

                ${evaluation.comments ? `
                    <div style="margin-top: 1rem; padding: 1rem; background: #F0F9FF; border-left: 4px solid var(--info-color); border-radius: var(--radius-md);">
                        <strong style="display: block; margin-bottom: 0.5rem; color: var(--info-color);">
                            <i class="fas fa-comment"></i> Feedback
                        </strong>
                        <p style="color: var(--text-secondary); line-height: 1.6; white-space: pre-wrap;">
                            ${evaluation.comments}
                        </p>
                    </div>
                ` : ''}

                ${evaluation.strengths || evaluation.areasForImprovement ? `
                    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 1rem; margin-top: 1rem;">
                        ${evaluation.strengths ? `
                            <div style="padding: 1rem; background: #D1FAE5; border-radius: var(--radius-md); border-left: 4px solid var(--success-color);">
                                <strong style="display: block; margin-bottom: 0.5rem; color: var(--success-color);">
                                    <i class="fas fa-check-circle"></i> Strengths
                                </strong>
                                <p style="color: #065F46; line-height: 1.6; font-size: 0.875rem;">
                                    ${evaluation.strengths}
                                </p>
                            </div>
                        ` : ''}
                        ${evaluation.areasForImprovement ? `
                            <div style="padding: 1rem; background: #FEF3C7; border-radius: var(--radius-md); border-left: 4px solid var(--warning-color);">
                                <strong style="display: block; margin-bottom: 0.5rem; color: var(--warning-color);">
                                    <i class="fas fa-exclamation-triangle"></i> Areas for Improvement
                                </strong>
                                <p style="color: #92400E; line-height: 1.6; font-size: 0.875rem;">
                                    ${evaluation.areasForImprovement}
                                </p>
                            </div>
                        ` : ''}
                    </div>
                ` : ''}

                <div style="display: flex; justify-content: flex-end; margin-top: 1rem; padding-top: 1rem; border-top: 1px solid var(--border-color);">
                    <button class="btn btn-outline btn-sm" onclick="viewEvaluationDetails('${evaluation.id}')">
                        <i class="fas fa-eye"></i>
                        View Full Details
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

function displayPendingCompanies() {
    const container = document.getElementById('pendingCompaniesList');
    const section = document.getElementById('companiesToEvaluate');
    
    if (pendingCompanies.length === 0) {
        section.style.display = 'none';
        return;
    }
    
    section.style.display = 'block';
    
    container.innerHTML = pendingCompanies.map(company => {
        const companyName = company.companyName || 'Company';
        const initials = companyName.substring(0, 2).toUpperCase();
        
        return `
            <div class="internship-card">
                <div class="internship-header">
                    <div class="company-logo" style="font-size: 1.5rem;">
                        ${initials}
                    </div>
                    <div class="internship-title">
                        <h3>${companyName}</h3>
                        <p class="company-name">
                            ${company.internshipTitle || 'Completed Internship'} • 
                            Completed ${formatDate(company.completionDate)}
                        </p>
                    </div>
                    <span class="status-badge submitted">Pending Review</span>
                </div>

                <p style="margin: 1rem 0; color: var(--text-secondary);">
                    You've completed your internship with this company. Share your experience to help other students!
                </p>

                <div style="display: flex; justify-content: flex-end; gap: 0.75rem; padding-top: 1rem; border-top: 1px solid var(--border-color);">
                    <button class="btn btn-outline btn-sm" onclick="skipEvaluation('${company.internshipId}')">
                        Skip for Now
                    </button>
                    <a href="evaluate-company.html?id=${company.internshipId}" class="btn btn-primary btn-sm">
                        <i class="fas fa-star"></i>
                        Write Review
                    </a>
                </div>
            </div>
        `;
    }).join('');
}

function getRatingStars(rating) {
    let stars = '';
    for (let i = 1; i <= 5; i++) {
        if (i <= rating) {
            stars += '<i class="fas fa-star" style="color: #F59E0B;"></i>';
        } else {
            stars += '<i class="fas fa-star" style="color: #E5E7EB;"></i>';
        }
    }
    return stars;
}

function getPerformanceBadge(rating) {
    if (rating >= 4.5) {
        return '<span style="background: #D1FAE5; color: #065F46; padding: 0.25rem 0.75rem; border-radius: 999px; font-size: 0.75rem; font-weight: 600;"><i class="fas fa-trophy"></i> Excellent</span>';
    } else if (rating >= 3.5) {
        return '<span style="background: #DBEAFE; color: #1E40AF; padding: 0.25rem 0.75rem; border-radius: 999px; font-size: 0.75rem; font-weight: 600;"><i class="fas fa-thumbs-up"></i> Good</span>';
    } else if (rating >= 2.5) {
        return '<span style="background: #FEF3C7; color: #92400E; padding: 0.25rem 0.75rem; border-radius: 999px; font-size: 0.75rem; font-weight: 600;"><i class="fas fa-minus-circle"></i> Average</span>';
    } else {
        return '<span style="background: #FEE2E2; color: #991B1B; padding: 0.25rem 0.75rem; border-radius: 999px; font-size: 0.75rem; font-weight: 600;"><i class="fas fa-arrow-down"></i> Needs Improvement</span>';
    }
}

function viewEvaluationDetails(evaluationId) {
    const evaluation = allEvaluations.find(e => e.id === evaluationId);
    
    if (!evaluation) return;
    
    const isCompany = evaluation.evaluatorType === 'COMPANY';
    const rating = evaluation.overallRating || 0;
    const evaluator = evaluation.evaluator || {};
    const internship = evaluation.internship || {};
    
    document.getElementById('evaluationDetails').innerHTML = `
        <div style="text-align: center; padding: 2rem; background: linear-gradient(135deg, var(--primary-color) 0%, var(--primary-dark) 100%); color: white; border-radius: var(--radius-md); margin-bottom: 1.5rem;">
            <div style="font-size: 3rem; margin-bottom: 1rem;">⭐</div>
            <h2 style="color: white; margin-bottom: 0.5rem;">${rating.toFixed(1)} / 5.0</h2>
            <p style="opacity: 0.9;">${isCompany ? 'Company Evaluation' : 'Supervisor Evaluation'}</p>
        </div>

        <div style="display: grid; gap: 1.5rem;">
            <div>
                <h3 style="margin-bottom: 1rem; padding-bottom: 0.5rem; border-bottom: 2px solid var(--primary-color);">
                    <i class="fas fa-info-circle"></i> Evaluation Details
                </h3>
                <div style="display: grid; gap: 0.75rem;">
                    <div style="display: flex; justify-content: space-between; padding: 0.5rem 0; border-bottom: 1px solid var(--border-color);">
                        <strong>Evaluated By:</strong>
                        <span>${evaluator.name || (isCompany ? 'Company' : 'Academic Supervisor')}</span>
                    </div>
                    <div style="display: flex; justify-content: space-between; padding: 0.5rem 0; border-bottom: 1px solid var(--border-color);">
                        <strong>Date:</strong>
                        <span>${formatDate(evaluation.createdAt)}</span>
                    </div>
                    ${internship.title ? `
                        <div style="display: flex; justify-content: space-between; padding: 0.5rem 0;">
                            <strong>Internship:</strong>
                            <span>${internship.title}</span>
                        </div>
                    ` : ''}
                </div>
            </div>

            <div>
                <h3 style="margin-bottom: 1rem; padding-bottom: 0.5rem; border-bottom: 2px solid var(--primary-color);">
                    <i class="fas fa-chart-bar"></i> Performance Ratings
                </h3>
                <div style="display: grid; gap: 1rem;">
                    ${evaluation.technicalSkills ? `
                        <div style="display: flex; justify-content: space-between; align-items: center;">
                            <span>Technical Skills</span>
                            <div style="display: flex; align-items: center; gap: 0.5rem;">
                                <div class="rating-stars" style="font-size: 1rem;">
                                    ${getRatingStars(evaluation.technicalSkills)}
                                </div>
                                <strong>${evaluation.technicalSkills}/5</strong>
                            </div>
                        </div>
                    ` : ''}
                    ${evaluation.communication ? `
                        <div style="display: flex; justify-content: space-between; align-items: center;">
                            <span>Communication</span>
                            <div style="display: flex; align-items: center; gap: 0.5rem;">
                                <div class="rating-stars" style="font-size: 1rem;">
                                    ${getRatingStars(evaluation.communication)}
                                </div>
                                <strong>${evaluation.communication}/5</strong>
                            </div>
                        </div>
                    ` : ''}
                    ${evaluation.professionalism ? `
                        <div style="display: flex; justify-content: space-between; align-items: center;">
                            <span>Professionalism</span>
                            <div style="display: flex; align-items: center; gap: 0.5rem;">
                                <div class="rating-stars" style="font-size: 1rem;">
                                    ${getRatingStars(evaluation.professionalism)}
                                </div>
                                <strong>${evaluation.professionalism}/5</strong>
                            </div>
                        </div>
                    ` : ''}
                    ${evaluation.workEthic ? `
                        <div style="display: flex; justify-content: space-between; align-items: center;">
                            <span>Work Ethic</span>
                            <div style="display: flex; align-items: center; gap: 0.5rem;">
                                <div class="rating-stars" style="font-size: 1rem;">
                                    ${getRatingStars(evaluation.workEthic)}
                                </div>
                                <strong>${evaluation.workEthic}/5</strong>
                            </div>
                        </div>
                    ` : ''}
                </div>
            </div>

            ${evaluation.comments || evaluation.strengths || evaluation.areasForImprovement ? `
                <div>
                    <h3 style="margin-bottom: 1rem; padding-bottom: 0.5rem; border-bottom: 2px solid var(--primary-color);">
                        <i class="fas fa-comments"></i> Detailed Feedback
                    </h3>
                    ${evaluation.comments ? `
                        <div style="margin-bottom: 1rem;">
                            <strong style="display: block; margin-bottom: 0.5rem;">General Comments:</strong>
                            <p style="line-height: 1.8; color: var(--text-secondary); white-space: pre-wrap;">
                                ${evaluation.comments}
                            </p>
                        </div>
                    ` : ''}
                    ${evaluation.strengths ? `
                        <div style="margin-bottom: 1rem;">
                            <strong style="display: block; margin-bottom: 0.5rem; color: var(--success-color);">Strengths:</strong>
                            <p style="line-height: 1.8; color: var(--text-secondary);">
                                ${evaluation.strengths}
                            </p>
                        </div>
                    ` : ''}
                    ${evaluation.areasForImprovement ? `
                        <div>
                            <strong style="display: block; margin-bottom: 0.5rem; color: var(--warning-color);">Areas for Improvement:</strong>
                            <p style="line-height: 1.8; color: var(--text-secondary);">
                                ${evaluation.areasForImprovement}
                            </p>
                        </div>
                    ` : ''}
                </div>
            ` : ''}
        </div>
    `;
    
    document.getElementById('evaluationModal').classList.add('active');
}

function closeEvaluationModal() {
    document.getElementById('evaluationModal').classList.remove('active');
}

async function skipEvaluation(internshipId) {
    if (!confirm('Are you sure you want to skip this evaluation? You can come back and evaluate later.')) {
        return;
    }
    
    pendingCompanies = pendingCompanies.filter(c => c.internshipId !== internshipId);
    displayPendingCompanies();
    showAlert('Evaluation skipped. You can evaluate later from your completed internships.', 'info');
}

/**
 * View monthly evaluation details
 */
function viewMonthlyEvaluation(applicationId, monthNumber) {
    const internshipData = activeInternships.find(item => item.application.id === applicationId);
    if (!internshipData) return;
    
    const monthlyEval = internshipData.monthlyEvaluations.find(e => e.monthNumber === monthNumber);
    if (!monthlyEval) {
        showAlert('Monthly evaluation not available yet', 'info');
        return;
    }
    
    const monthDate = new Date(monthlyEval.evaluationMonth);
    const monthName = monthDate.toLocaleString('en-US', { month: 'long', year: 'numeric' });
    
    document.getElementById('evaluationDetails').innerHTML = `
        <div style="text-align: center; padding: 2rem; background: linear-gradient(135deg, var(--primary-color) 0%, var(--primary-dark) 100%); color: white; border-radius: var(--radius-md); margin-bottom: 1.5rem;">
            <div style="font-size: 3rem; margin-bottom: 1rem;">📅</div>
            <h2 style="color: white; margin-bottom: 0.5rem;">Month ${monthNumber} Evaluation</h2>
            <p style="opacity: 0.9;">${monthName}</p>
        </div>

        <div style="display: grid; gap: 1.5rem;">
            <div>
                <h3 style="margin-bottom: 1rem; padding-bottom: 0.5rem; border-bottom: 2px solid var(--primary-color);">
                    <i class="fas fa-info-circle"></i> Evaluation Details
                </h3>
                <div style="display: grid; gap: 0.75rem;">
                    <div style="display: flex; justify-content: space-between; padding: 0.5rem 0; border-bottom: 1px solid var(--border-color);">
                        <strong>Company:</strong>
                        <span>${internshipData.internship.companyName || 'Company'}</span>
                    </div>
                    <div style="display: flex; justify-content: space-between; padding: 0.5rem 0; border-bottom: 1px solid var(--border-color);">
                        <strong>Month:</strong>
                        <span>${monthName}</span>
                    </div>
                    <div style="display: flex; justify-content: space-between; padding: 0.5rem 0; border-bottom: 1px solid var(--border-color);">
                        <strong>Submitted:</strong>
                        <span>${formatDate(monthlyEval.submittedAt)}</span>
                    </div>
                    <div style="display: flex; justify-content: space-between; padding: 0.5rem 0;">
                        <strong>Overall Rating:</strong>
                        <span style="font-size: 1.25rem; font-weight: 700; color: var(--primary-color);">
                            ${(monthlyEval.overallRating || 0).toFixed(1)} / 5.0
                        </span>
                    </div>
                </div>
            </div>

            <div>
                <h3 style="margin-bottom: 1rem; padding-bottom: 0.5rem; border-bottom: 2px solid var(--primary-color);">
                    <i class="fas fa-chart-bar"></i> Performance Ratings
                </h3>
                <div style="display: grid; gap: 1rem;">
                    ${monthlyEval.technicalSkills ? `
                        <div style="display: flex; justify-content: space-between; align-items: center;">
                            <span>Technical Skills</span>
                            <div style="display: flex; align-items: center; gap: 0.5rem;">
                                <div class="rating-stars" style="font-size: 1rem;">
                                    ${getRatingStars(monthlyEval.technicalSkills)}
                                </div>
                                <strong>${monthlyEval.technicalSkills}/5</strong>
                            </div>
                        </div>
                    ` : ''}
                    ${monthlyEval.communication ? `
                        <div style="display: flex; justify-content: space-between; align-items: center;">
                            <span>Communication</span>
                            <div style="display: flex; align-items: center; gap: 0.5rem;">
                                <div class="rating-stars" style="font-size: 1rem;">
                                    ${getRatingStars(monthlyEval.communication)}
                                </div>
                                <strong>${monthlyEval.communication}/5</strong>
                            </div>
                        </div>
                    ` : ''}
                    ${monthlyEval.professionalism ? `
                        <div style="display: flex; justify-content: space-between; align-items: center;">
                            <span>Professionalism</span>
                            <div style="display: flex; align-items: center; gap: 0.5rem;">
                                <div class="rating-stars" style="font-size: 1rem;">
                                    ${getRatingStars(monthlyEval.professionalism)}
                                </div>
                                <strong>${monthlyEval.professionalism}/5</strong>
                            </div>
                        </div>
                    ` : ''}
                    ${monthlyEval.workEthic ? `
                        <div style="display: flex; justify-content: space-between; align-items: center;">
                            <span>Work Ethic</span>
                            <div style="display: flex; align-items: center; gap: 0.5rem;">
                                <div class="rating-stars" style="font-size: 1rem;">
                                    ${getRatingStars(monthlyEval.workEthic)}
                                </div>
                                <strong>${monthlyEval.workEthic}/5</strong>
                            </div>
                        </div>
                    ` : ''}
                </div>
            </div>

            ${monthlyEval.attendanceDays !== undefined ? `
                <div>
                    <h3 style="margin-bottom: 1rem; padding-bottom: 0.5rem; border-bottom: 2px solid var(--primary-color);">
                        <i class="fas fa-calendar-check"></i> Attendance & Performance
                    </h3>
                    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 1rem;">
                        <div style="text-align: center; padding: 1rem; background: var(--bg-secondary); border-radius: var(--radius-md);">
                            <div style="font-size: 1.5rem; font-weight: 700; color: var(--primary-color);">
                                ${monthlyEval.attendanceDays || 0}
                            </div>
                            <div style="font-size: 0.75rem; color: var(--text-secondary);">Attendance Days</div>
                        </div>
                        <div style="text-align: center; padding: 1rem; background: var(--bg-secondary); border-radius: var(--radius-md);">
                            <div style="font-size: 1.5rem; font-weight: 700; color: var(--primary-color);">
                                ${monthlyEval.totalWorkingDays || 0}
                            </div>
                            <div style="font-size: 0.75rem; color: var(--text-secondary);">Total Working Days</div>
                        </div>
                        <div style="text-align: center; padding: 1rem; background: var(--bg-secondary); border-radius: var(--radius-md);">
                            <div style="font-size: 1.5rem; font-weight: 700; color: var(--primary-color);">
                                ${monthlyEval.tasksCompleted || 0}
                            </div>
                            <div style="font-size: 0.75rem; color: var(--text-secondary);">Tasks Completed</div>
                        </div>
                        <div style="text-align: center; padding: 1rem; background: var(--bg-secondary); border-radius: var(--radius-md);">
                            <div style="font-size: 1.5rem; font-weight: 700; color: var(--primary-color);">
                                ${monthlyEval.projectsInvolved || 0}
                            </div>
                            <div style="font-size: 0.75rem; color: var(--text-secondary);">Projects Involved</div>
                        </div>
                    </div>
                </div>
            ` : ''}

            ${monthlyEval.comments || monthlyEval.strengths || monthlyEval.areasForImprovement ? `
                <div>
                    <h3 style="margin-bottom: 1rem; padding-bottom: 0.5rem; border-bottom: 2px solid var(--primary-color);">
                        <i class="fas fa-comments"></i> Feedback
                    </h3>
                    ${monthlyEval.comments ? `
                        <div style="margin-bottom: 1rem;">
                            <strong style="display: block; margin-bottom: 0.5rem;">Comments:</strong>
                            <p style="line-height: 1.8; color: var(--text-secondary); white-space: pre-wrap;">
                                ${monthlyEval.comments}
                            </p>
                        </div>
                    ` : ''}
                    ${monthlyEval.strengths ? `
                        <div style="margin-bottom: 1rem;">
                            <strong style="display: block; margin-bottom: 0.5rem; color: var(--success-color);">Strengths:</strong>
                            <p style="line-height: 1.8; color: var(--text-secondary);">
                                ${monthlyEval.strengths}
                            </p>
                        </div>
                    ` : ''}
                    ${monthlyEval.areasForImprovement ? `
                        <div>
                            <strong style="display: block; margin-bottom: 0.5rem; color: var(--warning-color);">Areas for Improvement:</strong>
                            <p style="line-height: 1.8; color: var(--text-secondary);">
                                ${monthlyEval.areasForImprovement}
                            </p>
                        </div>
                    ` : ''}
                </div>
            ` : ''}
        </div>
    `;
    
    document.getElementById('evaluationModal').classList.add('active');
}

/**
 * View final supervisor evaluation
 */
function viewFinalEvaluation(applicationId) {
    const internshipData = activeInternships.find(item => item.application.id === applicationId);
    if (!internshipData || !internshipData.finalEvaluation) {
        showAlert('Final evaluation not available', 'info');
        return;
    }
    
    const finalEval = internshipData.finalEvaluation;
    
    document.getElementById('evaluationDetails').innerHTML = `
        <div style="text-align: center; padding: 2rem; background: linear-gradient(135deg, #0EA5E9 0%, #0284C7 100%); color: white; border-radius: var(--radius-md); margin-bottom: 1.5rem;">
            <div style="font-size: 3rem; margin-bottom: 1rem;">⭐</div>
            <h2 style="color: white; margin-bottom: 0.5rem;">Final Supervisor Evaluation</h2>
            <p style="opacity: 0.9;">${formatDate(finalEval.submittedAt)}</p>
        </div>

        <div style="display: grid; gap: 1.5rem;">
            <div>
                <h3 style="margin-bottom: 1rem; padding-bottom: 0.5rem; border-bottom: 2px solid #0EA5E9;">
                    <i class="fas fa-info-circle"></i> Evaluation Details
                </h3>
                <div style="display: grid; gap: 0.75rem;">
                    <div style="display: flex; justify-content: space-between; padding: 0.5rem 0; border-bottom: 1px solid var(--border-color);">
                        <strong>Supervisor:</strong>
                        <span>${finalEval.supervisorInfo?.name || 'Academic Supervisor'}</span>
                    </div>
                    <div style="display: flex; justify-content: space-between; padding: 0.5rem 0; border-bottom: 1px solid var(--border-color);">
                        <strong>Submitted:</strong>
                        <span>${formatDate(finalEval.submittedAt)}</span>
                    </div>
                    <div style="display: flex; justify-content: space-between; padding: 0.5rem 0;">
                        <strong>Overall Rating:</strong>
                        <span style="font-size: 1.25rem; font-weight: 700; color: #0EA5E9;">
                            ${(finalEval.overallRating || 0).toFixed(1)} / 5.0
                        </span>
                    </div>
                </div>
            </div>

            <div>
                <h3 style="margin-bottom: 1rem; padding-bottom: 0.5rem; border-bottom: 2px solid #0EA5E9;">
                    <i class="fas fa-chart-bar"></i> Performance Ratings
                </h3>
                <div style="display: grid; gap: 1rem;">
                    ${finalEval.technicalSkills ? `
                        <div style="display: flex; justify-content: space-between; align-items: center;">
                            <span>Technical Skills</span>
                            <div style="display: flex; align-items: center; gap: 0.5rem;">
                                <div class="rating-stars" style="font-size: 1rem;">
                                    ${getRatingStars(finalEval.technicalSkills)}
                                </div>
                                <strong>${finalEval.technicalSkills}/5</strong>
                            </div>
                        </div>
                    ` : ''}
                    ${finalEval.communication ? `
                        <div style="display: flex; justify-content: space-between; align-items: center;">
                            <span>Communication</span>
                            <div style="display: flex; align-items: center; gap: 0.5rem;">
                                <div class="rating-stars" style="font-size: 1rem;">
                                    ${getRatingStars(finalEval.communication)}
                                </div>
                                <strong>${finalEval.communication}/5</strong>
                            </div>
                        </div>
                    ` : ''}
                    ${finalEval.professionalism ? `
                        <div style="display: flex; justify-content: space-between; align-items: center;">
                            <span>Professionalism</span>
                            <div style="display: flex; align-items: center; gap: 0.5rem;">
                                <div class="rating-stars" style="font-size: 1rem;">
                                    ${getRatingStars(finalEval.professionalism)}
                                </div>
                                <strong>${finalEval.professionalism}/5</strong>
                            </div>
                        </div>
                    ` : ''}
                    ${finalEval.workEthic ? `
                        <div style="display: flex; justify-content: space-between; align-items: center;">
                            <span>Work Ethic</span>
                            <div style="display: flex; align-items: center; gap: 0.5rem;">
                                <div class="rating-stars" style="font-size: 1rem;">
                                    ${getRatingStars(finalEval.workEthic)}
                                </div>
                                <strong>${finalEval.workEthic}/5</strong>
                            </div>
                        </div>
                    ` : ''}
                </div>
            </div>

            ${finalEval.comments || finalEval.strengths || finalEval.areasForImprovement || finalEval.recommendation ? `
                <div>
                    <h3 style="margin-bottom: 1rem; padding-bottom: 0.5rem; border-bottom: 2px solid #0EA5E9;">
                        <i class="fas fa-comments"></i> Detailed Feedback
                    </h3>
                    ${finalEval.comments ? `
                        <div style="margin-bottom: 1rem;">
                            <strong style="display: block; margin-bottom: 0.5rem;">Comments:</strong>
                            <p style="line-height: 1.8; color: var(--text-secondary); white-space: pre-wrap;">
                                ${finalEval.comments}
                            </p>
                        </div>
                    ` : ''}
                    ${finalEval.strengths ? `
                        <div style="margin-bottom: 1rem;">
                            <strong style="display: block; margin-bottom: 0.5rem; color: var(--success-color);">Strengths:</strong>
                            <p style="line-height: 1.8; color: var(--text-secondary);">
                                ${finalEval.strengths}
                            </p>
                        </div>
                    ` : ''}
                    ${finalEval.areasForImprovement ? `
                        <div style="margin-bottom: 1rem;">
                            <strong style="display: block; margin-bottom: 0.5rem; color: var(--warning-color);">Areas for Improvement:</strong>
                            <p style="line-height: 1.8; color: var(--text-secondary);">
                                ${finalEval.areasForImprovement}
                            </p>
                        </div>
                    ` : ''}
                    ${finalEval.recommendation ? `
                        <div>
                            <strong style="display: block; margin-bottom: 0.5rem; color: #0EA5E9;">Recommendation:</strong>
                            <p style="line-height: 1.8; color: var(--text-secondary);">
                                ${finalEval.recommendation}
                            </p>
                        </div>
                    ` : ''}
                </div>
            ` : ''}
        </div>
    `;
    
    document.getElementById('evaluationModal').classList.add('active');
}
