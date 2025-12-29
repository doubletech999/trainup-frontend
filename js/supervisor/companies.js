// ===== TrainUp - Supervisor Companies JavaScript =====

let allCompanies = [];
let filteredCompanies = [];
let selectedCompany = null;
let currentIndustryFilter = 'all';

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

    // Load companies
    await loadCompanies();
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
 * Load companies
 */
async function loadCompanies() {
    try {
        console.log('Loading companies...');
        const response = await apiRequest('/supervisor/companies', {
            method: 'GET'
        });

        console.log('Companies response:', response);

        if (response.success) {
            allCompanies = response.data || [];
            console.log('Loaded companies:', allCompanies.length);
            filteredCompanies = [...allCompanies];
            populateIndustryFilter();
            filterCompanies();
        } else {
            throw new Error(response.message || 'Failed to load companies');
        }

    } catch (error) {
        console.error('Error loading companies:', error);
        
        const container = document.getElementById('companiesList');
        if (container) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-exclamation-circle"></i>
                    <h3>Error Loading Companies</h3>
                    <p>${error.message || 'Please refresh the page to try again'}</p>
                    <button class="btn btn-primary" onclick="location.reload()">
                        Refresh Page
                    </button>
                </div>
            `;
        }
    }
}

/**
 * Populate industry filter dropdown
 */
function populateIndustryFilter() {
    const industryFilter = document.getElementById('industryFilter');
    if (!industryFilter) return;

    // Get unique industries from companies
    const industries = [...new Set(allCompanies
        .map(company => company.companyProfile?.industry)
        .filter(industry => industry && industry.trim() !== '')
    )].sort();

    // Clear existing options except "All Industries"
    industryFilter.innerHTML = '<option value="all">All Industries</option>';

    // Add industry options
    industries.forEach(industry => {
        const option = document.createElement('option');
        option.value = industry;
        option.textContent = industry;
        industryFilter.appendChild(option);
    });
}

/**
 * Filter companies by industry and search
 */
function filterCompanies() {
    const industryFilter = document.getElementById('industryFilter');
    const searchInput = document.getElementById('searchCompany');
    
    currentIndustryFilter = industryFilter ? industryFilter.value : 'all';
    const searchQuery = searchInput ? searchInput.value.toLowerCase().trim() : '';

    // Start with all companies
    let filtered = [...allCompanies];

    // Filter by industry
    if (currentIndustryFilter !== 'all') {
        filtered = filtered.filter(company => {
            const industry = company.companyProfile?.industry || '';
            return industry === currentIndustryFilter;
        });
    }

    // Filter by search query
    if (searchQuery) {
        filtered = filtered.filter(company => {
            const profile = company.companyProfile || {};
            const companyName = (profile.companyName || '').toLowerCase();
            const email = (company.email || '').toLowerCase();
            const location = (profile.location || '').toLowerCase();
            const industry = (profile.industry || '').toLowerCase();
            
            return companyName.includes(searchQuery) ||
                   email.includes(searchQuery) ||
                   location.includes(searchQuery) ||
                   industry.includes(searchQuery);
        });
    }

    filteredCompanies = filtered;
    displayCompanies(filteredCompanies);
}

/**
 * Display companies grouped by industry
 */
function displayCompanies(companies) {
    const container = document.getElementById('companiesList');
    const countElement = document.getElementById('companiesCount');
    
    if (!container) {
        console.error('Companies list container not found');
        return;
    }
    
    if (countElement) {
        countElement.textContent = companies.length;
    }

    console.log('Displaying companies:', companies.length);

    if (companies.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-building"></i>
                <h3>No Companies Found</h3>
                <p>${currentIndustryFilter === 'all' ? 'No companies available' : 'No companies found in this industry'}</p>
            </div>
        `;
        return;
    }

    // Group companies by industry
    const companiesByIndustry = {};
    companies.forEach(company => {
        const industry = company.companyProfile?.industry || 'Other';
        if (!companiesByIndustry[industry]) {
            companiesByIndustry[industry] = [];
        }
        companiesByIndustry[industry].push(company);
    });

    // Sort industries alphabetically
    const sortedIndustries = Object.keys(companiesByIndustry).sort();

    // Display companies grouped by industry
    try {
        container.innerHTML = sortedIndustries.map(industry => {
            const industryCompanies = companiesByIndustry[industry];
            
            return `
                <div style="margin-bottom: 2.5rem;">
                    <div style="display: flex; align-items: center; gap: 1rem; margin-bottom: 1.5rem; padding-bottom: 0.75rem; border-bottom: 2px solid var(--primary-color);">
                        <i class="fas fa-industry" style="color: var(--text-white); font-size: 1.5rem;"></i>
                        <h2 style="margin: 0; color: var(--text-primary);">${industry}</h2>
                        <span style="background: var(--primary-light); color: var(--text-white); padding: 0.25rem 0.75rem; border-radius: var(--radius-full); font-size: 0.875rem; font-weight: 600;">
                            ${industryCompanies.length} ${industryCompanies.length === 1 ? 'Company' : 'Companies'}
                        </span>
                    </div>
                    <div style="display: grid; gap: 1.5rem;">
                        ${industryCompanies.map(company => createCompanyCard(company)).join('')}
                    </div>
                </div>
            `;
        }).join('');
    } catch (error) {
        console.error('Error rendering companies:', error);
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-exclamation-circle"></i>
                <h3>Error Displaying Companies</h3>
                <p>${error.message}</p>
            </div>
        `;
    }
}

/**
 * Create company card HTML
 */
function createCompanyCard(company) {
    const profile = company.companyProfile || {};
    const initials = profile.companyName ? profile.companyName.substring(0, 2).toUpperCase() : 'C';
    const contactPerson = profile.contactPerson || {};
    const verificationStatus = profile.verificationStatus || 'PENDING';
    const rawCompanyName = profile.companyName || 'Company';
    const safeCompanyName = rawCompanyName.replace(/'/g, "\\'");
    
    return `
        <div class="internship-card">
            <div class="internship-header">
                <div class="company-logo" style="font-size: 1.5rem;">
                    ${initials}
                </div>
                <div class="internship-title">
                    <h3>${profile.companyName || 'Company Name'}</h3>
                    <p class="company-name">
                        ${profile.industry || 'Industry'} • ${profile.companySize || 'N/A'} employees
                    </p>
                </div>
                <span class="status-badge ${verificationStatus === 'VERIFIED' ? 'approved' : verificationStatus === 'REJECTED' ? 'rejected' : 'pending'}">
                    ${verificationStatus}
                </span>
            </div>

            <div style="background: var(--bg-secondary); padding: 1rem; border-radius: var(--radius-md); margin: 1rem 0;">
                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem;">
                    <div>
                        <strong style="display: block; color: var(--text-secondary); font-size: 0.875rem; margin-bottom: 0.25rem;">
                            Email
                        </strong>
                        <span>${company.email || 'N/A'}</span>
                    </div>
                    <div>
                        <strong style="display: block; color: var(--text-secondary); font-size: 0.875rem; margin-bottom: 0.25rem;">
                            Location
                        </strong>
                        <span>${profile.location || 'N/A'}</span>
                    </div>
                    <div>
                        <strong style="display: block; color: var(--text-secondary); font-size: 0.875rem; margin-bottom: 0.25rem;">
                            Phone
                        </strong>
                        <span>${profile.phoneNumber || 'N/A'}</span>
                    </div>
                    ${profile.website ? `
                        <div>
                            <strong style="display: block; color: var(--text-secondary); font-size: 0.875rem; margin-bottom: 0.25rem;">
                                Website
                            </strong>
                            <a href="${profile.website}" target="_blank" style="color: var(--primary-color);">
                                <i class="fas fa-external-link-alt"></i> Visit
                            </a>
                        </div>
                    ` : ''}
                </div>
            </div>

            ${profile.description ? `
                <div style="margin: 1rem 0;">
                    <strong style="display: block; margin-bottom: 0.5rem;">
                        <i class="fas fa-info-circle"></i> About Company
                    </strong>
                    <p style="color: var(--text-secondary); line-height: 1.6;">
                        ${profile.description.substring(0, 200)}${profile.description.length > 200 ? '...' : ''}
                    </p>
                </div>
            ` : ''}

            ${contactPerson.name ? `
                <div style="background: #F0F9FF; padding: 1rem; border-radius: var(--radius-md); border-left: 4px solid var(--info-color); margin: 1rem 0;">
                    <strong style="display: block; margin-bottom: 0.5rem; color: var(--info-color);">
                        <i class="fas fa-user-tie"></i> Contact Person
                    </strong>
                    <div style="display: grid; gap: 0.5rem; color: var(--text-secondary);">
                        <div><strong>Name:</strong> ${contactPerson.name}</div>
                        ${contactPerson.position ? `<div><strong>Position:</strong> ${contactPerson.position}</div>` : ''}
                        ${contactPerson.email ? `<div><strong>Email:</strong> ${contactPerson.email}</div>` : ''}
                        ${contactPerson.phone ? `<div><strong>Phone:</strong> ${contactPerson.phone}</div>` : ''}
                    </div>
                </div>
            ` : ''}

            <div style="color: var(--text-light); font-size: 0.875rem; margin: 1rem 0;">
                <i class="fas fa-calendar"></i> Registered on ${formatDate(company.createdAt)}
            </div>

            <div class="internship-footer">
                <div class="internship-actions">
                    <button class="btn btn-outline btn-sm" onclick="startConversationWithCompany('${company.id}', '${safeCompanyName}')">
                        <i class="fas fa-comments"></i>
                        Message
                    </button>
                    <button class="btn btn-primary btn-sm" onclick="viewCompanyDetails('${company.id}')">
                        <i class="fas fa-eye"></i>
                        View Details
                    </button>
                </div>
            </div>
        </div>
    `;
}

/**
 * View company details in modal
 */
function viewCompanyDetails(companyId) {
    selectedCompany = filteredCompanies.find(c => c.id === companyId) || allCompanies.find(c => c.id === companyId);
    
    if (!selectedCompany) return;
    
    const profile = selectedCompany.companyProfile || {};
    const contactPerson = profile.contactPerson || {};
    
    const verificationStatus = profile.verificationStatus || 'PENDING';
    
    document.getElementById('companyDetails').innerHTML = `
        <div style="text-align: center; padding: 2rem; background: #496CEB; color: white; border-radius: var(--radius-md); margin-bottom: 1.5rem;">
            <div style="width: 100px; height: 100px; background: white; color: #496CEB; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 3rem; font-weight: 700; margin: 0 auto 1rem;">
                ${profile.companyName ? profile.companyName.substring(0, 2).toUpperCase() : 'C'}
            </div>
            <h2 style="color: white; margin-bottom: 0.5rem;">${profile.companyName || 'Company Name'}</h2>
            <p style="opacity: 0.9; margin-bottom: 0.5rem;">${profile.industry || 'Industry'}</p>
            <span class="status-badge ${verificationStatus === 'VERIFIED' ? 'approved' : verificationStatus === 'REJECTED' ? 'rejected' : 'pending'}" style="background: white; color: #496CEB;">
                ${verificationStatus}
            </span>
        </div>

        <div style="display: grid; gap: 1.5rem;">
            <!-- Basic Information -->
            <div>
                <h3 style="margin-bottom: 1rem; padding-bottom: 0.5rem; border-bottom: 2px solid var(--primary-color);">
                    <i class="fas fa-info-circle"></i> Basic Information
                </h3>
                <div style="display: grid; gap: 0.75rem;">
                    <div style="display: flex; justify-content: space-between; padding: 0.5rem 0; border-bottom: 1px solid var(--border-color);">
                        <strong>Email:</strong>
                        <span>${selectedCompany.email}</span>
                    </div>
                    <div style="display: flex; justify-content: space-between; padding: 0.5rem 0; border-bottom: 1px solid var(--border-color);">
                        <strong>Industry:</strong>
                        <span>${profile.industry || 'N/A'}</span>
                    </div>
                    <div style="display: flex; justify-content: space-between; padding: 0.5rem 0; border-bottom: 1px solid var(--border-color);">
                        <strong>Company Size:</strong>
                        <span>${profile.companySize || 'N/A'}</span>
                    </div>
                    <div style="display: flex; justify-content: space-between; padding: 0.5rem 0; border-bottom: 1px solid var(--border-color);">
                        <strong>Location:</strong>
                        <span>${profile.location || 'N/A'}</span>
                    </div>
                    <div style="display: flex; justify-content: space-between; padding: 0.5rem 0; border-bottom: 1px solid var(--border-color);">
                        <strong>Phone:</strong>
                        <span>${profile.phoneNumber || 'N/A'}</span>
                    </div>
                    ${profile.website ? `
                        <div style="display: flex; justify-content: space-between; padding: 0.5rem 0; border-bottom: 1px solid var(--border-color);">
                            <strong>Website:</strong>
                            <a href="${profile.website}" target="_blank" style="color: var(--primary-color);">
                                <i class="fas fa-external-link-alt"></i> Visit Website
                            </a>
                        </div>
                    ` : ''}
                    <div style="display: flex; justify-content: space-between; padding: 0.5rem 0;">
                        <strong>Registered:</strong>
                        <span>${formatDate(selectedCompany.createdAt)}</span>
                    </div>
                </div>
            </div>

            <!-- Description -->
            ${profile.description ? `
                <div>
                    <h3 style="margin-bottom: 1rem; padding-bottom: 0.5rem; border-bottom: 2px solid var(--primary-color);">
                        <i class="fas fa-align-left"></i> Company Description
                    </h3>
                    <p style="line-height: 1.8; color: var(--text-secondary);">
                        ${profile.description}
                    </p>
                </div>
            ` : ''}

            <!-- Contact Person -->
            ${contactPerson.name ? `
                <div>
                    <h3 style="margin-bottom: 1rem; padding-bottom: 0.5rem; border-bottom: 2px solid var(--primary-color);">
                        <i class="fas fa-user-tie"></i> Contact Person
                    </h3>
                    <div style="background: var(--bg-secondary); padding: 1.5rem; border-radius: var(--radius-md);">
                        <div style="display: grid; gap: 0.75rem;">
                            <div style="display: flex; justify-content: space-between;">
                                <strong>Name:</strong>
                                <span>${contactPerson.name}</span>
                            </div>
                            ${contactPerson.position ? `
                                <div style="display: flex; justify-content: space-between;">
                                    <strong>Position:</strong>
                                    <span>${contactPerson.position}</span>
                                </div>
                            ` : ''}
                            ${contactPerson.email ? `
                                <div style="display: flex; justify-content: space-between;">
                                    <strong>Email:</strong>
                                    <span>${contactPerson.email}</span>
                                </div>
                            ` : ''}
                            ${contactPerson.phone ? `
                                <div style="display: flex; justify-content: space-between;">
                                    <strong>Phone:</strong>
                                    <span>${contactPerson.phone}</span>
                                </div>
                            ` : ''}
                        </div>
                    </div>
                </div>
            ` : ''}
        </div>
    `;
    
    // Show modal
    document.getElementById('companyModal').classList.add('active');
}

/**
 * Close company modal
 */
function closeCompanyModal() {
    document.getElementById('companyModal').classList.remove('active');
    selectedCompany = null;
}

// Make functions globally available
function startConversationWithCompany(companyId, companyName) {
    const encodedName = encodeURIComponent(companyName || 'Company');
    window.location.href = `messages.html?companyId=${companyId}&companyName=${encodedName}`;
}

window.viewCompanyDetails = viewCompanyDetails;
window.closeCompanyModal = closeCompanyModal;
window.filterCompanies = filterCompanies;
window.startConversationWithCompany = startConversationWithCompany;
