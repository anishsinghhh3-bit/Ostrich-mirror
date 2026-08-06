// ============================================================
// OSTRICH MIRROR - Background Service Worker (Phase 2)
// ============================================================
// This runs continuously in the background.
// It receives visit data, stores it, and runs analysis.
// ============================================================

// ------------------------------------------------------------------
// CONSTANTS & CONFIGURATION
// ------------------------------------------------------------------

const STORAGE_KEYS = {
    VISITS: 'ostrich_visits',           // Array of all visit records
    ANALYSIS: 'ostrich_analysis',       // Latest analysis results
    DAILY_STATS: 'ostrich_daily_stats', // Daily aggregated stats
    SETTINGS: 'ostrich_settings'        // User settings
};

const MAX_VISITS = 10000;  // Maximum number of visits to store (prevents unlimited growth)

// ------------------------------------------------------------------
// STORAGE HELPER FUNCTIONS
// ------------------------------------------------------------------

/**
 * Saves data to chrome.storage.local
 * @param {string} key - The storage key
 * @param {*} value - The data to save (must be JSON-serializable)
 * @returns {Promise} - Resolves when data is saved
 */
function saveToStorage(key, value) {
    return chrome.storage.local.set({ [key]: value });
}

/**
 * Reads data from chrome.storage.local
 * @param {string} key - The storage key
 * @returns {Promise} - Resolves with the stored value (or undefined if not found)
 */
function readFromStorage(key) {
    return chrome.storage.local.get([key]).then(result => result[key]);
}

/**
 * Reads all data from chrome.storage.local
 * @returns {Promise} - Resolves with all stored data
 */
function readAllStorage() {
    return chrome.storage.local.get(null);
}

// ------------------------------------------------------------------
// VISIT STORAGE FUNCTIONS
// ------------------------------------------------------------------

/**
 * Stores a new visit in the database
 * @param {Object} visitData - The visit data from content script
 * @returns {Promise} - Resolves when visit is stored
 */
function storeVisit(visitData) {
    return readFromStorage(STORAGE_KEYS.VISITS).then(existingVisits => {
        // If no visits exist yet, create an empty array
        let visits = existingVisits || [];
        
        // Add the new visit at the beginning (newest first)
        visits.unshift(visitData);
        
        // Limit the number of stored visits to prevent unlimited growth
        if (visits.length > MAX_VISITS) {
            visits = visits.slice(0, MAX_VISITS);
        }
        
        // Save back to storage
        return saveToStorage(STORAGE_KEYS.VISITS, visits);
    });
}

/**
 * Gets all stored visits
 * @returns {Promise<Array>} - Array of visit objects
 */
function getVisits() {
    return readFromStorage(STORAGE_KEYS.VISITS).then(visits => visits || []);
}

/**
 * Gets visits from the last N hours
 * @param {number} hours - Number of hours to look back
 * @returns {Promise<Array>} - Array of recent visit objects
 */
function getRecentVisits(hours = 24) {
    const cutoffTime = Date.now() - (hours * 60 * 60 * 1000);
    return getVisits().then(visits => {
        return visits.filter(visit => visit.timestamp > cutoffTime);
    });
}

// ------------------------------------------------------------------
// ANALYSIS ENGINE
// ------------------------------------------------------------------

/**
 * Analyzes browsing data and detects patterns
 * This is the core intelligence of Ostrich Mirror
 * @returns {Promise<Object>} - Analysis results
 */
function analyzeBrowsingData() {
    console.log('🪞 Ostrich Mirror: Running analysis...');
    
    return getVisits().then(visits => {
        if (visits.length === 0) {
            return {
                totalVisits: 0,
                message: 'No browsing data yet. Start browsing to see insights!',
                categories: {},
                domains: {},
                biasIndicators: {
                    confirmationBias: null,
                    ostrichEffect: null,
                    outdatedData: null
                }
            };
        }
        
        // ------------------------------------------------------------------
        // 1. COUNT VISITS BY CATEGORY
        // ------------------------------------------------------------------
        const categoryCount = {};
        const domainCount = {};
        const recentDomains = [];
        const now = Date.now();
        const oneHourAgo = now - (60 * 60 * 1000);
        
        visits.forEach(visit => {
            // Count by category
            const cat = visit.category || 'other';
            categoryCount[cat] = (categoryCount[cat] || 0) + 1;
            
            // Count by domain
            const domain = visit.domain || 'unknown';
            domainCount[domain] = (domainCount[domain] || 0) + 1;
            
            // Track recent domains (last hour)
            if (visit.timestamp > oneHourAgo) {
                recentDomains.push(domain);
            }
        });
        
        // Find most visited category
        let topCategory = 'none';
        let topCategoryCount = 0;
        for (const [cat, count] of Object.entries(categoryCount)) {
            if (count > topCategoryCount) {
                topCategoryCount = count;
                topCategory = cat;
            }
        }
        
        // Find most visited domain
        let topDomain = 'none';
        let topDomainCount = 0;
        for (const [domain, count] of Object.entries(domainCount)) {
            if (count > topDomainCount) {
                topDomainCount = count;
                topDomain = domain;
            }
        }
        
        // ------------------------------------------------------------------
        // 2. DETECT CONFIRMATION BIAS
        // ------------------------------------------------------------------
        // Confirmation bias: User visits the same category overwhelmingly
        // If > 70% of visits are to one category, that's a strong signal
        const totalVisits = visits.length;
        const biasScore = totalVisits > 0 ? (topCategoryCount / totalVisits) : 0;
        
        let confirmationBias = null;
        if (biasScore > 0.7 && totalVisits > 10) {
            confirmationBias = {
                level: biasScore > 0.85 ? 'high' : 'moderate',
                percentage: Math.round(biasScore * 100),
                category: topCategory,
                message: `You're spending ${Math.round(biasScore * 100)}% of your time on "${topCategory}" content. Consider exploring other perspectives.`
            };
        } else if (biasScore > 0.5 && totalVisits > 5) {
            confirmationBias = {
                level: 'mild',
                percentage: Math.round(biasScore * 100),
                category: topCategory,
                message: `You tend to favor "${topCategory}" content (${Math.round(biasScore * 100)}% of visits). Try diversifying your sources.`
            };
        }
        
        // ------------------------------------------------------------------
        // 3. DETECT OSTRICH EFFECT (Avoidance)
        // ------------------------------------------------------------------
        // Ostrich effect: User avoids certain categories entirely
        // If a major category (news, politics, finance) has 0 visits despite
        // being a significant part of the web, that's avoidance
        const majorCategories = ['news', 'politics', 'finance', 'health', 'tech'];
        const avoidedCategories = [];
        
        majorCategories.forEach(cat => {
            if (!categoryCount[cat] || categoryCount[cat] === 0) {
                avoidedCategories.push(cat);
            }
        });
        
        let ostrichEffect = null;
        if (avoidedCategories.length > 0 && totalVisits > 20) {
            ostrichEffect = {
                level: avoidedCategories.length > 2 ? 'high' : 'moderate',
                avoided: avoidedCategories,
                message: `You haven't visited any ${avoidedCategories.join(', ')} content recently. Are you avoiding these topics?`
            };
        }
        
        // ------------------------------------------------------------------
        // 4. DETECT OUTDATED DATA SOURCES
        // ------------------------------------------------------------------
        // This checks if the user is visiting pages that mention old dates
        // We look for year references in URLs or titles that are from 2018 or earlier
        const outdatedSources = [];
        visits.forEach(visit => {
            const combined = (visit.url + ' ' + visit.title).toLowerCase();
            // Check for old year references
            const oldYears = ['2018', '2019', '2020', '2021'];
            if (oldYears.some(year => combined.includes(year))) {
                // Check if it's a data/statistics page
                if (combined.includes('data') || combined.includes('statistic') || 
                    combined.includes('report') || combined.includes('research')) {
                    outdatedSources.push({
                        url: visit.url,
                        title: visit.title,
                        year: oldYears.find(y => combined.includes(y))
                    });
                }
            }
        });
        
        let outdatedData = null;
        if (outdatedSources.length > 0) {
            outdatedData = {
                count: outdatedSources.length,
                sources: outdatedSources.slice(0, 5), // Show up to 5
                message: `You've visited ${outdatedSources.length} page(s) with potentially outdated data (pre-2022). Consider checking for newer sources.`
            };
        }
        
        // ------------------------------------------------------------------
        // 5. BUILD AND RETURN ANALYSIS RESULT
        // ------------------------------------------------------------------
        const analysisResult = {
            timestamp: now,
            totalVisits: totalVisits,
            timeRange: {
                start: visits[visits.length - 1]?.timestamp || now,
                end: now
            },
            topCategory: topCategory,
            topCategoryCount: topCategoryCount,
            topDomain: topDomain,
            topDomainCount: topDomainCount,
            categories: categoryCount,
            domains: Object.keys(domainCount).slice(0, 10), // Top 10 domains
            biasIndicators: {
                confirmationBias: confirmationBias,
                ostrichEffect: ostrichEffect,
                outdatedData: outdatedData
            },
            // Generate a friendly summary message
            summary: generateSummary(confirmationBias, ostrichEffect, outdatedData, totalVisits)
        };
        
        // Save analysis results to storage
        return saveToStorage(STORAGE_KEYS.ANALYSIS, analysisResult).then(() => {
            console.log('🪞 Ostrich Mirror: Analysis complete and saved');
            return analysisResult;
        });
    });
}

/**
 * Generates a human-friendly summary message
 * @param {Object|null} confirmationBias - Confirmation bias detection result
 * @param {Object|null} ostrichEffect - Ostrich effect detection result
 * @param {Object|null} outdatedData - Outdated data detection result
 * @param {number} totalVisits - Total number of visits
 * @returns {string} - Friendly summary message
 */
function generateSummary(confirmationBias, ostrichEffect, outdatedData, totalVisits) {
    if (totalVisits === 0) {
        return 'Start browsing to see your information diet insights.';
    }
    
    const messages = [];
    
    if (confirmationBias) {
        messages.push(confirmationBias.message);
    }
    
    if (ostrichEffect) {
        messages.push(ostrichEffect.message);
    }
    
    if (outdatedData) {
        messages.push(outdatedData.message);
    }
    
    if (messages.length === 0 && totalVisits > 0) {
        messages.push(`You've visited ${totalVisits} pages. Your information diet looks balanced! Keep exploring diverse perspectives.`);
    }
    
    return messages.join(' ');
}

// ------------------------------------------------------------------
// MESSAGE HANDLING
// ------------------------------------------------------------------

/**
 * Handles incoming messages from content scripts and popup
 * IMPORTANT: Always validate incoming messages for security[reference:5]
 */
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    console.log('🪞 Ostrich Mirror: Received message:', message.type);
    
    // ------------------------------------------------------------------
    // Handle PAGE_VISIT messages from content script
    // ------------------------------------------------------------------
    if (message.type === 'PAGE_VISIT') {
        // SECURITY: Validate the message structure
        if (!message.data || typeof message.data !== 'object') {
            sendResponse({ status: 'error', message: 'Invalid data' });
            return true;
        }
        
        // SECURITY: Validate required fields
        const requiredFields = ['url', 'title', 'domain', 'timestamp'];
        for (const field of requiredFields) {
            if (!message.data[field]) {
                sendResponse({ status: 'error', message: 'Missing required field: ' + field });
                return true;
            }
        }
        
        // Store the visit
        storeVisit(message.data).then(() => {
            sendResponse({ status: 'ok' });
        }).catch(err => {
            console.error('🪞 Ostrich Mirror: Error storing visit:', err);
            sendResponse({ status: 'error', message: err.message });
        });
        
        return true; // Indicates we will respond asynchronously
    }
    
    // ------------------------------------------------------------------
    // Handle GET_ANALYSIS messages from popup
    // ------------------------------------------------------------------
    if (message.type === 'GET_ANALYSIS') {
        readFromStorage(STORAGE_KEYS.ANALYSIS).then(analysis => {
            if (analysis) {
                sendResponse({ status: 'ok', data: analysis });
            } else {
                // Run analysis if none exists
                analyzeBrowsingData().then(result => {
                    sendResponse({ status: 'ok', data: result });
                }).catch(err => {
                    sendResponse({ status: 'error', message: err.message });
                });
            }
        }).catch(err => {
            sendResponse({ status: 'error', message: err.message });
        });
        
        return true; // Indicates we will respond asynchronously
    }
    
    // ------------------------------------------------------------------
    // Handle FORCE_ANALYSIS messages (force a new analysis run)
    // ------------------------------------------------------------------
    if (message.type === 'FORCE_ANALYSIS') {
        analyzeBrowsingData().then(result => {
            sendResponse({ status: 'ok', data: result });
        }).catch(err => {
            sendResponse({ status: 'error', message: err.message });
        });
        return true;
    }
    
    // ------------------------------------------------------------------
    // Handle unknown message types
    // ------------------------------------------------------------------
    sendResponse({ status: 'error', message: 'Unknown message type' });
    return true;
});

// ------------------------------------------------------------------
// ALARM-BASED ANALYSIS
// ------------------------------------------------------------------

// Create an alarm that triggers every hour
// This ensures analysis runs regularly even when the popup isn't open
chrome.alarms.create('hourlyAnalysis', { 
    periodInMinutes: 60 
});

// Listen for alarm events
chrome.alarms.onAlarm.addListener((alarm) => {
    if (alarm.name === 'hourlyAnalysis') {
        console.log('🪞 Ostrich Mirror: Hourly analysis triggered');
        analyzeBrowsingData().catch(err => {
            console.error('🪞 Ostrich Mirror: Hourly analysis failed:', err);
        });
    }
});

// ------------------------------------------------------------------
// EXTENSION INITIALIZATION
// ------------------------------------------------------------------

// When the extension is installed or updated
chrome.runtime.onInstalled.addListener(() => {
    console.log('🪞 Ostrich Mirror: Extension installed/updated');
    
    // Initialize storage with empty data if needed
    readFromStorage(STORAGE_KEYS.VISITS).then(visits => {
        if (!visits) {
            return saveToStorage(STORAGE_KEYS.VISITS, []);
        }
    }).then(() => {
        // Run initial analysis
        return analyzeBrowsingData();
    }).catch(err => {
        console.error('🪞 Ostrich Mirror: Initialization error:', err);
    });
});

// When the service worker starts (browser launch or wake)
console.log('🪞 Ostrich Mirror: Background service worker started');

// ------------------------------------------------------------------
// CLEANUP: Remove old data periodically
// ------------------------------------------------------------------

/**
 * Cleans up old visits to prevent storage from growing too large
 * Runs once per day
 */
function cleanupOldData() {
    const oneWeekAgo = Date.now() - (7 * 24 * 60 * 60 * 1000);
    
    getVisits().then(visits => {
        const recentVisits = visits.filter(v => v.timestamp > oneWeekAgo);
        if (recentVisits.length < visits.length) {
            return saveToStorage(STORAGE_KEYS.VISITS, recentVisits);
        }
    }).catch(err => {
        console.error('🪞 Ostrich Mirror: Cleanup error:', err);
    });
}

// Run cleanup once per day
chrome.alarms.create('dailyCleanup', { periodInMinutes: 1440 }); // 24 hours

chrome.alarms.onAlarm.addListener((alarm) => {
    if (alarm.name === 'dailyCleanup') {
        cleanupOldData();
    }
});