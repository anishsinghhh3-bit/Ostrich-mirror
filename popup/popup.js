// ============================================================
// OSTRICH MIRROR - Popup Script (Phase 3)
// ============================================================
// This handles the tabbed UI, fetches data from background,
// and renders the three different views.
// ============================================================

// Wait for DOM to be ready
document.addEventListener('DOMContentLoaded', function() {
    // ------------------------------------------------------------------
    // DOM REFERENCES
    // ------------------------------------------------------------------
    const tabs = document.querySelectorAll('.tab-btn');
    const panels = {
        overview: document.getElementById('tab-overview'),
        insights: document.getElementById('tab-insights'),
        categories: document.getElementById('tab-categories')
    };
    const overviewContent = document.getElementById('overview-content');
    const insightsContent = document.getElementById('insights-content');
    const categoriesContent = document.getElementById('categories-content');
    const refreshBtn = document.getElementById('refreshBtn');
    const settingsBtn = document.getElementById('settingsBtn');

    // State
    let currentTab = 'overview';
    let cachedData = null;

    // ------------------------------------------------------------------
    // TAB SWITCHING
    // ------------------------------------------------------------------
    function switchTab(tabId) {
        // Update button states
        tabs.forEach(btn => {
            const tab = btn.dataset.tab;
            const isActive = tab === tabId;
            btn.classList.toggle('active', isActive);
            btn.setAttribute('aria-selected', isActive);
        });

        // Update panel visibility
        Object.keys(panels).forEach(key => {
            panels[key].classList.toggle('active', key === tabId);
        });

        currentTab = tabId;

        // Render content based on tab
        if (cachedData) {
            renderTabContent(tabId, cachedData);
        } else {
            showLoading(tabId);
        }
    }

    // Tab click handlers
    tabs.forEach(btn => {
        btn.addEventListener('click', function() {
            const tabId = this.dataset.tab;
            if (tabId !== currentTab) {
                switchTab(tabId);
            }
        });
    });

    // Keyboard navigation for tabs
    tabs.forEach((btn, index) => {
        btn.addEventListener('keydown', function(e) {
            const totalTabs = tabs.length;
            let newIndex = index;

            if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
                e.preventDefault();
                newIndex = (index + 1) % totalTabs;
            } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
                e.preventDefault();
                newIndex = (index - 1 + totalTabs) % totalTabs;
            } else if (e.key === 'Home') {
                e.preventDefault();
                newIndex = 0;
            } else if (e.key === 'End') {
                e.preventDefault();
                newIndex = totalTabs - 1;
            }

            if (newIndex !== index) {
                tabs[newIndex].click();
                tabs[newIndex].focus();
            }
        });
    });

    // ------------------------------------------------------------------
    // LOADING STATES
    // ------------------------------------------------------------------
    function showLoading(tabId) {
        const contentMap = {
            overview: overviewContent,
            insights: insightsContent,
            categories: categoriesContent
        };
        const container = contentMap[tabId];
        if (container) {
            container.innerHTML = `
                <div class="loading-state">
                    <div class="spinner"></div>
                    <p>Loading your information profile...</p>
                </div>
            `;
        }
    }

    function showEmpty(container, title, message) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">🔍</div>
                <div class="empty-title">${title || 'No data yet'}</div>
                <div class="empty-message">${message || 'Browse some websites and check back.'}</div>
            </div>
        `;
    }

    // ------------------------------------------------------------------
    // FORMAT HELPERS
    // ------------------------------------------------------------------
    function formatTime(timestamp) {
        if (!timestamp) return 'Unknown';
        const date = new Date(timestamp);
        return date.toLocaleString();
    }

    function getCategoryEmoji(category) {
        const map = {
            'news': '📰',
            'social': '💬',
            'tech': '💻',
            'finance': '💰',
            'politics': '🏛️',
            'health': '❤️',
            'education': '📚',
            'entertainment': '🎬',
            'shopping': '🛍️',
            'other': '📄'
        };
        return map[category] || '📄';
    }

    function getAlertLevel(level) {
        const map = {
            'mild': { class: 'mild', label: 'Mild' },
            'moderate': { class: 'moderate', label: 'Moderate' },
            'high': { class: 'high', label: 'High' },
            'none': { class: 'none', label: 'None' }
        };
        return map[level] || map.none;
    }

    function getSeverityClass(level) {
        const map = {
            'mild': 'info',
            'moderate': 'warning',
            'high': 'danger'
        };
        return map[level] || 'info';
    }

    function getSeverityEmoji(level) {
        const map = {
            'mild': 'ℹ️',
            'moderate': '⚠️',
            'high': '🚨'
        };
        return map[level] || 'ℹ️';
    }

    // ------------------------------------------------------------------
    // RENDER FUNCTIONS
    // ------------------------------------------------------------------
    function renderTabContent(tabId, data) {
        switch(tabId) {
            case 'overview':
                renderOverview(data);
                break;
            case 'insights':
                renderInsights(data);
                break;
            case 'categories':
                renderCategories(data);
                break;
        }
    }

    // ------------------------------------------------------------------
    // RENDER: OVERVIEW TAB
    // ------------------------------------------------------------------
    function renderOverview(data) {
        const total = data.totalVisits || 0;

        if (total === 0) {
            showEmpty(overviewContent, 'No browsing data yet', 
                'Start visiting websites and your information profile will appear here.');
            return;
        }

        // Count categories for top category display
        const categories = data.categories || {};
        let topCat = 'None';
        let topCount = 0;
        let totalCats = 0;
        for (const [cat, count] of Object.entries(categories)) {
            totalCats += count;
            if (count > topCount) {
                topCount = count;
                topCat = cat;
            }
        }

        // Build alert cards
        let alertsHtml = '';
        const biases = data.biasIndicators || {};

        // Confirmation bias alert
        if (biases.confirmationBias) {
            const cb = biases.confirmationBias;
            const severity = getSeverityClass(cb.level);
            const emoji = getSeverityEmoji(cb.level);
            alertsHtml += `
                <div class="alert-card ${severity}">
                    <div class="alert-header">
                        <span class="alert-icon">${emoji}</span>
                        <span class="alert-title">Confirmation Bias</span>
                        <span style="margin-left:auto;font-size:12px;color:var(--text-muted);">
                            ${cb.percentage}% on "${cb.category}"
                        </span>
                    </div>
                    <div class="alert-message">${cb.message}</div>
                </div>
            `;
        }

        // Ostrich effect alert
        if (biases.ostrichEffect) {
            const oe = biases.ostrichEffect;
            const severity = getSeverityClass(oe.level);
            const emoji = getSeverityEmoji(oe.level);
            const avoided = oe.avoided ? oe.avoided.join(', ') : 'some topics';
            alertsHtml += `
                <div class="alert-card ${severity}">
                    <div class="alert-header">
                        <span class="alert-icon">${emoji}</span>
                        <span class="alert-title">Ostrich Effect</span>
                        <span style="margin-left:auto;font-size:12px;color:var(--text-muted);">
                            Avoiding: ${avoided}
                        </span>
                    </div>
                    <div class="alert-message">${oe.message}</div>
                </div>
            `;
        }

        // Outdated data alert
        if (biases.outdatedData) {
            const od = biases.outdatedData;
            alertsHtml += `
                <div class="alert-card warning">
                    <div class="alert-header">
                        <span class="alert-icon">📅</span>
                        <span class="alert-title">Outdated Sources</span>
                        <span style="margin-left:auto;font-size:12px;color:var(--text-muted);">
                            ${od.count} found
                        </span>
                    </div>
                    <div class="alert-message">${od.message}</div>
                </div>
            `;
        }

        // No alerts found
        if (!alertsHtml) {
            alertsHtml = `
                <div class="alert-card success">
                    <div class="alert-header">
                        <span class="alert-icon">✅</span>
                        <span class="alert-title">Looking Good!</span>
                    </div>
                    <div class="alert-message">Your information diet appears balanced. You're exploring a good mix of content types.</div>
                </div>
            `;
        }

        // Build final HTML
        overviewContent.innerHTML = `
            <div class="overview-stats">
                <div class="stat-card">
                    <span class="stat-number">${total}</span>
                    <span class="stat-label">Pages Visited</span>
                </div>
                <div class="stat-card">
                    <span class="stat-number">${getCategoryEmoji(topCat)}</span>
                    <span class="stat-label">Top Category</span>
                </div>
                <div class="stat-card">
                    <span class="stat-number">${data.topDomain || '—'}</span>
                    <span class="stat-label">Top Domain</span>
                </div>
            </div>
            <div class="overview-alerts">
                ${alertsHtml}
            </div>
            <div style="margin-top:var(--space-sm);font-size:var(--font-size-xs);color:var(--text-muted);text-align:center;">
                Last updated: ${formatTime(data.timestamp)}
            </div>
        `;
    }

    // ------------------------------------------------------------------
    // RENDER: INSIGHTS TAB
    // ------------------------------------------------------------------
    function renderInsights(data) {
        const total = data.totalVisits || 0;

        if (total === 0) {
            showEmpty(insightsContent, 'No insights yet', 
                'Once you\'ve visited more pages, insights will appear here.');
            return;
        }

        const biases = data.biasIndicators || {};
        let html = '';

        // 1. Confirmation Bias Insight
        const cb = biases.confirmationBias;
        if (cb) {
            const badge = getAlertLevel(cb.level);
            const pct = cb.percentage || 0;
            const barColor = pct > 85 ? 'danger' : (pct > 70 ? 'warning' : 'info');
            html += `
                <div class="insight-item">
                    <div class="insight-label">🧠 Confirmation Bias</div>
                    <div class="insight-value">${pct}% of visits are on "${cb.category}" content</div>
                    <div class="insight-bar">
                        <div class="insight-bar-fill ${barColor}" style="width:${Math.min(pct, 100)}%;"></div>
                    </div>
                    <span class="insight-badge ${badge.class}">${badge.label}</span>
                    <div style="margin-top:var(--space-sm);font-size:var(--font-size-sm);color:var(--text-secondary);">
                        ${cb.message}
                    </div>
                </div>
            `;
        } else {
            html += `
                <div class="insight-item">
                    <div class="insight-label">🧠 Confirmation Bias</div>
                    <div class="insight-value" style="color:var(--success);">✅ No strong bias detected</div>
                    <div style="font-size:var(--font-size-sm);color:var(--text-secondary);margin-top:var(--space-xs);">
                        You're consuming a healthy mix of content types.
                    </div>
                </div>
            `;
        }

        // 2. Ostrich Effect Insight
        const oe = biases.ostrichEffect;
        if (oe) {
            const badge = getAlertLevel(oe.level);
            const avoided = oe.avoided ? oe.avoided.join(', ') : 'some topics';
            html += `
                <div class="insight-item">
                    <div class="insight-label">🦩 Ostrich Effect (Avoidance)</div>
                    <div class="insight-value">Avoiding: ${avoided}</div>
                    <span class="insight-badge ${badge.class}">${badge.label}</span>
                    <div style="margin-top:var(--space-sm);font-size:var(--font-size-sm);color:var(--text-secondary);">
                        ${oe.message}
                    </div>
                </div>
            `;
        } else {
            html += `
                <div class="insight-item">
                    <div class="insight-label">🦩 Ostrich Effect</div>
                    <div class="insight-value" style="color:var(--success);">✅ No avoidance patterns detected</div>
                    <div style="font-size:var(--font-size-sm);color:var(--text-secondary);margin-top:var(--space-xs);">
                        You're not avoiding any major content categories.
                    </div>
                </div>
            `;
        }

        // 3. Outdated Data Insight
        const od = biases.outdatedData;
        if (od) {
            const sourcesList = od.sources && od.sources.length > 0 
                ? od.sources.slice(0, 3).map(s => 
                    `<div style="font-size:var(--font-size-xs);color:var(--text-muted);padding:2px 0;">
                        • ${s.title ? s.title.substring(0, 60) : s.url}
                    </div>`
                  ).join('')
                : '';
            html += `
                <div class="insight-item">
                    <div class="insight-label">📅 Outdated Data Sources</div>
                    <div class="insight-value">${od.count} outdated source(s) found</div>
                    ${sourcesList}
                    <div style="margin-top:var(--space-sm);font-size:var(--font-size-sm);color:var(--text-secondary);">
                        ${od.message}
                    </div>
                </div>
            `;
        } else {
            html += `
                <div class="insight-item">
                    <div class="insight-label">📅 Outdated Data</div>
                    <div class="insight-value" style="color:var(--success);">✅ No outdated sources detected</div>
                    <div style="font-size:var(--font-size-sm);color:var(--text-secondary);margin-top:var(--space-xs);">
                        You're using current, up-to-date information sources.
                    </div>
                </div>
            `;
        }

        // 4. Total visit count
        html += `
            <div class="insight-item" style="border-left-color:var(--primary);">
                <div class="insight-label">📊 Total Browsing Activity</div>
                <div class="insight-value">${total} pages visited</div>
                <div style="font-size:var(--font-size-sm);color:var(--text-secondary);margin-top:var(--space-xs);">
                    ${data.categories ? Object.keys(data.categories).length : 0} unique content categories
                </div>
            </div>
        `;

        insightsContent.innerHTML = html;
    }

    // ------------------------------------------------------------------
    // RENDER: CATEGORIES TAB
    // ------------------------------------------------------------------
    function renderCategories(data) {
        const categories = data.categories || {};
        const total = data.totalVisits || 0;

        if (total === 0 || Object.keys(categories).length === 0) {
            showEmpty(categoriesContent, 'No categories yet', 
                'As you browse, content categories will appear here.');
            return;
        }

        // Sort categories by count descending
        const sorted = Object.entries(categories).sort((a, b) => b[1] - a[1]);
        const totalCount = sorted.reduce((sum, [_, count]) => sum + count, 0);

        let html = `
            <div style="margin-bottom:var(--space-sm);font-size:var(--font-size-sm);color:var(--text-secondary);">
                ${sorted.length} content categories · ${totalCount} total visits
            </div>
        `;

        sorted.forEach(([category, count]) => {
            const pct = totalCount > 0 ? Math.round((count / totalCount) * 100) : 0;
            const emoji = getCategoryEmoji(category);
            const displayName = category.charAt(0).toUpperCase() + category.slice(1);
            
            // Determine bar color based on percentage
            let barColor = 'var(--primary)';
            if (pct > 50) barColor = 'var(--danger)';
            else if (pct > 30) barColor = 'var(--warning)';
            else if (pct > 15) barColor = 'var(--success)';

            html += `
                <div class="category-item">
                    <span class="category-name">
                        ${emoji} ${displayName}
                    </span>
                    <div class="category-bar-wrap">
                        <div class="category-bar" style="width:${pct}%;background:${barColor};"></div>
                    </div>
                    <span class="category-count">${count}</span>
                    <span class="category-percent">${pct}%</span>
                </div>
            `;
        });

        // Add a note if there's a dominant category
        const topPct = sorted.length > 0 ? Math.round((sorted[0][1] / totalCount) * 100) : 0;
        if (topPct > 70) {
            html += `
                <div style="margin-top:var(--space-md);padding:var(--space-sm);background:var(--danger-light);border-radius:var(--radius-sm);font-size:var(--font-size-sm);color:var(--text-secondary);border-left:3px solid var(--danger);">
                    ⚠️ <strong>${sorted[0][0].charAt(0).toUpperCase() + sorted[0][0].slice(1)}</strong> dominates your browsing (${topPct}%). Consider exploring other categories.
                </div>
            `;
        } else if (topPct > 40) {
            html += `
                <div style="margin-top:var(--space-md);padding:var(--space-sm);background:var(--bg-hover);border-radius:var(--radius-sm);font-size:var(--font-size-sm);color:var(--text-secondary);">
                    💡 Your browsing is fairly diverse. Keep exploring different perspectives!
                </div>
            `;
        }

        categoriesContent.innerHTML = html;
    }

    // ------------------------------------------------------------------
    // DATA FETCHING
    // ------------------------------------------------------------------
    function fetchData() {
        // Show loading for current tab
        showLoading(currentTab);

        return new Promise((resolve, reject) => {
            chrome.runtime.sendMessage(
                { type: 'GET_ANALYSIS' },
                function(response) {
                    if (chrome.runtime.lastError) {
                        reject(new Error('Background service unavailable'));
                        return;
                    }

                    if (response && response.status === 'ok' && response.data) {
                        resolve(response.data);
                    } else if (response && response.status === 'error') {
                        reject(new Error(response.message || 'Unknown error'));
                    } else {
                        reject(new Error('No data available'));
                    }
                }
            );
        });
    }

    // ------------------------------------------------------------------
    // REFRESH / UPDATE
    // ------------------------------------------------------------------
    function updateAll() {
        fetchData()
            .then(data => {
                cachedData = data;
                renderTabContent(currentTab, data);
            })
            .catch(err => {
                console.error('Ostrich Mirror: Error fetching data:', err);
                // Show error in current tab
                const contentMap = {
                    overview: overviewContent,
                    insights: insightsContent,
                    categories: categoriesContent
                };
                const container = contentMap[currentTab];
                if (container) {
                    container.innerHTML = `
                        <div class="empty-state">
                            <div class="empty-icon">⚠️</div>
                            <div class="empty-title">Something went wrong</div>
                            <div class="empty-message">${err.message || 'Could not load data. Please try again.'}</div>
                        </div>
                    `;
                }
            });
    }

    function forceRefresh() {
        chrome.runtime.sendMessage(
            { type: 'FORCE_ANALYSIS' },
            function(response) {
                if (response && response.status === 'ok' && response.data) {
                    cachedData = response.data;
                    renderTabContent(currentTab, response.data);
                } else {
                    // Fallback to normal update
                    updateAll();
                }
            }
        );
    }

    // ------------------------------------------------------------------
    // SETTINGS
    // ------------------------------------------------------------------
    function openSettings() {
        // Check if settings page already exists
        chrome.tabs.query({ url: chrome.runtime.getURL('settings/settings.html') }, function(tabs) {
            if (tabs.length > 0) {
                // Focus existing tab
                chrome.tabs.update(tabs[0].id, { active: true });
            } else {
                // Create new tab
                chrome.tabs.create({ url: chrome.runtime.getURL('settings/settings.html') });
            }
        });
    }

    // ------------------------------------------------------------------
    // EVENT BINDING
    // ------------------------------------------------------------------
    refreshBtn.addEventListener('click', function() {
        // Show loading
        showLoading(currentTab);
        // Force fresh analysis
        forceRefresh();
    });

    settingsBtn.addEventListener('click', openSettings);

    // Keyboard shortcuts
    document.addEventListener('keydown', function(e) {
        // Ctrl/Cmd + R to refresh
        if ((e.ctrlKey || e.metaKey) && e.key === 'r') {
            e.preventDefault();
            refreshBtn.click();
        }
        // 's' key for settings
        if (e.key === 's' && !e.ctrlKey && !e.metaKey && !e.altKey) {
            if (!e.target.closest('input, textarea, button')) {
                e.preventDefault();
                settingsBtn.click();
            }
        }
    });

    // ------------------------------------------------------------------
    // INITIALIZATION
    // ------------------------------------------------------------------
    // Start with overview tab active
    switchTab('overview');
    // Load data
    updateAll();
});