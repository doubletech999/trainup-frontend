// ===== TrainUp - Maintenance Mode Check =====

/**
 * Check if system is in maintenance mode
 * Returns true if in maintenance mode, false otherwise
 */
async function checkMaintenanceMode() {
    try {
        const response = await fetch(`${API_CONFIG.BASE_URL}${API_ENDPOINTS.DASHBOARD.MAINTENANCE_MODE}`);
        const data = await response.json();
        
        if (data.success && data.data && data.data.maintenanceMode === true) {
            return true;
        }
        return false;
    } catch (error) {
        console.error('Error checking maintenance mode:', error);
        // If we can't check, assume not in maintenance mode to avoid blocking users
        return false;
    }
}

/**
 * Redirect to maintenance page if in maintenance mode
 * Should be called at the start of each dashboard page
 * @param {string} userType - The user type (STUDENT, COMPANY, SUPERVISOR, ADMIN)
 */
async function redirectIfMaintenanceMode(userType) {
    // Admins should always have access, even during maintenance
    if (userType === 'ADMIN') {
        return;
    }
    
    const isMaintenanceMode = await checkMaintenanceMode();
    
    if (isMaintenanceMode) {
        // Redirect to maintenance page
        window.location.href = '../../pages/maintenance.html';
    }
}

