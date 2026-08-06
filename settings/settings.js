// ============================================================
// OSTRICH MIRROR - Settings Page Script (Phase 3)
// ============================================================
// This handles the settings UI, stores user preferences,
// and manages data export/clear operations.
// ============================================================

document.addEventListener('DOMContentLoaded', function() {
    // ------------------------------------------------------------------
    // DOM REFERENCES
    // ------------------------------------------------------------------
    const retentionDays = document.getElementById('retentionDays');
    const maxVisits = document.getElementById('maxVisits');
    const sensitivity = document.getElementById('sensitivity');
    const ignoreInput = document.getElementById('ignoreInput');
    const addIgnoreBtn = document.getElementById('addIgnoreBtn');
    const ignoreList = document.getElementById('ignoreList');
    const exportBtn = document.getElementById('exportBtn');
    const clearBtn = document.getElementById('clearBtn');
    const saveBtn = document.getElementById('saveBtn');
    const closeBtn = document.getElementById('closeBtn');

    // State
    let ignoredDomains = [];

    // ------------------------------------------------------------------
    // STORAGE HELPERS
    // ------------------------------------------------------------------
    const SETTINGS_KEY = 'ostrich_settings';
    const VISITS_KEY = 'ostrich_visits';
    const ANALYSIS_KEY = 'ostrich_analysis';

    function saveSettings(settings) {
        return chrome.storage.local.set({ [SETTINGS_KEY]: settings });
    }

    function loadSettings() {
        return chrome.storage.local.get([SETTINGS_KEY]).then(result => {
            return result[SETTINGS_KEY] || {};
        });
    }

    function loadIgnoredDomains() {
        return loadSettings().then(settings => {
            return settings.ignoredDomains || [];
        });
    }

    function saveIgnoredDomains(domains) {
        return loadSettings().then(settings => {
            settings.ignoredDomains = domains;
            return saveSettings(settings);
        });
    }

    // ------------------------------------------------------------------
    // RENDER IGNORE LIST
    // ------------------------------------------------------------------
    function renderIgnoreList() {
        if (ignoredDomains.length === 0) {
            ignoreList.innerHTML = `<div class="ignore-empty">No domains ignored yet. Add one above.</div>`;
            return;
        }

        ignoreList.innerHTML = ignoredDomains.map(domain => `
            <span class="ignore-tag">
                ${domain}
                <button class="remove-btn" data-domain="${domain}" title="Remove from ignore list">×</button>
            </span>
        `).join('');

        // Add remove event listeners
        ignoreList.querySelectorAll('.remove-btn').forEach(btn => {
            btn.addEventListener('click', function() {
                const domain = this.dataset.domain;
                removeIgnoredDomain(domain);
            });
        });
    }

    // ------------------------------------------------------------------
    // MANAGE IGNORE LIST
    // ------------------------------------------------------------------
    function addIgnoredDomain(domain) {
        domain = domain.trim().toLowerCase();
        if (!domain) {
            showToast('Please enter a domain name', 'error');
            return;
        }

        // Validate domain format (simple check)
        if (!domain.match(/^[a-z0-9][a-z0-9.-]+\.[a-z]{2,}$/)) {
            showToast('Invalid domain format. Use example.com', 'error');
            return;
        }

        if (ignoredDomains.includes(domain)) {
            showToast(`"${domain}" is already in the ignore list`, 'error');
            return;
        }

        ignoredDomains.push(domain);
        saveIgnoredDomains(ignoredDomains).then(() => {
            renderIgnoreList();
            showToast(`Added "${domain}" to ignore list`, 'success');
            ignoreInput.value = '';
        });
    }

    function removeIgnoredDomain(domain) {
        ignoredDomains = ignoredDomains.filter(d => d !== domain);
        saveIgnoredDomains(ignoredDomains).then(() => {
            renderIgnoreList();
            showToast(`Removed "${domain}" from ignore list`, 'success');
        });
    }

    // ------------------------------------------------------------------
    // EXPORT DATA
    // ------------------------------------------------------------------
    function exportData() {
        chrome.storage.local.get([VISITS_KEY, ANALYSIS_KEY, SETTINGS_KEY]).then(result => {
            const exportData = {
                version: '1.0.0',
                exportedAt: new Date().toISOString(),
                settings: result[SETTINGS_KEY] || {},
                visits: result[VISITS_KEY] || [],
                analysis: result[ANALYSIS_KEY] || null
            };

            const json = JSON.stringify(exportData, null, 2);
            const blob = new Blob([json], { type: 'application/json' });
            const url = URL.createObjectURL(blob);

            // Create download link
            const a = document.createElement('a');
            a.href = url;
            a.download = `ostrich-mirror-data-${new Date().toISOString().slice(0, 10)}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);

            showToast(`Exported ${exportData.visits.length} visits`, 'success');
        }).catch(err => {
            showToast('Error exporting data: ' + err.message, 'error');
        });
    }

    // ------------------------------------------------------------------
    // CLEAR ALL DATA
    // ------------------------------------------------------------------
    function clearAllData() {
        if (!confirm('⚠️ Are you sure you want to delete ALL browsing data? This cannot be undone.')) {
            return;
        }

        if (!confirm('Really? All your browsing history tracked by Ostrich Mirror will be permanently deleted.')) {
            return;
        }

        chrome.storage.local.remove([VISITS_KEY, ANALYSIS_KEY]).then(() => {
            showToast('All data cleared successfully', 'success');
            // Reload settings to reflect empty state
            loadIgnoredDomains().then(domains => {
                ignoredDomains = domains;
                renderIgnoreList();
            });
        }).catch(err => {
            showToast('Error clearing data: ' + err.message, 'error');
        });
    }

    // ------------------------------------------------------------------
    // SAVE SETTINGS
    // ------------------------------------------------------------------
    function saveAllSettings() {
        const settings = {
            retentionDays: parseInt(retentionDays.value, 10),
            maxVisits: parseInt(maxVisits.value, 10),
            sensitivity: sensitivity.value,
            ignoredDomains: ignoredDomains
        };

        saveSettings(settings).then(() => {
            showToast('Settings saved successfully', 'success');
        }).catch(err => {
            showToast('Error saving settings: ' + err.message, 'error');
        });
    }

    // ------------------------------------------------------------------
    // LOAD SETTINGS
    // ------------------------------------------------------------------
    function loadAllSettings() {
        loadSettings().then(settings => {
            if (settings.retentionDays) {
                retentionDays.value = settings.retentionDays;
            }
            if (settings.maxVisits) {
                maxVisits.value = settings.maxVisits;
            }
            if (settings.sensitivity) {
                sensitivity.value = settings.sensitivity;
            }
            if (settings.ignoredDomains) {
                ignoredDomains = settings.ignoredDomains;
                renderIgnoreList();
            }
        }).catch(err => {
            console.error('Error loading settings:', err);
        });
    }

    // ------------------------------------------------------------------
    // TOAST NOTIFICATION
    // ------------------------------------------------------------------
    let toastTimeout = null;

    function showToast(message, type = 'info') {
        // Remove existing toast
        const existing = document.querySelector('.toast');
        if (existing) {
            existing.remove();
        }

        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.textContent = message;
        document.body.appendChild(toast);

        // Trigger visibility
        requestAnimationFrame(() => {
            toast.classList.add('visible');
        });

        // Auto-hide after 3 seconds
        clearTimeout(toastTimeout);
        toastTimeout = setTimeout(() => {
            toast.classList.remove('visible');
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }

    // ------------------------------------------------------------------
    // EVENT BINDING
    // ------------------------------------------------------------------

    // Add ignore domain
    addIgnoreBtn.addEventListener('click', function() {
        addIgnoredDomain(ignoreInput.value);
    });

    ignoreInput.addEventListener('keydown', function(e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            addIgnoredDomain(this.value);
        }
    });

    // Export data
    exportBtn.addEventListener('click', exportData);

    // Clear all data
    clearBtn.addEventListener('click', clearAllData);

    // Save settings
    saveBtn.addEventListener('click', saveAllSettings);

    // Close (go back to popup)
    closeBtn.addEventListener('click', function() {
        window.close();
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', function(e) {
        // Ctrl/Cmd + S to save
        if ((e.ctrlKey || e.metaKey) && e.key === 's') {
            e.preventDefault();
            saveBtn.click();
        }
        // Escape to close
        if (e.key === 'Escape') {
            closeBtn.click();
        }
    });

    // ------------------------------------------------------------------
    // INITIALIZATION
    // ------------------------------------------------------------------
    loadAllSettings();
});