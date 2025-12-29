// ===== TrainUp - Logger Utility =====
// Replaces console.log with environment-aware logging

/**
 * Logger utility for TrainUp Frontend
 * Only logs in development mode
 */
const Logger = {
    /**
     * Check if running in development mode
     */
    isDevelopment() {
        return window.location.hostname === 'localhost' || 
               window.location.hostname === '127.0.0.1' ||
               window.location.hostname === '';
    },

    /**
     * Log info message (only in development)
     */
    info(...args) {
        if (this.isDevelopment()) {
            console.log('[INFO]', ...args);
        }
    },

    /**
     * Log warning message (only in development)
     */
    warn(...args) {
        if (this.isDevelopment()) {
            console.warn('[WARN]', ...args);
        }
    },

    /**
     * Log error message (always logged, but formatted)
     */
    error(...args) {
        // Errors should always be logged, but formatted
        console.error('[ERROR]', ...args);
    },

    /**
     * Log debug message (only in development)
     */
    debug(...args) {
        if (this.isDevelopment()) {
            console.debug('[DEBUG]', ...args);
        }
    },

    /**
     * Log success message (only in development)
     */
    success(...args) {
        if (this.isDevelopment()) {
            console.log('[SUCCESS]', ...args);
        }
    }
};

// Make Logger globally available
window.Logger = Logger;

