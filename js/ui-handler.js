// UI Handler

// Check if firebaseService is available
console.log('ui-handler.js loaded - firebaseService available:', window.firebaseService ? '✅' : '❌');

class UIHandler {
    constructor() {
        this.currentUser = null;
        this.allIssues = [];
        this.notificationUnsubscribe = null;
        this.wardIssuesUnsubscribe = null;
        this.userDataUnsubscribe = null;
        this.setupEventListeners();
        this.setupAuthListeners();
        this.checkLoginState();
        this.setupWorkerListeners();
        this.setupUserDataListener();
    }

    // Safe getter for firebaseService
    getFirebaseService() {
        // First check if service is already available
        if (window.firebaseService && window.firebaseService.db) {
            return window.firebaseService;
        }
        
        // Try to create it if the factory function exists
        if (typeof window.createFirebaseService === 'function') {
            console.warn('⚠️ firebaseService not available, attempting to create it...');
            const created = window.createFirebaseService();
            if (created && window.firebaseService && window.firebaseService.db) {
                console.log('✅ Successfully created firebaseService on demand');
                return window.firebaseService;
            }
        }
        
        // If we still don't have it, provide diagnostic info
        if (!window.firebaseService) {
            console.error('❌ CRITICAL: firebaseService is completely unavailable!');
            console.error('Diagnostic Information:');
            console.error('  - window.firebaseServiceReady:', window.firebaseServiceReady);
            console.error('  - window.firebaseReady:', window.firebaseReady);
            console.error('  - window.db available:', typeof window.db !== 'undefined');
            console.error('  - window.storage available:', typeof window.storage !== 'undefined');
            console.error('  - window.auth available:', typeof window.auth !== 'undefined');
            console.error('Firebase SDK may have failed to load. Check network tab for CDN errors.');
            return null;
        }
        
        return window.firebaseService || null;
    }

    setupEventListeners() {
        // Navigation
        document.querySelectorAll('.nav-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const section = e.target.closest('.nav-btn').dataset.section;
                if (section === 'admin') {
                    // Special handling for admin button
                    const adminLoggedIn = localStorage.getItem('adminLoggedIn') === 'true';
                    if (!adminLoggedIn) {
                        this.openAdminLoginModal();
                    } else {
                        this.switchSection('admin');
                        this.loadAdminPanel();
                    }
                } else if (section) {
                    this.switchSection(section);
                }
            });
        });

        // Form submission
        const issueForm = document.getElementById('issueForm');
        if (issueForm) {
            issueForm.addEventListener('submit', (e) => this.handleIssueSubmit(e));
        }

        // Filters
        document.getElementById('categoryFilter')?.addEventListener('change', () => this.applyFilters());
        document.getElementById('statusFilter')?.addEventListener('change', () => this.applyFilters());

        // Impact Calculator - Update when category or urgency changes
        const issueCategory = document.getElementById('issueCategory');
        const issueUrgency = document.getElementById('issueUrgency');
        if (issueCategory) {
            issueCategory.addEventListener('change', () => this.updateImpactCalculator());
        }
        if (issueUrgency) {
            issueUrgency.addEventListener('change', () => this.updateImpactCalculator());
        }

        // Admin tabs
        document.querySelectorAll('.admin-tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.switchAdminTab(e.target.dataset.tab));
        });

        // Modal close
        document.querySelectorAll('.modal-close').forEach(btn => {
            btn.addEventListener('click', () => btn.closest('.modal').classList.remove('active'));
        });

        // Close modal on outside click
        document.querySelectorAll('.modal').forEach(modal => {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) modal.classList.remove('active');
            });
        });

        // User button
        const userBtn = document.getElementById('userBtn');
        if (userBtn) {
            userBtn.addEventListener('click', () => this.showUserProfile());
        }

        // Logout button
        const logoutBtn = document.getElementById('logoutBtn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', () => this.handleLogout());
        }

        // Admin logout button
        const adminLogoutBtn = document.getElementById('adminLogoutBtn');
        if (adminLogoutBtn) {
            adminLogoutBtn.addEventListener('click', () => this.handleLogout());
        }

        // Blood donation tabs
        const bloodRequestsTab = document.getElementById('bloodRequestsTab');
        const bloodCreateTab = document.getElementById('bloodCreateTab');
        if (bloodRequestsTab) {
            bloodRequestsTab.addEventListener('click', () => this.switchBloodTab('requests'));
        }
        if (bloodCreateTab) {
            bloodCreateTab.addEventListener('click', () => this.switchBloodTab('create'));
        }

        // Blood request form
        const bloodRequestForm = document.getElementById('bloodRequestForm');
        if (bloodRequestForm) {
            bloodRequestForm.addEventListener('submit', (e) => this.handleBloodRequestSubmit(e));
        }

        // Blood filters
        const bloodTypeFilter = document.getElementById('bloodTypeFilter');
        const wardFilter = document.getElementById('wardFilter');
        if (bloodTypeFilter) {
            bloodTypeFilter.addEventListener('change', () => this.applyBloodFilters());
        }
        if (wardFilter) {
            wardFilter.addEventListener('change', () => this.applyBloodFilters());
        }
    }

    setupAuthListeners() {
        // Login form submission
        const loginForm = document.getElementById('loginForm');
        if (loginForm) {
            loginForm.addEventListener('submit', (e) => {
                e.preventDefault();
                const email = document.getElementById('loginEmail').value;
                const password = document.getElementById('loginPassword').value;
                this.handleLogin(email, password);
            });
        }

        // Signup form submission
        const signupForm = document.getElementById('signupForm');
        if (signupForm) {
            signupForm.addEventListener('submit', (e) => {
                e.preventDefault();
                const name = document.getElementById('signupName').value;
                const email = document.getElementById('signupEmail').value;
                const password = document.getElementById('signupPassword').value;
                const userType = document.getElementById('signupUserType').value;
                const ward = document.getElementById('signupWard').value;
                const phone = document.getElementById('signupPhone').value;
                const workerType = document.getElementById('signupWorkerType').value || null;
                this.handleSignup(name, email, password, userType, ward, phone, workerType);
            });
        }

        // Admin Login Form
        const adminLoginForm = document.getElementById('adminLoginForm');
        if (adminLoginForm) {
            adminLoginForm.addEventListener('submit', (e) => {
                e.preventDefault();
                const username = document.getElementById('adminUsername').value;
                const password = document.getElementById('adminPassword').value;
                this.handleAdminLogin(username, password);
            });
        }

        // User type change listener
        const userTypeSelect = document.getElementById('signupUserType');
        if (userTypeSelect) {
            userTypeSelect.addEventListener('change', (e) => {
                const workerGroup = document.getElementById('workerSpecializationGroup');
                const workerSelect = document.getElementById('signupWorkerType');
                if (e.target.value === 'worker') {
                    workerGroup.style.display = 'flex';
                    if (workerSelect) workerSelect.required = true;
                } else {
                    workerGroup.style.display = 'none';
                    if (workerSelect) workerSelect.required = false;
                }
            });
        }

        // Modal close buttons
        const loginClose = document.getElementById('loginModalClose');
        const signupClose = document.getElementById('signupModalClose');
        const adminLoginClose = document.getElementById('adminLoginModalClose');
        
        if (loginClose) {
            loginClose.addEventListener('click', () => this.closeLoginModal());
        }
        if (signupClose) {
            signupClose.addEventListener('click', () => this.closeSignupModal());
        }
        if (adminLoginClose) {
            adminLoginClose.addEventListener('click', () => this.closeAdminLoginModal());
        }

        // Modal switching links
        const switchToSignup = document.getElementById('switchToSignup');
        const switchToLogin = document.getElementById('switchToLogin');
        
        if (switchToSignup) {
            switchToSignup.addEventListener('click', (e) => {
                e.preventDefault();
                this.closeLoginModal();
                this.openSignupModal();
            });
        }
        if (switchToLogin) {
            switchToLogin.addEventListener('click', (e) => {
                e.preventDefault();
                this.closeSignupModal();
                this.openLoginModal();
            });
        }

        // Profile image upload
        const profileImageInput = document.getElementById('profileImageInput');
        if (profileImageInput) {
            profileImageInput.addEventListener('change', (e) => this.handleProfileImageUpload(e));
        }
    }

    switchSection(sectionId) {
        // Hide all sections
        document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));

        // Show selected section
        const section = document.getElementById(sectionId);
        if (section) {
            section.classList.add('active');
        }

        // Update nav buttons
        document.querySelectorAll('.nav-btn').forEach(btn => {
            btn.classList.remove('active');
            if (btn.dataset.section === sectionId) {
                btn.classList.add('active');
            }
        });

        // Load section data
        if (sectionId === 'home') this.loadHome();
        else if (sectionId === 'heatmap') this.loadHeatmap();
        else if (sectionId === 'leaderboard') this.loadLeaderboard();
        else if (sectionId === 'admin') this.loadAdmin();
        else if (sectionId === 'profile') this.loadProfilePage();
        else if (sectionId === 'worker-dashboard') this.initializeWorkerDashboard();
    }

    async handleIssueSubmit(e) {
        e.preventDefault();

        const fs = this.getFirebaseService();
        
        if (!fs) {
            console.error('❌ CRITICAL: firebaseService is not available');
            console.error('window.firebaseService:', window.firebaseService);
            console.error('window.db:', window.db);
            console.error('window.storage:', window.storage);
            
            this.showNotification(
                'Firebase is not ready. Please check the browser console (F12) for error details, then refresh the page.',
                'error'
            );
            return;
        }

        const title = document.getElementById('issueTitle').value;
        const description = document.getElementById('issueDescription').value;
        const category = document.getElementById('issueCategory').value;
        const urgency = document.getElementById('issueUrgency').value;
        const ward = document.getElementById('issueWard').value;
        const photoFile = document.getElementById('issuePhoto').files[0];

        try {
            let photoURL = null;
            let photoUploadFailed = false;

            // Upload photo if provided
            if (photoFile) {
                try {
                    const fileName = `issues/${Date.now()}_${photoFile.name}`;
                    photoURL = await fs.uploadImage(photoFile, fileName);
                    console.log('✅ Photo uploaded successfully');
                } catch (photoError) {
                    console.warn('⚠️ Photo upload failed (continuing without photo):', photoError.message);
                    photoUploadFailed = true;
                    photoURL = null;
                    // Continue without photo - this is not a critical error
                }
            }

            // Generate unique user ID (simple implementation)
            const userId = localStorage.getItem('userId') || this.generateUserId();
            localStorage.setItem('userId', userId);

            // Save issue
            const issueId = await fs.saveIssue({
                title,
                description,
                category,
                urgency,
                ward,
                photoURL,
                status: 'reported',
                userId,
                upvotes: 0,
                downvotes: 0,
                reportCount: 1
            });

            // Update user contribution
            try {
                await fs.updateUserContribution(userId, 10);
            } catch (contributionError) {
                console.warn('Could not update contribution:', contributionError);
            }

            // Notify workers in the same ward
            try {
                this.notifyWorkersForIssue(ward, {
                    title,
                    category,
                    ward,
                    issueId
                });
            } catch (notificationError) {
                console.warn('Could not notify workers:', notificationError);
            }

            // Show success message
            if (photoUploadFailed) {
                this.showNotification('✅ Issue reported successfully! (Photo upload skipped - development mode)', 'success');
            } else {
                this.showNotification('✅ Issue reported successfully!', 'success');
            }

            // Reset form
            e.target.reset();

            // Go to home
            this.switchSection('home');
        } catch (error) {
            console.error('Error submitting issue:', error);
            this.showNotification('Error reporting issue: ' + error.message, 'error');
        }
    }

    async loadHome() {
        try {
            console.log('📱 Loading home page...');
            
            // Get firebaseService safely
            const fs = this.getFirebaseService();
            if (!fs) {
                console.error('❌ firebaseService not available');
                document.getElementById('priorityIssuesList').innerHTML = '<p>Error loading issues. Please refresh the page.</p>';
                return;
            }
            
            // Get all issues
            console.log('📥 Fetching issues from database...');
            const firestoreIssues = await fs.getIssues();
            console.log('✅ Loaded', firestoreIssues.length, 'issues from Firestore');

            // Also load cached issues from localStorage as fallback
            const cachedIssues = JSON.parse(localStorage.getItem('nammal_offline_issues') || '[]');
            
            // Check if we got data from Firestore or using cache
            let isOffline = false;
            
            // Combine and deduplicate if Firestore is offline
            if (firestoreIssues.length === 0 && cachedIssues.length > 0) {
                console.log('📦 Firestore offline, showing', cachedIssues.length, 'cached issues');
                this.allIssues = cachedIssues;
                isOffline = true;
            } else if (firestoreIssues.length > 0) {
                this.allIssues = firestoreIssues;
                isOffline = false;
                
                // ✅ UPDATE CACHE with latest Firestore data
                // This ensures the cache always has all issues for offline use
                localStorage.setItem('nammal_offline_issues', JSON.stringify(firestoreIssues));
                console.log('✅ Updated localStorage cache with', firestoreIssues.length, 'issues from Firestore');
            } else {
                this.allIssues = [];
            }

            if (!this.allIssues || this.allIssues.length === 0) {
                console.log('ℹ️ No issues found');
                document.getElementById('priorityIssuesList').innerHTML = '<div class="empty-state"><i class="fas fa-inbox"></i><p>No issues reported yet. Be the first to report!</p></div>';
                this.displayAllIssues([]);
                return;
            }

            // Sort by priority
            const prioritized = priorityEngine.sortByPriority(this.allIssues);

            // Filter out resolved issues (only show active issues)
            const activeIssues = prioritized.filter(issue => issue.status !== 'resolved');
            
            console.log('✅', activeIssues.length, 'active issues (', prioritized.length - activeIssues.length, 'resolved)');

            // For service workers, prioritize issues from their assigned ward
            const userType = localStorage.getItem('userType');
            const userWard = localStorage.getItem('userWard');
            let displayIssues = activeIssues;
            
            if (userType === 'worker' && userWard) {
                console.log('🔧 Service worker - prioritizing issues from ward:', userWard);
                // Separate ward issues and others
                const wardIssues = activeIssues.filter(issue => issue.ward === userWard);
                const otherIssues = activeIssues.filter(issue => issue.ward !== userWard);
                displayIssues = [...wardIssues, ...otherIssues];
                console.log(`📍 ${wardIssues.length} issues in your ward, ${otherIssues.length} issues in other wards`);
            }

            // Display high priority issues
            this.displayHighPriorityIssues(displayIssues);
            
            // Show offline alert ONLY if we're actually offline (using cache)
            if (isOffline) {
                const offlineAlert = document.createElement('div');
                offlineAlert.className = 'alert alert-warning';
                offlineAlert.style.marginTop = '20px';
                offlineAlert.innerHTML = `
                    <i class="fas fa-wifi-off"></i> 
                    <strong>⚠️ Firestore is offline</strong> 
                    Showing cached data. <button onclick="location.reload();" style="background: #3498db; color: white; border: none; padding: 6px 12px; border-radius: 4px; cursor: pointer; font-weight: bold;">🔄 Refresh Page</button> to sync when connected.
                `;
                document.getElementById('allIssuesList').parentElement.insertBefore(offlineAlert, document.getElementById('allIssuesList'));
            }

            // Generate predictions
            await this.displayPredictions();

            // Display all issues with filters (only active ones, prioritized for workers)
            this.displayAllIssues(displayIssues);
        } catch (error) {
            console.error('❌ Error loading home:', error);
            document.getElementById('priorityIssuesList').innerHTML = '<p>Error loading issues: ' + error.message + '</p>';
        }
    }

    displayHighPriorityIssues(issues) {
        // Show issues marked as HIGH urgency, regardless of score
        const highPriority = issues.filter(i => i.urgency === 'HIGH' || i.urgency === 'high').slice(0, 5);
        const container = document.getElementById('priorityIssuesList');

        if (!highPriority.length) {
            container.innerHTML = '<div class="empty-state"><i class="fas fa-check-circle"></i><p>No high priority issues</p></div>';
            return;
        }

        container.innerHTML = highPriority.map(issue => this.createIssueCard(issue)).join('');
        this.attachIssueCardListeners(container);
    }

    async displayPredictions() {
        try {
            const predictions = await predictionEngine.generatePredictions(this.allIssues);

            if (predictions.length === 0) {
                document.getElementById('predictedRisksSection').style.display = 'none';
                return;
            }

            document.getElementById('predictedRisksSection').style.display = 'block';
            const container = document.getElementById('predictedRisksList');

            container.innerHTML = predictions.map(pred => `
                <div class="risk-item">
                    <div class="risk-icon">⚠️</div>
                    <div class="risk-content">
                        <div class="risk-title">${predictionEngine.getRiskMessage(pred)}</div>
                        <div class="risk-message">Severity: <strong>${pred.severity}</strong> - ${pred.count || 'Multiple'} reports</div>
                    </div>
                </div>
            `).join('');
        } catch (error) {
            console.error('Error displaying predictions:', error);
        }
    }

    displayAllIssues(issues) {
        const container = document.getElementById('allIssuesList');

        console.log('📋 Displaying', issues.length, 'issues');
        
        if (!issues || issues.length === 0) {
            console.log('ℹ️ No issues to display');
            container.innerHTML = '<div class="empty-state"><i class="fas fa-inbox"></i><p>No issues reported yet</p></div>';
            return;
        }

        try {
            container.innerHTML = issues.map(issue => this.createIssueCard(issue)).join('');
            this.attachIssueCardListeners(container);
            console.log('✅ Issues displayed successfully');
        } catch (error) {
            console.error('❌ Error displaying issues:', error);
            container.innerHTML = '<p>Error displaying issues: ' + error.message + '</p>';
        }
    }

    createIssueCard(issue) {
        const daysAgo = priorityEngine.getDaysSinceCreated(issue.createdAt);
        const categoryIcon = this.getCategoryIcon(issue.category);
        const priorityEmoji = priorityEngine.getPriorityEmoji(issue.priorityLevel || 'medium');
        const priorityScore = issue.priorityScore || 50;
        const userType = localStorage.getItem('userType');
        const userWard = localStorage.getItem('userWard');
        const isWorker = userType === 'worker';
        const isWorkerWard = isWorker && issue.ward === userWard;

        // Show resolve button only for service workers
        const resolveButton = isWorker ? `
            <button class="btn btn-success btn-small" data-action="resolve" title="Mark this issue as resolved">
                <i class="fas fa-check-circle"></i> Resolved
            </button>
        ` : '';

        // Add visual indicator for issues in worker's ward
        const wardBadgeStyle = isWorkerWard ? 'style="border-left: 5px solid #f39c12; background: linear-gradient(to right, rgba(243, 156, 18, 0.05), transparent);"' : '';
        const wardBadge = isWorkerWard ? '<span style="display: inline-block; background: #f39c12; color: white; padding: 4px 10px; border-radius: 12px; font-size: 11px; font-weight: 700; margin-left: 10px;"><i class="fas fa-location-dot"></i> YOUR WARD</span>' : '';

        // Add emergency badge
        const isEmergency = issue.urgency === 'emergency' || issue.urgency === 'EMERGENCY';
        const emergencyBadge = isEmergency ? '<span style="display: inline-block; background: #e74c3c; color: white; padding: 4px 10px; border-radius: 12px; font-size: 11px; font-weight: 700; margin-left: 5px; animation: pulse 1.5s infinite;"><i class="fas fa-exclamation-circle"></i> 🚨 EMERGENCY</span>' : '';
        const emergencyCardStyle = isEmergency ? 'style="border-left: 5px solid #e74c3c; background: linear-gradient(to right, rgba(231, 76, 60, 0.05), transparent); box-shadow: 0 0 15px rgba(231, 76, 60, 0.3);"' : wardBadgeStyle;

        return `
            <div class="issue-card priority-${issue.priorityLevel || 'medium'}" data-issue-id="${issue.id}" ${emergencyCardStyle}>
                <div class="issue-header">
                    <div class="issue-title">${categoryIcon} ${issue.title || 'Untitled'} ${wardBadge}${emergencyBadge}</div>
                    <span class="score-badge">
                        <i class="fas fa-star"></i> ${Math.round(priorityScore)}
                    </span>
                </div>
                <div class="issue-description">${(issue.description || '').substring(0, 100)}...</div>
                <div class="issue-meta">
                    <span class="meta-item"><i class="fas fa-map-pin"></i> ${issue.ward || 'Unknown'}</span>
                    <span class="meta-item"><i class="fas fa-clock"></i> ${daysAgo} days ago</span>
                    <span class="meta-item"><i class="fas fa-users"></i> ${issue.reportCount || 1} reports</span>
                    <span class="meta-item"><i class="fas fa-thumbs-up"></i> ${issue.upvotes || 0}</span>
                </div>
                <div class="issue-actions">
                    <button class="btn btn-primary btn-small" data-action="view">
                        <i class="fas fa-eye"></i> View
                    </button>
                    <button class="btn btn-secondary btn-small" data-action="upvote">
                        <i class="fas fa-thumbs-up"></i> Upvote
                    </button>
                    <button class="btn btn-secondary btn-small" data-action="downvote">
                        <i class="fas fa-thumbs-down"></i>
                    </button>
                    ${resolveButton}
                </div>
            </div>
        `;
    }

    attachIssueCardListeners(container) {
        container.querySelectorAll('.issue-card').forEach(card => {
            const issueId = card.dataset.issueId;

            card.querySelectorAll('[data-action="view"]').forEach(btn => {
                btn.addEventListener('click', () => this.showIssueDetail(issueId));
            });

            card.querySelectorAll('[data-action="upvote"]').forEach(btn => {
                btn.addEventListener('click', async () => {
                    await firebaseService.upvoteIssue(issueId);
                    this.showNotification('Upvoted!', 'success');
                });
            });

            card.querySelectorAll('[data-action="downvote"]').forEach(btn => {
                btn.addEventListener('click', async () => {
                    await firebaseService.downvoteIssue(issueId);
                    this.showNotification('Downvoted', 'success');
                });
            });

            // Handle resolve button for service workers
            card.querySelectorAll('[data-action="resolve"]').forEach(btn => {
                btn.addEventListener('click', async () => {
                    await this.markIssueAsResolved(issueId);
                });
            });
        });
    }

    async showIssueDetail(issueId) {
        try {
            const issue = await firebaseService.getIssueById(issueId);
            if (!issue) return;

            const modal = document.getElementById('issueModal');
            const body = document.getElementById('modalBody');

            const categoryIcon = this.getCategoryIcon(issue.category);
            const statusBadges = {
                'reported': '<span style="background:#3498db; color:white; padding:4px 8px; border-radius:4px; font-size:12px;">Reported</span>',
                'in-progress': '<span style="background:#f39c12; color:white; padding:4px 8px; border-radius:4px; font-size:12px;">In Progress</span>',
                'resolved': '<span style="background:#2ecc71; color:white; padding:4px 8px; border-radius:4px; font-size:12px;">Resolved</span>'
            };

            body.innerHTML = `
                <h2>${categoryIcon} ${issue.title}</h2>
                <div style="margin: 15px 0;">
                    ${statusBadges[issue.status] || ''}
                </div>
                <div style="margin: 15px 0;">
                    <h4>Description</h4>
                    <p>${issue.description}</p>
                </div>
                ${issue.photoURL ? `
                    <div style="margin: 15px 0;">
                        <h4>Photo</h4>
                        <img src="${issue.photoURL}" style="max-width: 100%; border-radius: 8px;">
                    </div>
                ` : ''}
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin: 15px 0;">
                    <div><strong>Ward:</strong> ${issue.ward}</div>
                    <div><strong>Reports:</strong> ${issue.reportCount || 1}</div>
                    <div><strong>Upvotes:</strong> ${issue.upvotes || 0}</div>
                    <div><strong>Priority Score:</strong> ${priorityEngine.calculateScore(issue)}</div>
                </div>
            `;

            modal.classList.add('active');
        } catch (error) {
            console.error('Error showing issue detail:', error);
        }
    }

    async loadHeatmap() {
        try {
            // Initialize Leaflet map
            const mapContainer = document.getElementById('leafletMap');
            if (mapContainer) {
                // Clear existing map if any
                mapContainer.innerHTML = '';
                
                // Create map (centered on Kerala, India)
                const map = L.map('leafletMap').setView([10.8505, 76.2711], 8);

                // Add OpenStreetMap tiles
                L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                    attribution: '© OpenStreetMap contributors',
                    maxZoom: 19
                }).addTo(map);

                // Get all issues and add markers
                const issues = await firebaseService.getIssues();
                
                issues.forEach(issue => {
                    // Default coordinates (if ward doesn't have specific location, use Kerala center)
                    let lat = 10.8505;
                    let lng = 76.2711;
                    
                    // Simulate different locations based on ward (in real app, you'd have ward coordinates)
                    const wardCode = issue.ward ? issue.ward.charCodeAt(0) : 0;
                    lat += (wardCode % 10) * 0.3;
                    lng += (wardCode % 15) * 0.2;

                    // Determine marker color based on priority score
                    let markerColor = '#2ecc71'; // green - low priority
                    let iconChar = '📍';
                    
                    if (issue.priorityScore >= 70) {
                        markerColor = '#e74c3c'; // red - high priority
                        iconChar = '🔴';
                    } else if (issue.priorityScore >= 40) {
                        markerColor = '#f39c12'; // orange - medium priority
                        iconChar = '🟡';
                    }

                    // Create custom icon with emoji
                    const customIcon = L.divIcon({
                        html: `<div style="font-size: 24px; cursor: pointer;">${iconChar}</div>`,
                        className: 'custom-marker',
                        iconSize: [30, 30]
                    });

                    // Add marker to map
                    const marker = L.marker([lat, lng], { icon: customIcon }).addTo(map);
                    
                    // Add popup with issue details
                    marker.bindPopup(`
                        <div style="font-size: 12px;">
                            <strong>${issue.title}</strong><br/>
                            Category: ${issue.category}<br/>
                            Ward: ${issue.ward}<br/>
                            Priority Score: ${issue.priorityScore}/100<br/>
                            Status: ${issue.status}<br/>
                            <em>${issue.description.substring(0, 50)}...</em>
                        </div>
                    `);
                });

                // Ensure map resizes properly
                setTimeout(() => map.invalidateSize(), 100);
            }

            // Load ward statistics list
            const wardStats = await firebaseService.getWardStats();
            const container = document.getElementById('heatmapList');

            if (!Object.keys(wardStats).length) {
                container.innerHTML = '<div class="empty-state"><p>No data available</p></div>';
                return;
            }

            const items = Object.entries(wardStats)
                .sort((a, b) => b[1] - a[1])
                .map(([ward, count]) => {
                    let severity, indicator;
                    if (count >= 10) {
                        severity = 'high';
                        indicator = '🔴';
                    } else if (count >= 5) {
                        severity = 'medium';
                        indicator = '🟡';
                    } else {
                        severity = 'low';
                        indicator = '🟢';
                    }

                    return `
                        <div class="heatmap-item ${severity}">
                            <div style="flex: 1;">
                                <div class="heatmap-ward">${ward}</div>
                                <div class="heatmap-count">${count} issues reported</div>
                            </div>
                            <span class="heatmap-indicator">${indicator}</span>
                        </div>
                    `;
                });

            container.innerHTML = items.join('');
        } catch (error) {
            console.error('Error loading heatmap:', error);
            const container = document.getElementById('heatmapList');
            if (container) {
                container.innerHTML = '<div class="empty-state"><p>Error loading heatmap data</p></div>';
            }
        }
    }

    async loadLeaderboard() {
        try {
            const users = await firebaseService.getAllUsers();
            const container = document.getElementById('leaderboardList');

            if (!users.length) {
                container.innerHTML = '<div class="empty-state"><p>No contributors yet</p></div>';
                return;
            }

            const items = users.slice(0, 20).map((user, index) => {
                let rankClass = '';
                let medal = '🏆';

                if (index === 0) {
                    rankClass = 'first';
                    medal = '🥇';
                } else if (index === 1) {
                    rankClass = 'second';
                    medal = '🥈';
                } else if (index === 2) {
                    rankClass = 'third';
                    medal = '🥉';
                }

                return `
                    <div class="leaderboard-item">
                        <span class="leaderboard-rank ${rankClass}">${medal} ${index + 1}</span>
                        <div class="leaderboard-info">
                            <div class="leaderboard-name">${user.name || 'Anonymous'}</div>
                            <div class="leaderboard-stats">
                                <span><i class="fas fa-exclamation-circle"></i> ${user.issuesReported || 0} reports</span>
                                <span><i class="fas fa-thumbs-up"></i> ${user.issuesVoted || 0} votes</span>
                            </div>
                        </div>
                        <span class="leaderboard-badge">Score: ${user.contributionScore || 0}</span>
                    </div>
                `;
            });

            container.innerHTML = items.join('');
        } catch (error) {
            console.error('Error loading leaderboard:', error);
        }
    }

    async loadAdmin() {
        try {
            const analytics = await firebaseService.getAnalytics();

            document.getElementById('statTotalIssues').textContent = analytics.totalIssues;
            document.getElementById('statResolved').textContent = analytics.resolved;
            document.getElementById('statInProgress').textContent = analytics.inProgress;
            document.getElementById('statActiveUsers').textContent = analytics.activeUsers;

            await this.loadAdminIssues();
            await this.loadAdminUsers();
        } catch (error) {
            console.error('Error loading admin:', error);
        }
    }

    async loadAdminIssues() {
        try {
            const issues = await firebaseService.getIssues();
            const container = document.getElementById('adminIssuesList');

            const items = issues.slice(0, 10).map(issue => `
                <div class="admin-issue-item">
                    <div class="admin-issue-info">
                        <div class="admin-issue-title">${issue.title}</div>
                        <div class="admin-issue-category">${issue.category} • ${issue.ward}</div>
                    </div>
                    <div class="admin-controls">
                        <select data-issue-id="${issue.id}" class="status-select">
                            <option value="reported" ${issue.status === 'reported' ? 'selected' : ''}>Reported</option>
                            <option value="in-progress" ${issue.status === 'in-progress' ? 'selected' : ''}>In Progress</option>
                            <option value="resolved" ${issue.status === 'resolved' ? 'selected' : ''}>Resolved</option>
                        </select>
                    </div>
                </div>
            `);

            container.innerHTML = items.join('');

            // Add event listeners for status updates
            container.querySelectorAll('.status-select').forEach(select => {
                select.addEventListener('change', async (e) => {
                    const issueId = e.target.dataset.issueId;
                    const newStatus = e.target.value;
                    await firebaseService.updateIssue(issueId, { status: newStatus });
                    this.showNotification('Status updated!', 'success');
                });
            });
        } catch (error) {
            console.error('Error loading admin issues:', error);
        }
    }

    async loadAdminUsers() {
        try {
            const users = await firebaseService.getAllUsers();
            const container = document.getElementById('adminUsersList');

            const items = users.slice(0, 10).map(user => `
                <div class="admin-user-item">
                    <div class="admin-user-info">
                        <div class="admin-user-name">${user.name || 'Anonymous'}</div>
                        <div class="admin-user-email">${user.email || 'N/A'}</div>
                    </div>
                    <div style="text-align: right;">
                        <div><strong>${user.contributionScore || 0}</strong> points</div>
                        <div style="font-size: 12px; color: #999;">${user.issuesReported || 0} reports</div>
                    </div>
                </div>
            `);

            container.innerHTML = items.join('');
        } catch (error) {
            console.error('Error loading admin users:', error);
        }
    }

    async showUserProfile() {
        const userId = localStorage.getItem('userId') || 'guest';
        const user = await firebaseService.getUser(userId);

        const modal = document.getElementById('userModal');
        const content = document.getElementById('userProfileContent');

        content.innerHTML = `
            <h2><i class="fas fa-user-circle"></i> Your Profile</h2>
            <div style="margin-top: 20px;">
                <p><strong>User ID:</strong> ${userId}</p>
                <p><strong>Name:</strong> ${user?.name || 'Not set'}</p>
                <p><strong>Email:</strong> ${user?.email || 'Not set'}</p>
                <p><strong>Issues Reported:</strong> ${user?.issuesReported || 0}</p>
                <p><strong>Contribution Score:</strong> ${user?.contributionScore || 0}</p>
                <hr>
                <button class="btn btn-primary" id="editProfileBtn">Edit Profile</button>
            </div>
        `;

        document.getElementById('editProfileBtn')?.addEventListener('click', () => {
            const name = prompt('Enter your name:', user?.name || '');
            const email = prompt('Enter your email:', user?.email || '');
            if (name || email) {
                firebaseService.saveUser(userId, { name: name || user?.name, email: email || user?.email });
                this.showNotification('Profile updated!', 'success');
            }
        });

        modal.classList.add('active');
    }

    switchAdminTab(tabId) {
        console.log('🔄 Switching to tab:', tabId);
        document.querySelectorAll('.admin-tab-content').forEach(t => t.classList.remove('active'));
        document.querySelectorAll('.admin-tab-btn').forEach(b => b.classList.remove('active'));

        const tabElement = document.getElementById(tabId);
        if (tabElement) {
            tabElement.classList.add('active');
            console.log('✅ Tab activated:', tabId);
        } else {
            console.error('❌ Tab element not found:', tabId);
        }

        // Try to find and activate the button
        const button = document.querySelector(`[data-tab="${tabId}"]`);
        if (button) {
            button.classList.add('active');
        }
    }

    async loadAdminPanel() {
        console.log('📋 Loading Admin Panel');
        const adminUsername = localStorage.getItem('adminUsername');
        const profileInfo = document.getElementById('adminProfileInfo');
        if (profileInfo) {
            profileInfo.innerHTML = `Logged in as: <strong>${adminUsername}</strong>`;
        }

        // Load pending workers
        console.log('🔄 Switching to worker approvals tab');
        this.switchAdminTab('admin-worker-approvals');
        
        // Add a small delay then load workers
        setTimeout(async () => {
            await this.loadPendingWorkers();
        }, 100);
    }

    async loadPendingWorkers() {
        try {
            console.log('📥 Loading pending workers...');
            const firebaseService = this.getFirebaseService();
            if (!firebaseService) {
                console.warn('⚠️ Firebase service not available');
                document.getElementById('pendingWorkersList').innerHTML = '<p style="color: #e74c3c; padding: 20px; text-align: center;">⚠️ Firebase service not available. Please refresh the page.</p>';
                return;
            }

            const pendingWorkers = await firebaseService.getPendingWorkers();
            console.log('✅ Loaded', pendingWorkers.length, 'pending workers');
            const listDiv = document.getElementById('pendingWorkersList');
            
            if (!listDiv) {
                console.error('❌ pendingWorkersList element not found in DOM');
                return;
            }
            
            if (!pendingWorkers || pendingWorkers.length === 0) {
                console.log('ℹ️ No pending workers found');
                listDiv.innerHTML = `
                    <div style="text-align: center; color: #999; padding: 40px; background: #f9f9f9; border-radius: 8px; border: 1px dashed #ddd;">
                        <p style="font-size: 18px; margin: 0;">🎉 No pending approvals</p>
                        <p style="font-size: 14px; margin: 5px 0 0 0;">All workers have been approved or there are no pending requests.</p>
                    </div>
                `;
                return;
            }

            console.log('📋 Rendering', pendingWorkers.length, 'worker cards');
            listDiv.innerHTML = pendingWorkers.map(worker => `
                <div class="admin-card worker-approval-card" style="background: #fff; border: 1px solid #e0e0e0; border-radius: 8px; padding: 20px; margin-bottom: 15px; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">
                    <div style="display: flex; justify-content: space-between; align-items: start; gap: 20px;">
                        <div style="flex: 1;">
                            <h4 style="margin: 0 0 12px 0; font-size: 16px; color: #333;">👤 ${worker.name || 'Unknown'}</h4>
                            <div style="display: grid; gap: 6px; font-size: 13px; color: #666;">
                                <p style="margin: 0;"><strong>📧 Email:</strong> ${worker.email || 'N/A'}</p>
                                <p style="margin: 0;"><strong>🏗️ Specialization:</strong> ${worker.workerType || 'Not specified'}</p>
                                <p style="margin: 0;"><strong>📍 Ward:</strong> ${worker.userWard || 'Not specified'}</p>
                                <p style="margin: 0;"><strong>📱 Phone:</strong> ${worker.userPhone || 'Not provided'}</p>
                                <p style="margin: 0;"><strong>📅 Applied:</strong> ${worker.createdAt ? new Date(worker.createdAt).toLocaleDateString() : 'Unknown'}</p>
                            </div>
                        </div>
                        <div style="display: flex; gap: 10px; flex-direction: column; min-width: 140px;">
                            <button onclick="uiHandler.approveWorker('${worker.id}')" class="btn btn-success" style="padding: 10px 16px; font-size: 13px; background: #27ae60; color: white; border: none; border-radius: 6px; cursor: pointer; font-weight: 500; transition: background 0.2s;">✅ Approve</button>
                            <button onclick="uiHandler.rejectWorker('${worker.id}')" class="btn btn-danger" style="padding: 10px 16px; font-size: 13px; background: #e74c3c; color: white; border: none; border-radius: 6px; cursor: pointer; font-weight: 500; transition: background 0.2s;">❌ Reject</button>
                        </div>
                    </div>
                </div>
            `).join('');
            console.log('✅ Pending workers rendered successfully');
        } catch (error) {
            console.error('❌ Error loading pending workers:', error);
            const listDiv = document.getElementById('pendingWorkersList');
            if (listDiv) {
                listDiv.innerHTML = `<p style="color: #e74c3c; padding: 20px; text-align: center;">
                    ⚠️ Error loading pending workers: ${error.message || error}
                    <br><small>Check browser console for details</small>
                </p>`;
            }
        }
    }

    async approveWorker(workerId) {
        const firebaseService = this.getFirebaseService();
        if (!firebaseService) return;

        try {
            const success = await firebaseService.approveWorker(workerId);
            if (success) {
                this.showNotification('✅ Worker approved!', 'success');
                await this.loadPendingWorkers();
            } else {
                this.showNotification('❌ Failed to approve worker', 'error');
            }
        } catch (error) {
            console.error('Error approving worker:', error);
            this.showNotification('❌ Error approving worker', 'error');
        }
    }

    async rejectWorker(workerId) {
        if (!confirm('Are you sure you want to reject this worker?')) return;

        const firebaseService = this.getFirebaseService();
        if (!firebaseService) return;

        try {
            const success = await firebaseService.rejectWorker(workerId);
            if (success) {
                this.showNotification('✅ Worker rejected', 'success');
                await this.loadPendingWorkers();
            } else {
                this.showNotification('❌ Failed to reject worker', 'error');
            }
        } catch (error) {
            console.error('Error rejecting worker:', error);
            this.showNotification('❌ Error rejecting worker', 'error');
        }
    }

    applyFilters() {
        const category = document.getElementById('categoryFilter').value;
        const status = document.getElementById('statusFilter').value;

        const filtered = this.allIssues.filter(issue => {
            return (!category || issue.category === category) &&
                   (!status || issue.status === status);
        });

        const prioritized = priorityEngine.sortByPriority(filtered);
        this.displayAllIssues(prioritized);
    }

    async markIssueAsResolved(issueId) {
        try {
            console.log('🔄 Marking issue as resolved:', issueId);
            
            const fs = this.getFirebaseService();
            if (!fs) {
                this.showNotification('Firebase service not available', 'error');
                return;
            }

            const userName = localStorage.getItem('userName') || 'Anonymous';
            const workerType = localStorage.getItem('workerType') || 'Service Worker';

            // Call Firebase to mark as resolved
            const result = await fs.markIssueAsResolved(issueId, userName, workerType);
            
            if (result) {
                this.showNotification('✅ Issue marked as resolved! Thank you for your work.', 'success');
                
                // Reload the home page to refresh the issues list
                setTimeout(() => {
                    this.loadHome();
                }, 1500);
            } else {
                this.showNotification('❌ Failed to mark issue as resolved', 'error');
            }
        } catch (error) {
            console.error('❌ Error marking issue as resolved:', error);
            this.showNotification('❌ Error: ' + error.message, 'error');
        }
    }

    // ===== HACKATHON FEATURES: IMPACT CALCULATOR & STATS =====

    updateImpactCalculator() {
        const category = document.getElementById('issueCategory')?.value || '';
        const urgency = document.getElementById('issueUrgency')?.value || 'low';
        const calculator = document.getElementById('impactCalculator');
        
        if (!category || category === '') {
            calculator.style.display = 'none';
            return;
        }

        calculator.style.display = 'block';

        // Calculate impact based on category and urgency
        const impactData = this.calculateImpactStats(category, urgency);
        
        document.getElementById('estimatedResidents').textContent = impactData.residents;
        document.getElementById('estimatedTime').textContent = impactData.time;
        document.getElementById('estimatedCost').textContent = impactData.cost;
        document.getElementById('estimatedRisk').textContent = impactData.risk;
    }

    calculateImpactStats(category, urgency) {
        const baseStats = {
            water: { residents: '~200', time: '3-4 hours', cost: '₹5,000', risk: 'High' },
            waste: { residents: '~100', time: '2-3 hours', cost: '₹2,000', risk: 'Medium' },
            road: { residents: '~300', time: '4-6 hours', cost: '₹8,000', risk: 'High' },
            electricity: { residents: '~150', time: '2 hours', cost: '₹3,000', risk: 'Severe' },
            health: { residents: '~500', time: '1 hour', cost: '₹1,000', risk: 'Severe' },
            other: { residents: '~50', time: '1-2 hours', cost: '₹1,000', risk: 'Low' }
        };

        let stats = baseStats[category] || baseStats.other;

        // Adjust for emergency urgency
        if (urgency === 'emergency') {
            stats = {
                residents: '~' + (parseInt(stats.residents.replace(/[~,]/g, '')) * 1.5).toFixed(0),
                time: '30 min - 1 hour',
                cost: '₹' + (parseInt(stats.cost.replace(/[₹,]/g, '')) * 1.3).toFixed(0),
                risk: 'CRITICAL'
            };
        } else if (urgency === 'high') {
            stats.risk = 'High';
        }

        return stats;
    }

    async updateStatsDisplay() {
        try {
            const fs = this.getFirebaseService();
            if (!fs) return;

            const allIssues = await fs.getIssues();
            const resolved = allIssues.filter(i => i.status === 'resolved').length;
            const emergency = allIssues.filter(i => i.urgency === 'emergency' || i.urgency === 'EMERGENCY').length;
            
            // Calculate total savings (assuming ₹5000 per resolved issue on average)
            const savings = resolved * 5000;

            document.getElementById('statReported').textContent = allIssues.length;
            document.getElementById('statResolved').textContent = resolved;
            document.getElementById('statEmergency').textContent = emergency;
            document.getElementById('statSavings').textContent = '₹' + savings.toLocaleString();

            console.log('📊 Stats Updated: ' + allIssues.length + ' reported, ' + resolved + ' resolved, ' + emergency + ' emergency');
        } catch (error) {
            console.error('Error updating stats:', error);
        }
    }

    // ===== AUTHENTICATION & PROFILE METHODS =====

    checkLoginState() {
        // Check Firebase auth state
        firebase.auth().onAuthStateChanged(async (user) => {
            if (user) {
                // User is logged in
                const userData = await this.getFirebaseService()?.getUserData(user.uid);
                
                this.currentUser = {
                    id: user.uid,
                    email: user.email,
                    name: userData?.name || user.email.split('@')[0],
                    userType: userData?.userType || 'user',
                    workerType: userData?.workerType
                };

                // Update localStorage
                localStorage.setItem('userId', user.uid);
                localStorage.setItem('userEmail', user.email);
                localStorage.setItem('userName', userData?.name || user.email.split('@')[0]);
                localStorage.setItem('userType', userData?.userType || 'user');
                localStorage.setItem('userWard', userData?.userWard || '');
                localStorage.setItem('userPhone', userData?.userPhone || '');
                if (userData?.workerType) {
                    localStorage.setItem('workerType', userData.workerType);
                }
            } else {
                // User is not logged in
                this.currentUser = null;
                localStorage.removeItem('userId');
                localStorage.removeItem('userEmail');
                localStorage.removeItem('userName');
                localStorage.removeItem('userType');
                localStorage.removeItem('workerType');
            }
            this.updateAuthUI();
        });
    }

    openLoginModal() {
        document.getElementById('loginModal').classList.add('active');
        document.getElementById('loginForm').reset();
    }

    closeLoginModal() {
        document.getElementById('loginModal').classList.remove('active');
    }

    openSignupModal() {
        document.getElementById('signupModal').classList.add('active');
        document.getElementById('signupForm').reset();
    }

    closeSignupModal() {
        document.getElementById('signupModal').classList.remove('active');
    }

    openAdminLoginModal() {
        document.getElementById('adminLoginModal').classList.add('active');
        document.getElementById('adminLoginForm').reset();
    }

    closeAdminLoginModal() {
        document.getElementById('adminLoginModal').classList.remove('active');
    }

    async handleAdminLogin(username, password) {
        console.log('🔐 Admin login attempt:', username);
        // Hardcoded admin credentials
        const ADMIN_USERNAME = 'Admin';
        const ADMIN_PASSWORD = 'admin123';

        if (username === ADMIN_USERNAME && password === ADMIN_PASSWORD) {
            console.log('✅ Admin credentials verified');
            localStorage.setItem('adminLoggedIn', 'true');
            localStorage.setItem('adminUsername', username);
            this.currentUser = { isAdmin: true, username };
            this.closeAdminLoginModal();
            this.showNotification('✅ Admin login successful!', 'success');
            console.log('📍 Switching to admin section...');
            setTimeout(() => {
                console.log('📍 Now loading admin panel...');
                // Skip the regular loadAdmin() and go straight to loadAdminPanel()
                document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
                const adminSection = document.getElementById('admin');
                if (adminSection) {
                    adminSection.classList.add('active');
                }
                document.querySelectorAll('.nav-btn').forEach(btn => {
                    btn.classList.remove('active');
                    if (btn.dataset.section === 'admin') {
                        btn.classList.add('active');
                    }
                });
                this.loadAdminPanel().catch(err => console.error('Error in loadAdminPanel:', err));
            }, 300);
        } else {
            console.log('❌ Admin credentials invalid');
            this.showNotification('❌ Invalid admin credentials', 'error');
        }
    }

    async handleLogin(email, password) {
        if (!email || !password) {
            this.showNotification('Please enter email and password', 'error');
            return;
        }

        try {
            // Check if Firebase is available
            if (typeof firebase === 'undefined' || !firebase.auth) {
                console.error('❌ Firebase Authentication not available');
                this.showNotification('❌ Firebase service not available. Please refresh the page.', 'error');
                return;
            }
            
            // Check if firebaseService is available
            const fs = this.getFirebaseService();
            if (!fs) {
                console.error('❌ FirebaseService not available - Firebase SDK may not have loaded');
                this.showNotification('❌ Firebase service not available. Check your internet connection and try refreshing the page.', 'error');
                return;
            }

            // Use Firebase Authentication
            const userCredential = await firebase.auth().signInWithEmailAndPassword(email, password);
            const user = userCredential.user;

            // Fetch user profile data from Firestore (with small delay for propagation)
            await new Promise(resolve => setTimeout(resolve, 500));
            const userDoc = await fs.getUserData(user.uid);
            
            // Check if worker is approved
            if (userDoc && userDoc.userType === 'worker' && userDoc.approvalStatus !== 'approved') {
                await firebase.auth().signOut();
                const status = userDoc.approvalStatus === 'pending' 
                    ? 'Your account is pending admin approval. Check back soon!' 
                    : 'Your account has been rejected. Please contact admin.';
                this.showNotification(`❌ Cannot Login: ${status}`, 'error');
                return;
            }
            
            localStorage.setItem('userId', user.uid);
            localStorage.setItem('userEmail', email);
            localStorage.setItem('userName', (userDoc && userDoc.name) ? userDoc.name : email.split('@')[0]);
            localStorage.setItem('userType', (userDoc && userDoc.userType) ? userDoc.userType : 'user');
            localStorage.setItem('userWard', (userDoc && userDoc.userWard) ? userDoc.userWard : '');
            localStorage.setItem('userPhone', (userDoc && userDoc.userPhone) ? userDoc.userPhone : '');
            if (userDoc && userDoc.workerType) {
                localStorage.setItem('workerType', userDoc.workerType);
            }

            this.currentUser = {
                id: user.uid,
                email,
                name: (userDoc && userDoc.name) ? userDoc.name : email.split('@')[0],
                userType: (userDoc && userDoc.userType) ? userDoc.userType : 'user',
                workerType: userDoc && userDoc.workerType
            };

            this.updateAuthUI();
            this.closeLoginModal();
            this.showNotification('✅ Login successful!', 'success');

            setTimeout(() => {
                this.switchSection('profile');
                this.loadProfilePage();
            }, 300);
        } catch (error) {
            console.error('Login error:', error);
            let errorMessage = 'Login failed. Please try again.';
            
            if (error.code === 'auth/user-not-found') {
                errorMessage = 'Email not found. Please sign up first.';
            } else if (error.code === 'auth/wrong-password') {
                errorMessage = 'Incorrect password.';
            } else if (error.code === 'auth/invalid-email') {
                errorMessage = 'Invalid email address.';
            } else if (error.code === 'auth/too-many-requests') {
                errorMessage = 'Too many failed attempts. Please try later.';
            }
            
            this.showNotification(errorMessage, 'error');
        }
    }

    async handleSignup(name, email, password, userType, ward, phone, workerType) {
        if (!name || !email || !password || !userType || !ward) {
            this.showNotification('Please fill in all required fields', 'error');
            return;
        }

        // Validate password strength
        if (password.length < 6) {
            this.showNotification('Password must be at least 6 characters', 'error');
            return;
        }

        try {
            // Check if Firebase is available
            if (typeof firebase === 'undefined' || !firebase.auth) {
                console.error('❌ Firebase Authentication not available');
                this.showNotification('❌ Firebase service not available. Please refresh the page.', 'error');
                return;
            }
            
            // Check if firebaseService is available
            const fs = this.getFirebaseService();
            if (!fs) {
                console.error('❌ FirebaseService not available');
                this.showNotification('❌ Firebase service not available. Check your internet connection and try refreshing the page.', 'error');
                return;
            }

            // Create user with Firebase Authentication
            const userCredential = await firebase.auth().createUserWithEmailAndPassword(email, password);
            const user = userCredential.user;
            
            // Save user profile to Firestore
            const userData = {
                name,
                email,
                userType,
                userWard: ward,
                userPhone: phone,
                issuesReported: 0,
                issuesResolved: 0,
                contributionScore: 0,
                createdAt: new Date()
            };
            
            if (userType === 'worker' && workerType) {
                userData.workerType = workerType;
                // Workers need admin approval
                userData.approvalStatus = 'pending';
            } else {
                // Regular users are automatically approved
                userData.approvalStatus = 'approved';
            }

            await fs.saveUser(user.uid, userData);

            // Store in localStorage
            localStorage.setItem('userId', user.uid);
            localStorage.setItem('userEmail', email);
            localStorage.setItem('userName', name);
            localStorage.setItem('userType', userType);
            localStorage.setItem('userWard', ward);
            localStorage.setItem('userPhone', phone);
            if (workerType) {
                localStorage.setItem('workerType', workerType);
            }

            this.currentUser = { id: user.uid, email, name, userType, ward, phone, workerType };
            this.updateAuthUI();
            this.closeSignupModal();
            
            if (userType === 'worker') {
                // Log out the worker immediately - they need admin approval before accessing the app
                await firebase.auth().signOut();
                localStorage.clear();
                this.currentUser = null;
                this.updateAuthUI();
                
                this.showNotification('✅ Account created! Waiting for admin approval. You will receive an email once approved.', 'success');
                setTimeout(() => {
                    this.switchSection('home');
                    // Open login modal so they know they need to try logging in later
                    this.showLoginModal();
                }, 1500);
            } else {
                // Regular users are automatically logged in
                this.showNotification('✅ Account created successfully!', 'success');
                setTimeout(() => {
                    this.switchSection('profile');
                    this.loadProfilePage();
                }, 300);
            }
        } catch (error) {
            console.error('Signup error:', error);
            let errorMessage = 'Sign up failed. Please try again.';
            
            if (error.code === 'auth/email-already-in-use') {
                errorMessage = 'Email already registered. Please login instead.';
            } else if (error.code === 'auth/invalid-email') {
                errorMessage = 'Invalid email address.';
            } else if (error.code === 'auth/weak-password') {
                errorMessage = 'Password is too weak. Use at least 6 characters.';
            }
            
            this.showNotification(errorMessage, 'error');
        }
    }

    async handleLogout() {
        try {
            // Sign out from Firebase (if available)
            if (typeof firebase !== 'undefined' && firebase.auth) {
                await firebase.auth().signOut();
            }
            
            // Clear localStorage
            localStorage.removeItem('userId');
            localStorage.removeItem('userEmail');
            localStorage.removeItem('userName');
            localStorage.removeItem('userType');
            localStorage.removeItem('workerType');
            localStorage.removeItem('userWard');
            localStorage.removeItem('userPhone');
            localStorage.removeItem('profileImage');
            localStorage.removeItem('adminLoggedIn');
            localStorage.removeItem('adminUsername');

            this.cleanupListeners();
            this.currentUser = null;
            this.updateAuthUI();
            this.showNotification('✅ Logged out successfully!', 'success');
            this.switchSection('home');
        } catch (error) {
            console.error('Logout error:', error);
            this.showNotification('❌ Error logging out. Please try again.', 'error');
        }
    }

    updateAuthUI() {
        const logoutBtn = document.getElementById('logoutBtn');
        if (this.currentUser) {
            if (logoutBtn) logoutBtn.style.display = 'flex';
        } else {
            if (logoutBtn) logoutBtn.style.display = 'none';
        }
    }

    showUserProfile() {
        if (this.currentUser) {
            const userType = localStorage.getItem('userType');
            if (userType === 'worker') {
                this.switchSection('worker-dashboard');
            } else if (userType === 'admin') {
                this.switchSection('admin');
            } else {
                this.switchSection('profile');
                this.loadProfilePage();
            }
        } else {
            this.openLoginModal();
        }
    }

    loadProfilePage() {
        const userId = localStorage.getItem('userId');
        const userName = localStorage.getItem('userName');
        const userType = localStorage.getItem('userType');
        const workerType = localStorage.getItem('workerType');
        const userWard = localStorage.getItem('userWard');
        const profileImage = localStorage.getItem('profileImage') || 'https://via.placeholder.com/150?text=Profile';

        // Update profile card
        document.getElementById('profileName').textContent = userName;
        document.getElementById('profileImage').src = profileImage;
        document.getElementById('profileBadge').textContent = '🏆 Community Member';
        document.getElementById('reportsFiled').textContent = '0';
        document.getElementById('issuesResolved').textContent = '0';
        document.getElementById('contributionScore').textContent = '0';

        // Display user type information
        this.displayUserTypeInfo(userType, workerType);

        // Show ward info and notifications for service workers
        if (userType === 'worker' && userWard) {
            document.getElementById('wardInfo').style.display = 'block';
            document.getElementById('wardDisplay').textContent = userWard;
            document.getElementById('wardNotificationsSection').style.display = 'block';
            this.loadWardNotifications(userWard);
        } else {
            document.getElementById('wardInfo').style.display = 'none';
            document.getElementById('wardNotificationsSection').style.display = 'none';
        }

        // Load sections
        this.loadUserReports(userId);
        this.loadAchievements();
        this.loadActivityStats();
    }

    loadUserReports(userId) {
        const mockReports = [
            { title: 'Garbage Overflow', ward: 'Kozhikode Ward 3', status: 'pending', days: '2 days ago' },
            { title: 'Broken Street Light', ward: 'Ward 5', status: 'resolved', days: '5 days ago' },
            { title: 'Water Leakage', ward: 'Ward 2', status: 'in-progress', days: '1 week ago' }
        ];

        const container = document.getElementById('myReportsList');
        container.innerHTML = mockReports.map(report => `
            <div class="report-item">
                <div class="report-title">${report.title}</div>
                <div class="report-meta">
                    <span><i class="fas fa-map-location-dot"></i> ${report.ward}</span>
                    <span class="report-status ${report.status}">${report.status.toUpperCase()}</span>
                    <span><i class="fas fa-clock"></i> ${report.days}</span>
                </div>
            </div>
        `).join('');
    }

    loadAchievements() {
        const achievements = [
            { icon: '🏆', name: 'Problem Solver', desc: 'Resolve 5 issues' },
            { icon: '🔥', name: 'Priority Spotter', desc: 'Report 10 urgent issues' },
            { icon: '📷', name: 'Photo Expert', desc: 'Add photos to 5 reports' }
        ];

        const container = document.getElementById('achievementsList');
        container.innerHTML = achievements.map(ach => `
            <div class="achievement-item">
                <div class="achievement-icon">${ach.icon}</div>
                <div class="achievement-info">
                    <div class="achievement-name">${ach.name}</div>
                    <div class="achievement-desc">${ach.desc}</div>
                </div>
            </div>
        `).join('');
    }

    loadActivityStats() {
        const stats = [
            { name: 'Upvotes Given', count: '35' },
            { name: 'Comments Made', count: '22' },
            { name: 'Warnings Received', count: '1' }
        ];

        const container = document.getElementById('activityStats');
        container.innerHTML = stats.map(stat => `
            <div class="stat-row">
                <div class="stat-name">${stat.name}</div>
                <div class="stat-count">${stat.count}</div>
            </div>
        `).join('');
    }

    async loadWardNotifications(ward) {
        try {
            console.log('📢 Loading ward notifications for:', ward);
            const fs = this.getFirebaseService();
            if (!fs) {
                console.warn('Firebase service not available for ward notifications');
                return;
            }

            // Fetch all issues from the ward (not real-time for now, can add listener later)
            const issues = await fs.getIssues({ ward: ward });
            
            // Filter to only show unresolved issues as notifications
            const activeIssues = issues.filter(issue => issue.status !== 'resolved');
            
            // Sort by urgency and time
            const sortedIssues = activeIssues.sort((a, b) => {
                // Priority: High urgency first
                const urgencyOrder = { HIGH: 0, MEDIUM: 1, LOW: 2 };
                const aUrgency = urgencyOrder[a.urgency?.toUpperCase()] || 2;
                const bUrgency = urgencyOrder[b.urgency?.toUpperCase()] || 2;
                if (aUrgency !== bUrgency) return aUrgency - bUrgency;
                // Then by time: newest first
                return new Date(b.createdAt) - new Date(a.createdAt);
            });

            const container = document.getElementById('wardNotificationsList');
            const badge = document.getElementById('wardNotificationsBadge');
            
            if (sortedIssues.length === 0) {
                container.innerHTML = '<div class="notification-empty">✅ No new issues in your ward</div>';
                badge.textContent = '0';
                return;
            }

            // Display notifications
            badge.textContent = sortedIssues.length;
            container.innerHTML = sortedIssues.map(issue => {
                const urgencyClass = issue.urgency?.toUpperCase() === 'HIGH' ? 'high-urgency' : '';
                const urgencyBadgeClass = `urgency-${(issue.urgency || 'low').toLowerCase()}`;
                const createdDate = new Date(issue.createdAt).toLocaleDateString();
                const reportCount = issue.reportCount || 0;
                const upvoteCount = issue.upvotes || 0;

                return `
                    <div class="notification-item ${urgencyClass}" data-issue-id="${issue.id}">
                        <div class="notification-title">
                            ${issue.urgency === 'HIGH' ? '🔴' : issue.urgency === 'MEDIUM' ? '🟡' : '🟢'}
                            ${issue.title}
                        </div>
                        <p style="color: #666; font-size: 13px; margin: 6px 0; line-height: 1.4;">${issue.description || 'No description'}</p>
                        <div class="notification-meta">
                            <span class="notification-badge ${urgencyBadgeClass}">${issue.urgency || 'Low'}</span>
                            <span>📍 ${issue.ward || 'Ward not specified'}</span>
                            <span>📊 ${reportCount} reports</span>
                            <span>👍 ${upvoteCount} upvotes</span>
                            <span>📅 ${createdDate}</span>
                        </div>
                    </div>
                `;
            }).join('');

            // Add click listener to view issue details
            container.querySelectorAll('.notification-item').forEach(item => {
                item.addEventListener('click', () => {
                    const issueId = item.getAttribute('data-issue-id');
                    console.log('Viewing issue:', issueId);
                    // Could navigate to issue detail page or show modal
                    this.showNotification(`📍 Viewing issue details...`, 'info');
                });
            });

        } catch (error) {
            console.error('❌ Error loading ward notifications:', error);
            document.getElementById('wardNotificationsList').innerHTML = 
                '<div class="notification-empty">⚠️ Unable to load ward notifications</div>';
        }
    }

    displayUserTypeInfo(userType, workerType) {
        const userTypeInfo = document.getElementById('userTypeInfo');
        const userTypeDisplay = document.getElementById('userTypeDisplay');
        const workerTypeDisplay = document.getElementById('workerTypeDisplay');

        if (!userTypeInfo) return;

        userTypeInfo.style.display = 'block';

        // Get display names
        const userTypeNames = {
            'user': '👤 Regular User',
            'worker': '🔧 Service Worker',
            'admin': '👨‍💼 Administrator'
        };

        const workerTypeNames = {
            'plumber': 'Plumber 🚰',
            'electrician': 'Electrician ⚡',
            'home-nurse': 'Home Nurse 🏥',
            'carpenter': 'Carpenter 🪵',
            'mechanic': 'Mechanic 🔧',
            'painter': 'Painter 🎨',
            'other': 'Other Services'
        };

        userTypeDisplay.textContent = userTypeNames[userType] || userType;

        if (userType === 'worker' && workerType) {
            workerTypeDisplay.textContent = `Specialization: ${workerTypeNames[workerType] || workerType}`;
            workerTypeDisplay.style.display = 'block';
        } else {
            workerTypeDisplay.style.display = 'none';
        }
    }

    handleProfileImageUpload(e) {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (event) => {
                const imageData = event.target.result;
                localStorage.setItem('profileImage', imageData);
                document.getElementById('profileImage').src = imageData;
                this.showNotification('Profile image updated!', 'success');
            };
            reader.readAsDataURL(file);
        }
    }

    showNotification(message, type = 'info') {
        const notification = document.createElement('div');
        notification.className = `alert-notification ${type}`;
        notification.innerHTML = `<i class="fas fa-${type === 'success' ? 'check' : type === 'error' ? 'exclamation' : 'info'}-circle"></i> ${message}`;
        document.body.appendChild(notification);

        setTimeout(() => {
            notification.remove();
        }, 3000);
    }

    generateUserId() {
        return 'user_' + Math.random().toString(36).substr(2, 9);
    }

    getCategoryIcon(category) {
        const icons = {
            'water': '💧',
            'waste': '🗑️',
            'road': '🛣️',
            'electricity': '⚡',
            'health': '🏥',
            'other': '🔧'
        };
        return icons[category] || '📌';
    }

    // ===== WORKER NOTIFICATION SYSTEM =====

    async notifyWorkersForIssue(ward, issueData) {
        try {
            // Get all workers in this ward
            const workers = await firebaseService.getWorkersByWard(ward);
            
            // Create notification for each worker
            for (const worker of workers) {
                await firebaseService.createNotification(worker.id, issueData.issueId, issueData);
            }

            // Show browser notification if supported
            if ('Notification' in window && Notification.permission === 'granted') {
                new Notification('New Issue in Your Ward', {
                    body: `${issueData.title} reported in ${ward}`,
                    icon: 'https://via.placeholder.com/128'
                });
            }
        } catch (error) {
            console.error('Error notifying workers:', error);
        }
    }

    setupWorkerListeners() {
        const userId = localStorage.getItem('userId');
        const userType = localStorage.getItem('userType');

        if (!userId || userType !== 'worker') return;

        // Listen for notifications
        this.notificationUnsubscribe = firebaseService.onWorkerNotifications(userId, (notifications) => {
            this.displayWorkerNotifications(notifications);
            
            // Show browser notifications for unread items
            notifications.forEach(notif => {
                if (!notif.read && 'Notification' in window && Notification.permission === 'granted') {
                    new Notification(`New Issue: ${notif.issueTitle}`, {
                        body: `Ward: ${notif.issueWard} | Category: ${notif.issueCategory}`,
                        icon: 'https://via.placeholder.com/128'
                    });
                }
            });
        });

        // Listen for issues in worker's ward
        const userWard = localStorage.getItem('userWard');
        if (userWard) {
            this.wardIssuesUnsubscribe = firebaseService.onWardIssues(userWard, (issues) => {
                this.updateWorkerDashboard(issues);
            });
        }

        // Request notification permission
        if ('Notification' in window && Notification.permission === 'default') {
            Notification.requestPermission();
        }
    }

    setupUserDataListener() {
        const userId = localStorage.getItem('userId');
        if (!userId) return;

        this.userDataUnsubscribe = firebaseService.onUserChange(userId, (userData) => {
            // Update profile stats if on profile page
            if (document.getElementById('profile').classList.contains('active')) {
                document.getElementById('reportsFiled').textContent = userData.issuesReported || '0';
                document.getElementById('issuesResolved').textContent = userData.issuesResolved || '0';
                document.getElementById('contributionScore').textContent = userData.contributionScore || '0';
            }
        });
    }

    displayWorkerNotifications(notifications) {
        const container = document.getElementById('workerNotifications');
        if (!container) return;

        if (notifications.length === 0) {
            container.innerHTML = '<div style="padding: 20px; text-align: center; color: #999;">No new notifications</div>';
            return;
        }

        const unreadCount = notifications.filter(n => !n.read).length;
        
        container.innerHTML = `
            <div style="padding: 15px; background: #f0f7ff; border-radius: 8px; margin-bottom: 15px; border-left: 4px solid var(--primary);">
                <p style="margin: 0; font-weight: 600; color: var(--primary);">
                    <i class="fas fa-bell"></i> ${unreadCount} New Issue${unreadCount !== 1 ? 's' : ''}
                </p>
            </div>
            ${notifications.map(notif => `
                <div class="notification-card ${notif.read ? 'read' : 'unread'}" onclick="uiHandler.markNotificationRead('${notif.id}')">
                    <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 10px;">
                        <div style="flex: 1;">
                            <p style="margin: 0 0 5px 0; font-weight: 700; color: var(--dark);">${notif.issueTitle}</p>
                            <p style="margin: 0 0 8px 0; font-size: 13px; color: #666;">
                                <i class="fas fa-map-location-dot"></i> ${notif.issueWard}
                                <span style="margin-left: 10px; display: inline-block; padding: 3px 8px; background: var(--primary); color: white; border-radius: 4px; font-size: 11px;">
                                    ${notif.issueCategory}
                                </span>
                            </p>
                            <p style="margin: 0; font-size: 12px; color: #999;">
                                <i class="fas fa-clock"></i> ${this.formatTime(notif.createdAt)}
                            </p>
                        </div>
                        ${!notif.read ? '<div style="width: 10px; height: 10px; background: var(--primary); border-radius: 50%; margin-top: 5px;"></div>' : ''}
                    </div>
                </div>
            `).join('')}
        `;
    }

    updateWorkerDashboard(issues) {
        const container = document.getElementById('workerIssues');
        if (!container) return;

        const activeIssues = issues.filter(i => i.status !== 'resolved').slice(0, 10);

        if (activeIssues.length === 0) {
            container.innerHTML = '<div style="padding: 20px; text-align: center; color: #999;">No active issues in your ward</div>';
            return;
        }

        container.innerHTML = activeIssues.map(issue => `
            <div class="issue-card" onclick="uiHandler.switchSection('home')">
                <div class="issue-header">
                    <div class="issue-title">${issue.title}</div>
                    <span class="priority-badge ${issue.urgency}">${issue.urgency}</span>
                </div>
                <div class="issue-description">${issue.description.substring(0, 100)}...</div>
                <div class="issue-meta">
                    <span><i class="fas fa-user"></i> ${issue.userWardName || 'User'}</span>
                    <span><i class="fas fa-clock"></i> ${this.formatTime(issue.createdAt)}</span>
                </div>
            </div>
        `).join('');
    }

    formatTime(timestamp) {
        if (!timestamp) return 'unknown';
        const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
        const now = new Date();
        const diff = Math.floor((now - date) / 1000);

        if (diff < 60) return 'just now';
        if (diff < 3600) return Math.floor(diff / 60) + 'm ago';
        if (diff < 86400) return Math.floor(diff / 3600) + 'h ago';
        if (diff < 604800) return Math.floor(diff / 86400) + 'd ago';
        
        return date.toLocaleDateString();
    }

    async markNotificationRead(notificationId) {
        try {
            await firebaseService.markNotificationAsRead(notificationId);
        } catch (error) {
            console.error('Error marking notification as read:', error);
        }
    }

    cleanupListeners() {
        if (this.notificationUnsubscribe) this.notificationUnsubscribe();
        if (this.wardIssuesUnsubscribe) this.wardIssuesUnsubscribe();
        if (this.userDataUnsubscribe) this.userDataUnsubscribe();
    }

    initializeWorkerDashboard() {
        const userType = localStorage.getItem('userType');
        if (userType === 'worker') {
            this.setupWorkerListeners();
        }
    }

    // BLOOD DONATION METHODS
    switchBloodTab(tab) {
        // Hide all tabs
        document.getElementById('bloodRequestsContent').style.display = 'none';
        document.getElementById('bloodCreateContent').style.display = 'none';

        // Remove active class from buttons
        document.getElementById('bloodRequestsTab').style.borderBottom = 'none';
        document.getElementById('bloodCreateTab').style.borderBottom = 'none';

        // Show selected tab
        if (tab === 'requests') {
            document.getElementById('bloodRequestsContent').style.display = 'block';
            document.getElementById('bloodRequestsTab').style.borderBottom = '3px solid #e74c3c';
            this.loadBloodRequests();
        } else if (tab === 'create') {
            document.getElementById('bloodCreateContent').style.display = 'block';
            document.getElementById('bloodCreateTab').style.borderBottom = '3px solid #e74c3c';
        }
    }

    async loadBloodRequests() {
        try {
            console.log('📥 Loading blood donation requests...');
            const fs = this.getFirebaseService();
            if (!fs) {
                console.error('Firebase service not available');
                return;
            }

            // Get all active blood requests
            const requests = await fs.getBloodRequests();
            console.log('✅ Loaded', requests.length, 'blood requests');

            if (!requests || requests.length === 0) {
                document.getElementById('bloodRequestsList').innerHTML = `
                    <div style="text-align: center; color: #999; padding: 40px; background: #f9f9f9; border-radius: 8px;">
                        <p style="font-size: 18px; margin: 0;"><i class="fas fa-droplet"></i> No active blood requests</p>
                        <p style="font-size: 14px; margin: 10px 0 0 0;">Be the first to help someone in need!</p>
                    </div>
                `;
                return;
            }

            // Display blood requests
            document.getElementById('bloodRequestsList').innerHTML = requests.map(request => `
                <div style="background: #fff; border: 1px solid #e0e0e0; border-radius: 8px; padding: 20px; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">
                    <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 15px;">
                        <div>
                            <h3 style="margin: 0 0 8px 0; font-size: 16px;">
                                <span style="background: #e74c3c; color: white; padding: 4px 10px; border-radius: 4px; font-weight: bold; margin-right: 10px;">${request.bloodType}</span>
                                ${request.unitsNeeded} unit(s) needed
                            </h3>
                            <p style="margin: 0; color: #666; font-size: 14px;">📍 ${request.bloodWard}</p>
                        </div>
                        <div style="text-align: right;">
                            <span style="display: inline-block; padding: 6px 12px; border-radius: 6px; font-size: 12px; font-weight: 500; 
                                ${request.bloodUrgency === 'immediate' ? 'background: #ffebee; color: #c30000;' : 
                                  request.bloodUrgency === 'urgent' ? 'background: #fff3e0; color: #e65100;' : 
                                  'background: #fffde7; color: #f57f17;'}">
                                ${request.bloodUrgency === 'immediate' ? '🔴 Immediate' : 
                                  request.bloodUrgency === 'urgent' ? '🟠 Urgent' : '🟡 Normal'}
                            </span>
                        </div>
                    </div>

                    <div style="background: #f9f9f9; padding: 12px; border-radius: 6px; margin-bottom: 15px;">
                        <p style="margin: 0; font-size: 13px; color: #666;"><strong>Reason:</strong> ${request.bloodReason}</p>
                    </div>

                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 15px; font-size: 13px;">
                        <div><strong>👤 ${request.userName}</strong><br><span style="color: #666;">${request.userWard || 'Ward not specified'}</span></div>
                        <div><strong>📞 ${request.userPhone}</strong><br><span style="color: #666;">Posted ${this.formatTime(request.createdAt)}</span></div>
                    </div>

                    <button onclick="uiHandler.contactBloodDonor('${request.id}', '${request.userPhone}', '${request.userName}', '${request.bloodType}')" 
                        class="btn btn-primary" style="width: 100%; padding: 10px; background: #e74c3c; color: white; border: none; border-radius: 6px; cursor: pointer; font-weight: 500;">
                        <i class="fas fa-phone"></i> I Have ${request.bloodType} Blood - Contact Me
                    </button>
                </div>
            `).join('');

            console.log('✅ Blood requests displayed');
        } catch (error) {
            console.error('Error loading blood requests:', error);
            document.getElementById('bloodRequestsList').innerHTML = `
                <div style="color: #e74c3c; padding: 20px; text-align: center;">
                    <p>❌ Error loading blood requests: ${error.message}</p>
                </div>
            `;
        }
    }

    async handleBloodRequestSubmit(e) {
        e.preventDefault();

        const bloodType = document.getElementById('bloodType').value;
        const unitsNeeded = parseInt(document.getElementById('unitsNeeded').value);
        const bloodReason = document.getElementById('bloodReason').value;
        const bloodUrgency = document.getElementById('bloodUrgency').value;
        const bloodWard = document.getElementById('bloodWard').value;
        const bloodPhone = document.getElementById('bloodPhone').value;

        if (!bloodType || !bloodReason || !bloodUrgency || !bloodWard || !bloodPhone) {
            this.showNotification('Please fill in all required fields', 'error');
            return;
        }

        try {
            const fs = this.getFirebaseService();
            if (!fs) {
                this.showNotification('Firebase service not available', 'error');
                return;
            }

            const userId = localStorage.getItem('userId');
            const userName = localStorage.getItem('userName');
            const userEmail = localStorage.getItem('userEmail');

            console.log('💾 Saving blood request to Firestore...');

            // Save blood donation request
            const requestId = await fs.saveBloodRequest({
                bloodType,
                unitsNeeded,
                bloodReason,
                bloodUrgency,
                bloodWard,
                userPhone: bloodPhone,
                userId,
                userName,
                userEmail,
                userWard: localStorage.getItem('userWard')
            });

            console.log('✅ Blood request saved with ID:', requestId);
            this.showNotification('✅ Blood request posted successfully! Switching to view...', 'success');

            // Reset form
            e.target.reset();

            // Wait a moment for Firestore to sync, then switch tabs
            setTimeout(async () => {
                console.log('🔄 Switching to requests tab and loading...');
                this.switchBloodTab('requests');
                
                // Add another small delay to ensure tab is visible
                await new Promise(resolve => setTimeout(resolve, 300));
                
                // Force refresh the requests list
                await this.loadBloodRequests();
            }, 500);
        } catch (error) {
            console.error('❌ Error submitting blood request:', error);
            this.showNotification('❌ Error posting blood request: ' + error.message, 'error');
        }
    }

    applyBloodFilters() {
        const bloodTypeValue = document.getElementById('bloodTypeFilter').value;
        const wardValue = document.getElementById('wardFilter').value;

        // Filter cards
        const cards = document.querySelectorAll('#bloodRequestsList > div');
        cards.forEach(card => {
            let show = true;

            if (bloodTypeValue) {
                const cardText = card.innerText;
                show = show && cardText.includes(bloodTypeValue);
            }

            if (wardValue) {
                const cardText = card.innerText;
                show = show && cardText.toLowerCase().includes(wardValue.toLowerCase());
            }

            card.style.display = show ? 'block' : 'none';
        });
    }

    contactBloodDonor(requestId, phone, name, bloodType) {
        if (!this.currentUser) {
            this.showNotification('Please login first to contact', 'error');
            this.openLoginModal();
            return;
        }

        // Show contact confirmation
        const userPhone = localStorage.getItem('userPhone') || 'Not provided';
        const userName = localStorage.getItem('userName') || 'Anonymous';

        this.showNotification(
            `✅ Great! Contact ${name} at ${phone} to donate ${bloodType} blood. 
            \n\nThey will have your contact info: ${userPhone}`,
            'success'
        );

        // Log the response to Firestore
        const fs = this.getFirebaseService();
        if (fs) {
            fs.respondToBloodRequest(requestId, {
                responderId: this.currentUser.id || localStorage.getItem('userId'),
                responderName: userName,
                responderPhone: userPhone,
                bloodType: bloodType
            }).catch(err => console.error('Error logging response:', err));
        }
    }
}

// Create global instance
const uiHandler = new UIHandler();
