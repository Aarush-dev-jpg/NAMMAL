// Config - Firebase Verification & Service Setup
console.log('🔧 config.js loading');
console.log('window.db available?', typeof window.db !== 'undefined');
console.log('window.storage available?', typeof window.storage !== 'undefined');

let isInitialized = false;

// Aggressive initialization - try every 50ms for up to 5 seconds
const MAX_ATTEMPTS = 100;
let attempts = 0;

function tryInitialize() {
    attempts++;
    
    console.log(`[attempt ${attempts}/${MAX_ATTEMPTS}] Checking Firebase...`);
    console.log('  - window.db:', typeof window.db);
    console.log('  - window.storage:', typeof window.storage);
    console.log('  - window.auth:', typeof window.auth);
    
    // Check if Firebase is initialized
    if (typeof window.db !== 'undefined' && typeof window.storage !== 'undefined') {
        console.log('✅ [SUCCESS] Firebase verified! Creating firebaseService...');
        isInitialized = true;
        
        // Call createFirebaseService immediately
        if (typeof window.createFirebaseService === 'function') {
            window.createFirebaseService();
            console.log('✅ createFirebaseService() called');
        } else {
            console.warn('⚠️ createFirebaseService not yet available, will auto-try from firebase-service.js');
        }
        return true;
    }
    
    // Too many attempts
    if (attempts >= MAX_ATTEMPTS) {
        console.error('❌ [FAILURE] Firebase not initialized after 5 seconds');
        console.error('DEBUGGING INFO:');
        console.error('  - typeof window.firebase:', typeof window.firebase);
        console.error('  - typeof firebase (global):', typeof firebase);
        console.error('  - navigator.onLine:', navigator.onLine);
        return false;
    }
    
    return null; // Keep trying
}

// Start polling
const initInterval = setInterval(() => {
    const result = tryInitialize();
    if (result === true || result === false) {
        clearInterval(initInterval);
    }
}, 50);

console.log('✓ config.js initialized polling');
