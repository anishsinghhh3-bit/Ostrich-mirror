// ============================================================
// OSTRICH MIRROR - Content Script (Phase 4 - Final Fix)
// ============================================================
// This script runs on every webpage you visit.
// It captures page information and sends it to the background.
// ============================================================

// ------------------------------------------------------------------
// CONFIGURATION
// ------------------------------------------------------------------

// List of domains to ignore (no tracking on these)
const IGNORED_DOMAINS = [
    'chrome://',
    'chrome-extension://',
    'localhost',
    '127.0.0.1'
];

// ------------------------------------------------------------------
// HELPER FUNCTIONS
// ------------------------------------------------------------------

/**
 * Checks if a URL should be ignored
 * @param {string} url - The URL to check
 * @returns {boolean} - True if the URL should be ignored
 */
function shouldIgnoreUrl(url) {
    if (!url) return true;
    return IGNORED_DOMAINS.some(domain => url.startsWith(domain));
}

/**
 * Extracts the domain from a URL
 * @param {string} url - The full URL
 * @returns {string} - The domain (e.g., "example.com")
 */
function extractDomain(url) {
    try {
        const urlObj = new URL(url);
        return urlObj.hostname;
    } catch (e) {
        return 'unknown';
    }
}

/**
 * Extracts the path from a URL
 * @param {string} url - The full URL
 * @returns {string} - The path (e.g., "/articles/news")
 */
function extractPath(url) {
    try {
        const urlObj = new URL(url);
        return urlObj.pathname || '/';
    } catch (e) {
        return '/';
    }
}

/**
 * Gets page category based on URL and title
 * This is a simple rule-based categorizer
 * @param {string} url - The page URL
 * @param {string} title - The page title
 * @returns {string} - Category: 'news', 'social', 'tech', 'finance', 'politics', 'health', 'education', 'entertainment', 'shopping', 'other'
 */
function categorizePage(url, title) {
    const combined = (url + ' ' + title).toLowerCase();
    
    const categories = {
        'news': ['news', 'breaking', 'headline', 'cnn', 'bbc', 'nytimes', 'reuters', 'apnews', 'guardian', 'washingtonpost'],
        'social': ['facebook', 'twitter', 'instagram', 'linkedin', 'reddit', 'tiktok', 'youtube', 'social'],
        'tech': ['tech', 'github', 'stackoverflow', 'developer', 'programming', 'ai', 'software', 'coding', 'computer'],
        'finance': ['finance', 'invest', 'stock', 'market', 'trading', 'economy', 'bank', 'money', 'crypto', 'bitcoin'],
        'politics': ['politics', 'government', 'election', 'congress', 'senate', 'president', 'democrat', 'republican', 'policy'],
        'health': ['health', 'medical', 'doctor', 'hospital', 'disease', 'fitness', 'nutrition', 'wellness'],
        'education': ['edu', 'school', 'university', 'college', 'learn', 'course', 'study', 'academic', 'research'],
        'entertainment': ['movie', 'film', 'music', 'game', 'stream', 'netflix', 'spotify', 'entertainment', 'celebrity'],
        'shopping': ['shop', 'buy', 'amazon', 'ebay', 'etsy', 'store', 'product', 'deal', 'discount', 'cart']
    };
    
    for (const [category, keywords] of Object.entries(categories)) {
        if (keywords.some(keyword => combined.includes(keyword))) {
            return category;
        }
    }
    return 'other';
}

// ------------------------------------------------------------------
// EXTENSION VALIDITY CHECK
// ------------------------------------------------------------------

/**
 * Checks if the extension is still valid (not reloaded/updated)
 * @returns {boolean} - True if the extension context is valid
 */
function isExtensionValid() {
    try {
        // If chrome.runtime.id is undefined, the extension is invalid
        if (!chrome || !chrome.runtime || !chrome.runtime.id) {
            return false;
        }
        // Try a simple operation to see if the context is still alive
        // This will throw if the context is invalidated
        chrome.runtime.getManifest();
        return true;
    } catch (e) {
        return false;
    }
}

// ------------------------------------------------------------------
// MAIN TRACKING FUNCTION
// ------------------------------------------------------------------

/**
 * Tracks the current page visit
 * Captures URL, title, referrer, timestamp, and category
 * Sends data to background script via chrome.runtime.sendMessage
 */
function trackPageVisit() {
    // ================================================================
    // SAFETY CHECK 1: Make sure chrome.runtime is available
    // ================================================================
    if (typeof chrome === 'undefined' || !chrome.runtime) {
        console.log('🪞 Ostrich Mirror: chrome.runtime not available, skipping tracking');
        return;
    }

    // ================================================================
    // SAFETY CHECK 2: Make sure the extension context is still valid
    // ================================================================
    if (!isExtensionValid()) {
        // The extension was reloaded or updated
        // This content script is now orphaned - stop tracking
        console.log('🪞 Ostrich Mirror: Extension context invalidated, stopping tracking on this page');
        return;
    }

    // Get current page information
    const currentUrl = window.location.href;
    const pageTitle = document.title || 'Untitled';
    const referrer = document.referrer || '';
    const domain = extractDomain(currentUrl);
    const path = extractPath(currentUrl);
    const category = categorizePage(currentUrl, pageTitle);
    const timestamp = Date.now();
    
    // Check if we should ignore this page
    if (shouldIgnoreUrl(currentUrl)) {
        console.log('🪞 Ostrich Mirror: Ignoring page (internal/extension page)');
        return;
    }
    
    // Build the visit data object
    const visitData = {
        url: currentUrl,
        title: pageTitle,
        domain: domain,
        path: path,
        referrer: referrer,
        category: category,
        timestamp: timestamp,
        visitId: domain + '_' + timestamp  // Unique ID for this visit
    };
    
    console.log('🪞 Ostrich Mirror: Tracking page visit:', visitData.domain, '-', visitData.title.substring(0, 50));
    
    // ------------------------------------------------------------------
    // SEND MESSAGE TO BACKGROUND
    // ------------------------------------------------------------------
    // SAFETY: Use try-catch to handle any unexpected errors
    // ------------------------------------------------------------------
    try {
        chrome.runtime.sendMessage(
            {
                type: 'PAGE_VISIT',
                data: visitData
            },
            function(response) {
                // This callback runs when the background script responds
                // Check for extension context invalidation
                if (chrome.runtime.lastError) {
                    const errorMsg = chrome.runtime.lastError.message || '';
                    if (errorMsg.includes('context invalidated')) {
                        // Extension was reloaded - stop tracking on this page
                        console.log('🪞 Ostrich Mirror: Extension was reloaded, stopping tracking');
                    } else {
                        // Other error - log quietly
                        console.debug('🪞 Ostrich Mirror: Background not ready:', errorMsg);
                    }
                } else if (response && response.status === 'ok') {
                    console.log('🪞 Ostrich Mirror: Visit recorded successfully');
                }
            }
        );
    } catch (error) {
        // If anything goes wrong, log it but don't break the page
        if (error.message && error.message.includes('context invalidated')) {
            console.log('🪞 Ostrich Mirror: Extension was reloaded, stopping tracking on this page');
        } else {
            console.debug('🪞 Ostrich Mirror: Could not send message:', error.message);
        }
    }
}

// ------------------------------------------------------------------
// EVENT LISTENERS
// ------------------------------------------------------------------

// Track when the page finishes loading
// Using 'load' event ensures all resources are loaded
window.addEventListener('load', function() {
    // Small delay to ensure title is fully set
    setTimeout(trackPageVisit, 500);
});

// Also track when the page becomes visible (user switches back to tab)
// This helps capture pages that were loaded in background
document.addEventListener('visibilitychange', function() {
    if (document.visibilityState === 'visible') {
        // Page became visible — track it
        setTimeout(trackPageVisit, 300);
    }
});

// Track when the URL changes without a full page reload (SPA navigation)
// This uses the History API to detect URL changes
let lastUrl = window.location.href;

try {
    const urlObserver = new MutationObserver(function() {
        if (window.location.href !== lastUrl) {
            lastUrl = window.location.href;
            // Wait a moment for the page to update
            setTimeout(trackPageVisit, 800);
        }
    });

    // Start observing the document for changes that might indicate navigation
    urlObserver.observe(document, { subtree: true, childList: true });
} catch (error) {
    // Some pages might restrict MutationObserver
    console.debug('🪞 Ostrich Mirror: Could not set up URL observer:', error.message);
}

console.log('🪞 Ostrich Mirror: Content script loaded on', window.location.hostname);