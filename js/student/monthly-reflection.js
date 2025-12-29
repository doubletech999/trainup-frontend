// ===== TrainUp - Student Monthly Reflection JavaScript =====

let activeApplications = [];
let currentApplication = null;
let currentMonthNumber = null;
let existingReflections = [];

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
    await loadActiveApplications();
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
 * Load active internship applications
 */
async function loadActiveApplications() {
    try {
        const response = await apiRequest(API_ENDPOINTS.APPLICATIONS.MY_APPLICATIONS, {
            method: 'GET'
        });

        if (response.success) {
            activeApplications = response.data || [];
            
            // Filter only accepted applications
            const acceptedApplications = activeApplications.filter(app => 
                app.status === 'ACCEPTED'
            );

            const select = document.getElementById('applicationSelect');
            select.innerHTML = '<option value="">-- Select an internship --</option>';

            if (acceptedApplications.length === 0) {
                select.innerHTML = '<option value="">No active internships found</option>';
                return;
            }

            acceptedApplications.forEach(app => {
                const option = document.createElement('option');
                option.value = app.id;
                option.textContent = app.internship?.title || `Internship ${app.id}`;
                select.appendChild(option);
            });
        }
    } catch (error) {
        console.error('Error loading applications:', error);
        showAlert('Failed to load applications. Please try again.', 'error');
    }
}

/**
 * Load reflections for selected application
 */
async function loadApplicationReflections() {
    const applicationId = document.getElementById('applicationSelect').value;
    
    if (!applicationId) {
        document.getElementById('reflectionFormSection').style.display = 'none';
        document.getElementById('previousReflectionsSection').style.display = 'none';
        return;
    }

    currentApplication = activeApplications.find(app => app.id === applicationId);
    if (!currentApplication) return;

    // Get current month based on internship start date
    const startDate = currentApplication.internship?.startDate 
        ? new Date(currentApplication.internship.startDate) 
        : new Date();
    const today = new Date();
    
    const monthsSinceStart = (today.getFullYear() - startDate.getFullYear()) * 12 
        + (today.getMonth() - startDate.getMonth());
    currentMonthNumber = Math.max(1, monthsSinceStart + 1);

    // Load existing reflections
    await loadExistingReflections(applicationId);

    // Show form for current month if reflection doesn't exist
    const currentReflection = existingReflections.find(r => r.monthNumber === currentMonthNumber);
    
    if (!currentReflection) {
        showReflectionForm(currentMonthNumber);
    } else {
        document.getElementById('reflectionFormSection').style.display = 'none';
    }

    // Display previous reflections
    displayPreviousReflections();
}

/**
 * Load existing reflections
 */
async function loadExistingReflections(applicationId) {
    try {
        const response = await apiRequest(
            API_ENDPOINTS.STUDENT_REFLECTIONS.GET_BY_APPLICATION(applicationId),
            { method: 'GET' }
        );

        if (response.success) {
            existingReflections = response.data || [];
        }
    } catch (error) {
        console.error('Error loading reflections:', error);
        existingReflections = [];
    }
}

/**
 * Show reflection form for a specific month
 */
function showReflectionForm(monthNumber) {
    document.getElementById('applicationId').value = currentApplication.id;
    document.getElementById('monthNumber').value = monthNumber;
    
    const formTitle = document.getElementById('formTitle');
    formTitle.textContent = `Month ${monthNumber} Reflection - ${currentApplication.internship?.title || 'Internship'}`;

    // Check if reflection exists for this month
    const existingReflection = existingReflections.find(r => r.monthNumber === monthNumber);
    
    if (existingReflection) {
        // Load existing reflection data
        document.getElementById('topicTitle').value = existingReflection.topicTitle || '';
        document.getElementById('whatIDid').value = existingReflection.whatIDid || '';
        document.getElementById('keyTasks').value = existingReflection.keyTasks || '';
        document.getElementById('toolsAndTechnologies').value = existingReflection.toolsAndTechnologiesUsed || '';
        document.getElementById('challengesAndSolutions').value = existingReflection.challengesAndSolutions || '';
        document.getElementById('whatILearned').value = existingReflection.whatILearned || '';
    } else {
        // Clear form
        document.getElementById('reflectionForm').reset();
        document.getElementById('applicationId').value = currentApplication.id;
        document.getElementById('monthNumber').value = monthNumber;
    }

    document.getElementById('reflectionFormSection').style.display = 'block';
}

/**
 * Handle reflection form submission
 */
async function handleSubmitReflection(event) {
    event.preventDefault();

    const applicationId = document.getElementById('applicationId').value;
    const monthNumber = parseInt(document.getElementById('monthNumber').value);
    const topicTitle = document.getElementById('topicTitle').value.trim();
    const whatIDid = document.getElementById('whatIDid').value.trim();
    const keyTasks = document.getElementById('keyTasks').value.trim();
    const toolsAndTechnologies = document.getElementById('toolsAndTechnologies').value.trim();
    const challengesAndSolutions = document.getElementById('challengesAndSolutions').value.trim();
    const whatILearned = document.getElementById('whatILearned').value.trim();

    if (!topicTitle || !whatIDid) {
        showAlert('Please fill in all required fields (Topic Title and What I Did)', 'error');
        return;
    }

    const submitBtn = document.getElementById('submitBtn');
    const submitBtnText = document.getElementById('submitBtnText');
    const submitBtnLoader = document.getElementById('submitBtnLoader');

    submitBtn.disabled = true;
    submitBtnText.style.display = 'none';
    submitBtnLoader.style.display = 'inline-block';

    try {
        const reflectionData = {
            applicationId: applicationId,
            monthNumber: monthNumber,
            topicTitle: topicTitle,
            whatIDid: whatIDid,
            keyTasks: keyTasks || null,
            toolsAndTechnologiesUsed: toolsAndTechnologies || null,
            challengesAndSolutions: challengesAndSolutions || null,
            whatILearned: whatILearned || null
        };

        const response = await apiRequest(API_ENDPOINTS.STUDENT_REFLECTIONS.CREATE, {
            method: 'POST',
            body: JSON.stringify(reflectionData)
        });

        if (response.success) {
            showAlert('Reflection saved successfully!', 'success');
            
            // Reload reflections
            await loadExistingReflections(applicationId);
            displayPreviousReflections();
            
            // Hide form or update it
            document.getElementById('reflectionFormSection').style.display = 'none';
        } else {
            showAlert(response.message || 'Failed to save reflection. Please try again.', 'error');
        }
    } catch (error) {
        console.error('Error saving reflection:', error);
        showAlert('Failed to save reflection. Please try again.', 'error');
    } finally {
        submitBtn.disabled = false;
        submitBtnText.style.display = 'inline-block';
        submitBtnLoader.style.display = 'none';
    }
}

/**
 * Display previous reflections
 */
function displayPreviousReflections() {
    const container = document.getElementById('previousReflectionsList');
    const section = document.getElementById('previousReflectionsSection');
    
    if (existingReflections.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-book-open"></i>
                <p>No reflections yet. Start documenting your journey!</p>
            </div>
        `;
        section.style.display = existingReflections.length > 0 ? 'block' : 'none';
        return;
    }

    section.style.display = 'block';

    container.innerHTML = existingReflections.map(reflection => {
        const monthName = new Date(2024, reflection.monthNumber - 1, 1).toLocaleString('en-US', { month: 'long' });
        
        return `
            <div class="reflection-card">
                <div class="reflection-card-header">
                    <span class="month-badge">Month ${reflection.monthNumber} - ${monthName}</span>
                    <button class="btn btn-sm btn-outline" onclick="editReflection(${reflection.monthNumber})">
                        <i class="fas fa-edit"></i> Edit
                    </button>
                </div>
                
                <div class="reflection-content">
                    ${reflection.topicTitle ? `
                        <div class="reflection-field">
                            <span class="reflection-field-label">Topic:</span>
                            <div class="reflection-field-value">${reflection.topicTitle}</div>
                        </div>
                    ` : ''}
                    
                    ${reflection.whatIDid ? `
                        <div class="reflection-field">
                            <span class="reflection-field-label">What I Did:</span>
                            <div class="reflection-field-value">${reflection.whatIDid.replace(/\n/g, '<br>')}</div>
                        </div>
                    ` : ''}
                    
                    ${reflection.keyTasks ? `
                        <div class="reflection-field">
                            <span class="reflection-field-label">Key Tasks:</span>
                            <div class="reflection-field-value">${reflection.keyTasks.replace(/\n/g, '<br>')}</div>
                        </div>
                    ` : ''}
                    
                    ${reflection.toolsAndTechnologiesUsed ? `
                        <div class="reflection-field">
                            <span class="reflection-field-label">Tools & Technologies:</span>
                            <div class="reflection-field-value">${reflection.toolsAndTechnologiesUsed}</div>
                        </div>
                    ` : ''}
                    
                    ${reflection.challengesAndSolutions ? `
                        <div class="reflection-field">
                            <span class="reflection-field-label">Challenges & Solutions:</span>
                            <div class="reflection-field-value">${reflection.challengesAndSolutions.replace(/\n/g, '<br>')}</div>
                        </div>
                    ` : ''}
                    
                    ${reflection.whatILearned ? `
                        <div class="reflection-field">
                            <span class="reflection-field-label">What I Learned:</span>
                            <div class="reflection-field-value">${reflection.whatILearned.replace(/\n/g, '<br>')}</div>
                        </div>
                    ` : ''}
                </div>
            </div>
        `;
    }).join('');
}

/**
 * Edit reflection
 */
function editReflection(monthNumber) {
    currentMonthNumber = monthNumber;
    showReflectionForm(monthNumber);
    
    // Scroll to form
    document.getElementById('reflectionFormSection').scrollIntoView({ behavior: 'smooth' });
}

/**
 * Cancel reflection
 */
function cancelReflection() {
    document.getElementById('reflectionForm').reset();
    document.getElementById('reflectionFormSection').style.display = 'none';
}

