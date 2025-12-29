// ===== TrainUp - Timeline, Analytics & PDF Export Functions =====

// Timeline View Functions
async function loadTimeline(applicationId) {
    try {
        const response = await apiRequest(
            API_ENDPOINTS.TIMELINE.GET_TIMELINE(applicationId),
            { method: 'GET' }
        );

        if (response.success && response.data) {
            displayTimeline(response.data, applicationId);
            await loadAnalytics(applicationId);
        }
    } catch (error) {
        console.error('Error loading timeline:', error);
    }
}

function displayTimeline(timelineData, applicationId) {
    const container = document.getElementById('timelineContainer');
    const section = document.getElementById('timelineSection');
    
    if (!timelineData || timelineData.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-calendar-alt"></i>
                <p>No timeline data available yet</p>
            </div>
        `;
        if (section) section.style.display = 'block';
        return;
    }

    if (section) section.style.display = 'block';

    container.innerHTML = timelineData.map((month) => {
        const evaluation = month.companyEvaluation;
        const reflection = month.studentReflection;
        
        return `
            <div class="timeline-item" style="
                position: relative;
                padding: 1.5rem;
                margin-bottom: 2rem;
                background: var(--bg-primary);
                border: 1px solid var(--border-color);
                border-radius: var(--radius-lg);
                border-left: 4px solid var(--primary-color);
            ">
                <div style="display: flex; align-items: center; gap: 1rem; margin-bottom: 1rem;">
                    <div style="
                        width: 50px;
                        height: 50px;
                        background: linear-gradient(135deg, #2563EB 0%, #1E40AF 100%);
                        color: white;
                        border-radius: 50%;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        font-weight: 700;
                        font-size: 1.25rem;
                    ">
                        ${month.monthNumber}
                    </div>
                    <div>
                        <h3 style="margin: 0;">Month ${month.monthNumber}</h3>
                        <p style="margin: 0; color: var(--text-secondary); font-size: 0.875rem;">
                            ${evaluation ? formatDate(evaluation.createdAt) : 'No evaluation yet'}
                        </p>
                    </div>
                </div>

                ${evaluation ? `
                    <div style="margin-bottom: 1rem; padding: 1rem; background: var(--bg-secondary); border-radius: var(--radius-md);">
                        <h4 style="margin: 0 0 0.5rem 0; color: var(--primary-color);">
                            <i class="fas fa-building"></i> Company Evaluation
                        </h4>
                        <div style="display: flex; gap: 1rem; flex-wrap: wrap;">
                            <div>
                                <span style="font-size: 0.875rem; color: var(--text-secondary);">Overall:</span>
                                <strong>${evaluation.overallRating || 'N/A'}/5</strong>
                                ${getRatingStars(evaluation.overallRating || 0)}
                            </div>
                            ${month.progressIndicators ? Object.entries(month.progressIndicators).map(([skill, status]) => `
                                <div style="display: flex; align-items: center; gap: 0.5rem;">
                                    <span style="font-size: 0.875rem;">${skill}:</span>
                                    ${getProgressIndicator(status)}
                                </div>
                            `).join('') : ''}
                        </div>
                        ${month.highlight ? `
                            <div style="margin-top: 0.5rem; padding: 0.5rem; background: #FEF3C7; border-radius: var(--radius-sm);">
                                <strong>Highlight:</strong> ${month.highlight}
                            </div>
                        ` : ''}
                    </div>
                ` : ''}

                ${reflection ? `
                    <div style="padding: 1rem; background: #E0F2FE; border-radius: var(--radius-md);">
                        <h4 style="margin: 0 0 0.5rem 0; color: #0C4A6E;">
                            <i class="fas fa-book-open"></i> Your Reflection
                        </h4>
                        ${reflection.topicTitle ? `<p><strong>Topic:</strong> ${reflection.topicTitle}</p>` : ''}
                        ${reflection.whatILearned ? `<p style="font-size: 0.875rem;">${reflection.whatILearned.substring(0, 150)}...</p>` : ''}
                    </div>
                ` : ''}
            </div>
        `;
    }).join('');
}

function getProgressIndicator(status) {
    switch(status) {
        case 'Improved':
            return '<span style="color: #10B981;">📈 Improved</span>';
        case 'Declined':
            return '<span style="color: #EF4444;">📉 Declined</span>';
        case 'Stable':
            return '<span style="color: #6B7280;">➡️ Stable</span>';
        default:
            return '';
    }
}

async function loadAnalytics(applicationId) {
    try {
        const growthResponse = await apiRequest(
            API_ENDPOINTS.TIMELINE.GROWTH_SCORE(applicationId),
            { method: 'GET' }
        );

        if (growthResponse.success && growthResponse.data) {
            displayGrowthScore(growthResponse.data);
        }

        const readinessResponse = await apiRequest(
            API_ENDPOINTS.TIMELINE.JOB_READINESS(applicationId),
            { method: 'GET' }
        );

        if (readinessResponse.success && readinessResponse.data) {
            displayJobReadiness(readinessResponse.data);
        }
    } catch (error) {
        console.error('Error loading analytics:', error);
    }
}

function displayGrowthScore(growthData) {
    const card = document.getElementById('growthScoreCard');
    const content = document.getElementById('growthScoreContent');
    const section = document.getElementById('analyticsSection');

    if (!growthData || !card) return;

    if (section) section.style.display = 'block';
    card.style.display = 'block';

    content.innerHTML = `
        <div style="text-align: center; margin-bottom: 1rem;">
            <div style="font-size: 3rem; font-weight: 700; color: var(--primary-color); margin-bottom: 0.5rem;">
                ${growthData.overallGrowthScore?.toFixed(2) || '0.00'}
            </div>
            <p style="color: var(--text-secondary); margin: 0;">Overall Growth Score</p>
        </div>
        <div style="display: grid; gap: 0.75rem;">
            <div>
                <div style="display: flex; justify-content: space-between; margin-bottom: 0.25rem;">
                    <span>Technical Skills</span>
                    <strong>${(growthData.technicalSkillsGrowth || 0).toFixed(2)}</strong>
                </div>
                <div style="height: 6px; background: var(--bg-secondary); border-radius: 3px; overflow: hidden;">
                    <div style="height: 100%; width: ${Math.min(100, ((growthData.technicalSkillsGrowth || 0) / 5) * 100)}%; background: #2563EB;"></div>
                </div>
            </div>
            <div>
                <div style="display: flex; justify-content: space-between; margin-bottom: 0.25rem;">
                    <span>Soft Skills</span>
                    <strong>${(growthData.softSkillsGrowth || 0).toFixed(2)}</strong>
                </div>
                <div style="height: 6px; background: var(--bg-secondary); border-radius: 3px; overflow: hidden;">
                    <div style="height: 100%; width: ${Math.min(100, ((growthData.softSkillsGrowth || 0) / 5) * 100)}%; background: #10B981;"></div>
                </div>
            </div>
        </div>
        ${growthData.growthDescription ? `
            <div style="margin-top: 1rem; padding: 0.75rem; background: var(--bg-secondary); border-radius: var(--radius-md);">
                <p style="font-size: 0.875rem; margin: 0; line-height: 1.5;">
                    ${growthData.growthDescription}
                </p>
            </div>
        ` : ''}
    `;
}

function displayJobReadiness(readinessData) {
    const card = document.getElementById('jobReadinessCard');
    const content = document.getElementById('jobReadinessContent');
    const section = document.getElementById('analyticsSection');

    if (!readinessData || !card) return;

    if (section) section.style.display = 'block';
    card.style.display = 'block';

    const percentage = readinessData.readinessPercentage || 0;
    const level = readinessData.readinessLevel || 'Not Assessed';

    content.innerHTML = `
        <div style="text-align: center; margin-bottom: 1rem;">
            <div style="font-size: 3rem; font-weight: 700; color: var(--primary-color); margin-bottom: 0.5rem;">
                ${percentage.toFixed(0)}%
            </div>
            <p style="color: var(--text-secondary); margin: 0;">Job Readiness</p>
            <span style="display: inline-block; margin-top: 0.5rem; padding: 0.25rem 0.75rem; background: var(--primary-color); color: white; border-radius: var(--radius-full); font-size: 0.875rem; font-weight: 600;">
                ${level}
            </span>
        </div>
        <div style="margin-bottom: 1rem;">
            <div style="height: 12px; background: var(--bg-secondary); border-radius: 6px; overflow: hidden; position: relative;">
                <div style="height: 100%; width: ${percentage}%; background: linear-gradient(90deg, #2563EB 0%, #10B981 100%); border-radius: 6px; transition: width 0.5s ease;"></div>
            </div>
        </div>
        ${readinessData.recommendation ? `
            <div style="padding: 0.75rem; background: var(--bg-secondary); border-radius: var(--radius-md);">
                <p style="font-size: 0.875rem; margin: 0; line-height: 1.5;">
                    ${readinessData.recommendation}
                </p>
            </div>
        ` : ''}
    `;
}

async function exportInternshipReport() {
    const applicationId = typeof activeInternships !== 'undefined' && activeInternships.length > 0 
        ? activeInternships[0].id 
        : null;
    
    if (!applicationId) {
        showAlert('Please select an internship first', 'error');
        return;
    }

    const btn = document.getElementById('pdfExportBtn');
    if (!btn) return;
    
    const originalText = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = 'Generating PDF...';

    try {
        const url = `${API_CONFIG.BASE_URL}${API_ENDPOINTS.REPORTS.INTERNSHIP_PDF(applicationId)}`;
        const token = localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);

        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error('Failed to generate PDF');
        }

        const blob = await response.blob();
        const downloadUrl = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = downloadUrl;
        a.download = `Internship_Report_${applicationId}_${new Date().toISOString().split('T')[0]}.pdf`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(downloadUrl);

        showAlert('PDF report downloaded successfully!', 'success');
    } catch (error) {
        console.error('Error exporting PDF:', error);
        showAlert('Failed to generate PDF report. Please try again.', 'error');
    } finally {
        btn.disabled = false;
        btn.innerHTML = originalText;
    }
}

