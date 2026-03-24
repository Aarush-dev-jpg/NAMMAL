// Main Application Entry Point
document.addEventListener('DOMContentLoaded', async () => {
    console.log('🚀 Nammal 2.0 Starting...');

    // Verify firebaseService
    console.log('window.firebaseService:', window.firebaseService ? '✅ Available' : '❌ Missing');

    // Initialize app
    await initializeApp();

    // Load initial data
    await loadInitialData();
});

/**
 * Initialize the application
 */
async function initializeApp() {
    // Check Firebase connection with better error handling
    if (typeof firebase === 'undefined') {
        console.error('❌ Firebase SDK not loaded');
        showError('Firebase SDK failed to load. Please check your internet connection and refresh the page.');
        return;
    }
    
    if (!firebase.apps || firebase.apps.length === 0) {
        console.error('❌ Firebase not initialized - firebase.initializeApp() may not have been called');
        showError('Firebase initialization failed. Please refresh the page.');
        return;
    }

    // Set up authentication listener (optional - for future auth features)
    try {
        firebase.auth().onAuthStateChanged(user => {
            if (user) {
                console.log('✅ User authenticated:', user.email);
            } else {
                console.log('ℹ️ No user authenticated (anonymous mode)');
            }
        });
    } catch (err) {
        console.warn('⚠️ Error setting up auth listener:', err.message);
    }

    // Load initial UI
    uiHandler.switchSection('home');

    console.log('✅ App initialized');
}

/**
 * Load initial data on page load
 */
async function loadInitialData() {
    try {
        if (!window.firebaseService) {
            console.warn('⚠️ firebaseService not available for initial data load');
            return;
        }

        // Preload issues for prediction engine
        const issues = await window.firebaseService.getIssues();
        console.log(`✅ Loaded ${issues.length} issues`);

        // Generate and show predictions
        if (issues.length >= 3) {
            const predictions = await predictionEngine.generatePredictions(issues);
            if (predictions.length > 0) {
                console.log(`⚠️ Detected ${predictions.length} predictions`);
            }
        }
    } catch (error) {
        console.error('Error loading initial data:', error);
    }
}

/**
 * Show error message
 */
function showError(message) {
    const errorDiv = document.createElement('div');
    errorDiv.style.cssText = `
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        background: #e74c3c;
        color: white;
        padding: 20px;
        border-radius: 8px;
        z-index: 9999;
        text-align: center;
        max-width: 500px;
        font-size: 14px;
        line-height: 1.6;
    `;
    errorDiv.innerHTML = `
        <div style="margin-bottom: 15px;">
            <i class="fas fa-exclamation-circle" style="font-size: 32px; margin-bottom: 10px;"></i>
            <br>${message}
        </div>
        <button onclick="location.reload();" style="
            background: white;
            color: #e74c3c;
            border: none;
            padding: 10px 20px;
            border-radius: 4px;
            cursor: pointer;
            font-weight: bold;
        ">🔄 Refresh Page</button>
        <div style="margin-top: 15px; font-size: 12px; opacity: 0.9;">
            <p><strong>Debug Info:</strong></p>
            <p>Firebase: ${typeof window.firebase !== 'undefined' ? '✓' : '✗'}</p>
            <p>DB: ${typeof window.db !== 'undefined' ? '✓' : '✗'}</p>
            <p>Storage: ${typeof window.storage !== 'undefined' ? '✓' : '✗'}</p>
            <p>Auth: ${typeof window.auth !== 'undefined' ? '✓' : '✗'}</p>
        </div>
    `;
    document.body.appendChild(errorDiv);
}

// Development logging
window.addEventListener('error', (event) => {
    console.error('App Error:', event.error);
});

// Prevent console errors from breaking app
window.addEventListener('unhandledrejection', (event) => {
    console.error('Unhandled Promise Rejection:', event.reason);
});

console.log('📱 Nammal 2.0 - Smart Community Action Platform');
console.log('🌍 Malayalam First • Community Powered • Smart Prioritization');
