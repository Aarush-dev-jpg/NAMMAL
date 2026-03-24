    // Firebase Service Manager
class FirebaseService {
    constructor() {
        // Initialize with references to global db and storage
        // These are set by config.js
        console.log('🔧 FirebaseService constructor called');
        
        // Try to get from globals first (both window and direct)
        let dbRef = typeof db !== 'undefined' ? db : (typeof window !== 'undefined' && typeof window.db !== 'undefined' ? window.db : null);
        let storageRef = typeof storage !== 'undefined' ? storage : (typeof window !== 'undefined' && typeof window.storage !== 'undefined' ? window.storage : null);
        
        console.log('📌 Checking for Firebase references:');
        console.log('  - global db available:', typeof db !== 'undefined');
        console.log('  - window.db available:', typeof window !== 'undefined' && typeof window.db !== 'undefined');
        console.log('  - global storage available:', typeof storage !== 'undefined');
        console.log('  - window.storage available:', typeof window !== 'undefined' && typeof window.storage !== 'undefined');
        
        try {
            this.db = dbRef;
            this.storage = storageRef;
            this.userCache = {};
            
            if (this.db && this.storage) {
                console.log('✅ FirebaseService initialized with Firestore and Storage');
            } else if (this.db) {
                console.log('⚠️ FirebaseService has Firestore but Storage is missing');
            } else if (this.storage) {
                console.log('⚠️ FirebaseService has Storage but Firestore is missing');
            } else {
                console.warn('⚠️ Firebase references not available yet - will attempt to recover on first use');
            }
        } catch (error) {
            console.error('❌ Error initializing FirebaseService:', error);
            this.db = null;
            this.storage = null;
            this.userCache = {};
        }
    }

    // Check if Firebase is ready
    isReady() {
        return this.db !== null && this.storage !== null;
    }

    // Update references if they become available later
    updateReferences() {
        try {
            // Try to get from global scope or window
            let dbRef = typeof db !== 'undefined' ? db : (typeof window !== 'undefined' && typeof window.db !== 'undefined' ? window.db : null);
            let storageRef = typeof storage !== 'undefined' ? storage : (typeof window !== 'undefined' && typeof window.storage !== 'undefined' ? window.storage : null);
            
            if (dbRef && !this.db) {
                this.db = dbRef;
                console.log('✅ Firestore reference updated');
            }
            if (storageRef && !this.storage) {
                this.storage = storageRef;
                console.log('✅ Storage reference updated');
            }
        } catch (error) {
            console.error('Error updating Firebase references:', error);
        }
    }

    // Issue Operations
    async saveIssue(issueData) {
        try {
            // Update references if needed
            this.updateReferences();

            if (!this.db) {
                console.warn('⚠️ Firebase not initialized yet. Saving to localStorage as fallback...');
                
                // Fallback: Save to localStorage
                const issueId = 'issue_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
                const issueWithId = {
                    ...issueData,
                    id: issueId,
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString(),
                    upvotes: 0,
                    downvotes: 0,
                    reportCount: 1,
                    responses: [],
                    _isLocalCopy: true
                };
                
                // Get existing issues from localStorage
                const existingIssues = JSON.parse(localStorage.getItem('nammal_offline_issues') || '[]');
                existingIssues.push(issueWithId);
                localStorage.setItem('nammal_offline_issues', JSON.stringify(existingIssues));
                
                console.log('✅ Issue saved to localStorage temporarily. ID:', issueId);
                console.log('   It will sync to Firebase when connection is restored.');
                
                return issueId;
            }

            const timestamp = new Date();
            const docRef = await this.db.collection('issues').add({
                ...issueData,
                createdAt: timestamp,
                updatedAt: timestamp,
                upvotes: 0,
                downvotes: 0,
                reportCount: 1,
                responses: []
            });
            console.log('✅ Issue saved successfully to Firebase:', docRef.id);
            return docRef.id;
        } catch (error) {
            console.error('Error saving issue:', error);
            
            // Fallback to localStorage on any error
            console.warn('⚠️ Error writing to Firebase, using localStorage backup...');
            const issueId = 'issue_' + Date.now();
            const existingIssues = JSON.parse(localStorage.getItem('nammal_offline_issues') || '[]');
            existingIssues.push({ ...issueData, id: issueId, _isLocalCopy: true });
            localStorage.setItem('nammal_offline_issues', JSON.stringify(existingIssues));
            
            return issueId;
        }
    }

    async getIssues(filters = {}) {
        try {
            // Update references if needed
            this.updateReferences();

            if (!this.db) {
                console.warn('Firestore not available. Returning cached issues from localStorage...');
                
                // Return cached issues from localStorage
                const cachedIssues = JSON.parse(localStorage.getItem('nammal_offline_issues') || '[]');
                if (cachedIssues.length > 0) {
                    console.log('📦 Loaded', cachedIssues.length, 'cached issues from localStorage');
                    return cachedIssues;
                }
                return [];
            }

            let query = this.db.collection('issues');

            // Only use where() for filters, NO orderBy with multiple where clauses
            if (filters.category) {
                query = query.where('category', '==', filters.category);
            }

            if (filters.status) {
                query = query.where('status', '==', filters.status);
            }

            if (filters.ward) {
                query = query.where('ward', '==', filters.ward);
            }

            // Get all matching documents (don't orderBy with multiple where - causes composite index issues)
            const snapshot = await query.get();
            const issues = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));

            // Sort by createdAt descending in JavaScript instead of Firestore
            issues.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
            
            console.log(`✅ Got ${issues.length} issues matching filters:`, filters);
            
            return issues;
        } catch (error) {
            console.error('Error getting issues:', error);
            // If it's a composite index error, try again without ordering
            if (error.message && error.message.includes('composite')) {
                console.warn('⚠️ Composite index error - ensure Firestore indexes are created, or check console for fix link');
            }
            return [];
        }
    }

    async getIssueById(issueId) {
        try {
            this.updateReferences();
            if (!this.db) {
                console.warn('Firestore not available');
                return null;
            }
            const doc = await this.db.collection('issues').doc(issueId).get();
            if (doc.exists) {
                return { id: doc.id, ...doc.data() };
            }
            return null;
        } catch (error) {
            console.error('Error getting issue:', error);
            return null;
        }
    }

    async updateIssue(issueId, updates) {
        try {
            this.updateReferences();
            if (!this.db) {
                throw new Error('Firestore database is not initialized');
            }
            await this.db.collection('issues').doc(issueId).update({
                ...updates,
                updatedAt: new Date()
            });
        } catch (error) {
            console.error('Error updating issue:', error);
            throw error;
        }
    }

    async markIssueAsResolved(issueId, resolvedBy, resolvedByType) {
        try {
            this.updateReferences();
            if (!this.db) {
                throw new Error('Firestore database is not initialized');
            }
            
            console.log('✅ Marking issue as resolved:', issueId);
            
            await this.db.collection('issues').doc(issueId).update({
                status: 'resolved',
                resolvedAt: new Date(),
                resolvedBy: resolvedBy,
                resolvedByType: resolvedByType
            });
            
            console.log('✅ Issue marked as resolved successfully');
            return true;
        } catch (error) {
            console.error('Error marking issue as resolved:', error);
            throw error;
        }
    }

    async getResolvedIssues(filters = {}) {
        try {
            this.updateReferences();
            if (!this.db) {
                console.warn('Firestore not available');
                return [];
            }

            console.log('🔍 Querying resolved issues...');
            
            let query = this.db.collection('issues')
                .where('status', '==', 'resolved');

            if (filters.category) {
                query = query.where('category', '==', filters.category);
            }

            if (filters.ward) {
                query = query.where('ward', '==', filters.ward);
            }

            const snapshot = await query.get();
            console.log('✅ Query successful, found', snapshot.docs.length, 'resolved issues');

            // Sort manually by resolvedAt
            const issues = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));

            // Sort by resolvedAt descending
            issues.sort((a, b) => {
                const dateA = a.resolvedAt ? new Date(a.resolvedAt).getTime() : 0;
                const dateB = b.resolvedAt ? new Date(b.resolvedAt).getTime() : 0;
                return dateB - dateA;
            });

            return issues;
        } catch (error) {
            console.error('❌ Error getting resolved issues:', error.message);
            return [];
        }
    }

    async upvoteIssue(issueId) {
        try {
            this.updateReferences();
            if (!this.db) {
                throw new Error('Firestore database is not initialized');
            }
            const ref = this.db.collection('issues').doc(issueId);
            await ref.update({
                upvotes: firebase.firestore.FieldValue.increment(1)
            });
        } catch (error) {
            console.error('Error upvoting issue:', error);
            throw error;
        }
    }

    async downvoteIssue(issueId) {
        try {
            this.updateReferences();
            if (!this.db) {
                throw new Error('Firestore database is not initialized');
            }
            const ref = this.db.collection('issues').doc(issueId);
            await ref.update({
                downvotes: firebase.firestore.FieldValue.increment(1)
            });
        } catch (error) {
            console.error('Error downvoting issue:', error);
            throw error;
        }
    }

    async addResponse(issueId, responseData) {
        try {
            this.updateReferences();
            if (!this.db) {
                throw new Error('Firestore database is not initialized');
            }
            const ref = this.db.collection('issues').doc(issueId);
            await ref.update({
                responses: firebase.firestore.FieldValue.arrayUnion({
                    ...responseData,
                    timestamp: new Date()
                })
            });
        } catch (error) {
            console.error('Error adding response:', error);
            throw error;
        }
    }

    // User Operations
    async saveUser(userId, userData) {
        try {
            this.updateReferences();
            if (!this.db) {
                throw new Error('Firestore database is not initialized');
            }
            await this.db.collection('users').doc(userId).set({
                ...userData,
                createdAt: new Date(),
                issuesReported: 0,
                issuesVoted: 0,
                contributionScore: 0
            }, { merge: true });
        } catch (error) {
            console.error('Error saving user:', error);
            throw error;
        }
    }

    async getUser(userId) {
        try {
            this.updateReferences();
            if (!this.db) {
                console.warn('Firestore not available');
                return null;
            }
            const doc = await this.db.collection('users').doc(userId).get();
            if (doc.exists) {
                return { id: doc.id, ...doc.data() };
            }
            return null;
        } catch (error) {
            console.error('Error getting user:', error);
            return null;
        }
    }

    async getUserData(userId) {
        // Alias for getUser
        return await this.getUser(userId);
    }

    async getAllUsers() {
        try {
            this.updateReferences();
            if (!this.db) {
                console.warn('Firestore not available');
                return [];
            }
            const snapshot = await this.db.collection('users')
                .orderBy('contributionScore', 'desc')
                .limit(100)
                .get();
            return snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
        } catch (error) {
            console.error('Error getting users:', error);
            return [];
        }
    }

    async updateUserContribution(userId, contributionPoints) {
        try {
            this.updateReferences();
            if (!this.db) {
                console.warn('Firestore not available, skipping contribution update');
                return;
            }
            await this.db.collection('users').doc(userId).update({
                contributionScore: firebase.firestore.FieldValue.increment(contributionPoints),
                issuesReported: firebase.firestore.FieldValue.increment(1)
            });
        } catch (error) {
            console.error('Error updating contribution:', error);
            throw error;
        }
    }

    async updateUserVotes(userId) {
        try {
            this.updateReferences();
            if (!this.db) {
                console.warn('Firestore not available, skipping votes update');
                return;
            }
            await this.db.collection('users').doc(userId).update({
                issuesVoted: firebase.firestore.FieldValue.increment(1)
            });
        } catch (error) {
            console.error('Error updating votes:', error);
            throw error;
        }
    }

    // File Upload
    async uploadImage(file, path) {
        try {
            this.updateReferences();
            if (!this.storage) {
                throw new Error('Firebase storage is not initialized');
            }
            
            // Log upload attempt
            console.log('📸 Attempting to upload image:', file.name, 'to path:', path);
            
            const storageRef = this.storage.ref().child(path);
            const snapshot = await storageRef.put(file);
            const downloadURL = await snapshot.ref.getDownloadURL();
            console.log('✅ Image uploaded successfully');
            return downloadURL;
        } catch (error) {
            // Check if it's a CORS error (common on localhost)
            if (error.message && (error.message.includes('CORS') || error.message.includes('preflight'))) {
                console.warn('⚠️ CORS blocked image upload (common on localhost development)');
                console.warn('   Photo upload will work in production Firebase deployment');
                throw new Error('Photo upload not available in development mode (CORS restriction). Issue will be submitted without photo.');
            }
            console.error('❌ Error uploading image:', error.message);
            throw error;
        }
    }

    // Analytics
    async getAnalytics() {
        try {
            this.updateReferences();
            if (!this.db) {
                console.warn('Firestore not available');
                return { totalIssues: 0, resolved: 0, inProgress: 0, activeUsers: 0 };
            }
            const issuesSnapshot = await this.db.collection('issues').get();
            const usersSnapshot = await this.db.collection('users').get();
            
            const issues = issuesSnapshot.docs.map(d => d.data());
            
            return {
                totalIssues: issues.length,
                resolved: issues.filter(i => i.status === 'resolved').length,
                inProgress: issues.filter(i => i.status === 'in-progress').length,
                activeUsers: usersSnapshot.size
            };
        } catch (error) {
            console.error('Error getting analytics:', error);
            return { totalIssues: 0, resolved: 0, inProgress: 0, activeUsers: 0 };
        }
    }

    // Ward Statistics
    async getWardStats() {
        try {
            this.updateReferences();
            if (!this.db) {
                console.warn('Firestore not available');
                return {};
            }
            const snapshot = await this.db.collection('issues').get();
            const wardMap = {};
            
            snapshot.forEach(doc => {
                const data = doc.data();
                const ward = data.ward || 'Unknown';
                if (!wardMap[ward]) {
                    wardMap[ward] = 0;
                }
                wardMap[ward]++;
            });
            
            return wardMap;
        } catch (error) {
            console.error('Error getting ward stats:', error);
            return {};
        }
    }

    // Notification Operations
    async createNotification(workerId, issueId, issueData) {
        try {
            this.updateReferences();
            if (!this.db) {
                console.warn('Firestore not available, notification not created');
                return null;
            }
            const docRef = await this.db.collection('notifications').add({
                workerId,
                issueId,
                issueTitle: issueData.title,
                issueWard: issueData.ward,
                issueCategory: issueData.category,
                createdAt: new Date(),
                read: false,
                type: 'new-issue'
            });
            return docRef.id;
        } catch (error) {
            console.error('Error creating notification:', error);
            throw error;
        }
    }

    // Get notifications for a worker
    async getWorkerNotifications(workerId, limit = 50) {
        try {
            this.updateReferences();
            if (!this.db) {
                console.warn('Firestore not available');
                return [];
            }
            const snapshot = await this.db.collection('notifications')
                .where('workerId', '==', workerId)
                .orderBy('createdAt', 'desc')
                .limit(limit)
                .get();
            return snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
        } catch (error) {
            console.error('Error getting notifications:', error);
            return [];
        }
    }

    // Mark notification as read
    async markNotificationAsRead(notificationId) {
        try {
            this.updateReferences();
            if (!this.db) {
                console.warn('Firestore not available, notification not marked');
                return;
            }
            await this.db.collection('notifications').doc(notificationId).update({
                read: true
            });
        } catch (error) {
            console.error('Error marking notification as read:', error);
            throw error;
        }
    }

    // Get workers by ward and type
    async getWorkersByWardAndType(ward, workerType) {
        try {
            this.updateReferences();
            if (!this.db) {
                console.warn('Firestore not available');
                return [];
            }
            const snapshot = await this.db.collection('users')
                .where('userType', '==', 'worker')
                .where('userWard', '==', ward)
                .where('workerType', '==', workerType)
                .get();
            return snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
        } catch (error) {
            console.error('Error getting workers:', error);
            return [];
        }
    }

    // Get all workers in a ward
    async getWorkersByWard(ward) {
        try {
            this.updateReferences();
            if (!this.db) {
                console.warn('Firestore not available');
                return [];
            }
            const snapshot = await this.db.collection('users')
                .where('userType', '==', 'worker')
                .where('userWard', '==', ward)
                .get();
            return snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
        } catch (error) {
            console.error('Error getting workers:', error);
            return [];
        }
    }

    // Listen to real-time notifications for a worker
    onWorkerNotifications(workerId, callback) {
        try {
            this.updateReferences();
            if (!this.db) {
                console.warn('Firestore not available for notifications listener');
                return () => {}; // Return empty unsubscribe function
            }
            return this.db.collection('notifications')
                .where('workerId', '==', workerId)
                .orderBy('createdAt', 'desc')
                .limit(10)
                .onSnapshot((snapshot) => {
                    const notifications = snapshot.docs.map(doc => ({
                        id: doc.id,
                        ...doc.data()
                    }));
                    callback(notifications);
                });
        } catch (error) {
            console.error('Error setting up notifications listener:', error);
            return () => {};
        }
    }

    // Listen to issues in a ward
    onWardIssues(ward, callback) {
        try {
            this.updateReferences();
            if (!this.db) {
                console.warn('Firestore not available for ward issues listener');
                return () => {}; // Return empty unsubscribe function
            }
            return this.db.collection('issues')
                .where('ward', '==', ward)
                .orderBy('createdAt', 'desc')
                .limit(50)
                .onSnapshot((snapshot) => {
                    const issues = snapshot.docs.map(doc => ({
                        id: doc.id,
                        ...doc.data()
                    }));
                    callback(issues);
                });
        } catch (error) {
            console.error('Error setting up ward issues listener:', error);
            return () => {};
        }
    }

    // Listen to user profile updates
    onUserChange(userId, callback) {
        try {
            this.updateReferences();
            if (!this.db) {
                console.warn('Firestore not available for user listener');
                return () => {}; // Return empty unsubscribe function
            }
            return this.db.collection('users').doc(userId).onSnapshot((doc) => {
                if (doc.exists) {
                    callback({ id: doc.id, ...doc.data() });
                }
            });
        } catch (error) {
            console.error('Error setting up user listener:', error);
            return () => {};
        }
    }

    // Worker Approval System
    async getPendingWorkers() {
        try {
            this.updateReferences();
            if (!this.db) {
                console.warn('❌ Firestore not available');
                return [];
            }
            
            console.log('🔍 Querying pending workers from Firestore...');
            
            // Simple query first (without orderBy to avoid index issues)
            const snapshot = await this.db.collection('users')
                .where('userType', '==', 'worker')
                .where('approvalStatus', '==', 'pending')
                .get();
            
            console.log('✅ Query successful, found', snapshot.docs.length, 'pending workers');
            
            // Sort manually by createdAt
            const workers = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
            
            // Sort by createdAt descending
            workers.sort((a, b) => {
                const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
                const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
                return dateB - dateA;
            });
            
            return workers;
        } catch (error) {
            console.error('❌ Error getting pending workers:', error.message);
            console.error('   Full error:', error);
            return [];
        }
    }

    async getApprovedWorkers() {
        try {
            this.updateReferences();
            if (!this.db) {
                console.warn('❌ Firestore not available');
                return [];
            }
            
            console.log('🔍 Querying approved workers from Firestore...');
            
            // Simple query first (without orderBy to avoid index issues)
            const snapshot = await this.db.collection('users')
                .where('userType', '==', 'worker')
                .where('approvalStatus', '==', 'approved')
                .get();
            
            console.log('✅ Query successful, found', snapshot.docs.length, 'approved workers');
            
            // Sort manually by createdAt
            const workers = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
            
            // Sort by createdAt descending
            workers.sort((a, b) => {
                const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
                const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
                return dateB - dateA;
            });
            
            return workers;
        } catch (error) {
            console.error('❌ Error getting approved workers:', error.message);
            console.error('   Full error:', error);
            return [];
        }
    }

    async approveWorker(userId) {
        try {
            this.updateReferences();
            if (!this.db) return false;
            await this.db.collection('users').doc(userId).update({
                approvalStatus: 'approved',
                approvalDate: new Date()
            });
            return true;
        } catch (error) {
            console.error('Error approving worker:', error);
            return false;
        }
    }

    async rejectWorker(userId) {
        try {
            this.updateReferences();
            if (!this.db) return false;
            await this.db.collection('users').doc(userId).update({
                approvalStatus: 'rejected',
                rejectionDate: new Date()
            });
            return true;
        } catch (error) {
            console.error('Error rejecting worker:', error);
            return false;
        }
    }

    // Blood Donation Methods
    async saveBloodRequest(bloodData) {
        try {
            this.updateReferences();
            if (!this.db) {
                throw new Error('Firestore database is not initialized');
            }

            const timestamp = new Date();
            const docRef = await this.db.collection('bloodRequests').add({
                ...bloodData,
                createdAt: timestamp,
                updatedAt: timestamp,
                status: 'active',
                responses: [],
                userId: bloodData.userId,
                userName: bloodData.userName,
                userEmail: bloodData.userEmail,
                userPhone: bloodData.userPhone
            });

            console.log('✅ Blood request saved successfully:', docRef.id);
            return docRef.id;
        } catch (error) {
            console.error('Error saving blood request:', error);
            throw error;
        }
    }

    async getBloodRequests(filters = {}) {
        try {
            this.updateReferences();
            if (!this.db) {
                console.warn('❌ Firestore not available');
                return [];
            }

            console.log('🔍 Querying blood requests...');

            // Simple query without orderBy to avoid composite index issues
            let query = this.db.collection('bloodRequests')
                .where('status', '==', 'active');

            if (filters.bloodType) {
                query = query.where('bloodType', '==', filters.bloodType);
            }

            if (filters.ward) {
                query = query.where('bloodWard', '==', filters.ward);
            }

            const snapshot = await query.get();
            console.log('✅ Query successful, found', snapshot.docs.length, 'blood requests');

            // Sort manually by createdAt
            const requests = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));

            // Sort by createdAt descending
            requests.sort((a, b) => {
                const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
                const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
                return dateB - dateA;
            });

            return requests;
        } catch (error) {
            console.error('❌ Error getting blood requests:', error.message);
            console.error('   Full error:', error);
            return [];
        }
    }

    async getBloodRequestById(requestId) {
        try {
            this.updateReferences();
            if (!this.db) {
                console.warn('Firestore not available');
                return null;
            }

            const doc = await this.db.collection('bloodRequests').doc(requestId).get();
            if (doc.exists) {
                return { id: doc.id, ...doc.data() };
            }
            return null;
        } catch (error) {
            console.error('Error getting blood request:', error);
            return null;
        }
    }

    async respondToBloodRequest(requestId, response) {
        try {
            this.updateReferences();
            if (!this.db) {
                throw new Error('Firestore database is not initialized');
            }

            const timestamp = new Date();
            await this.db.collection('bloodRequests').doc(requestId).update({
                responses: firebase.firestore.FieldValue.arrayUnion({
                    ...response,
                    respondedAt: timestamp
                })
            });

            console.log('✅ Response added to blood request:', requestId);
            return true;
        } catch (error) {
            console.error('Error responding to blood request:', error);
            return false;
        }
    }

    async closeBloodRequest(requestId) {
        try {
            this.updateReferences();
            if (!this.db) {
                throw new Error('Firestore database is not initialized');
            }

            await this.db.collection('bloodRequests').doc(requestId).update({
                status: 'closed',
                closedAt: new Date()
            });

            console.log('✅ Blood request closed:', requestId);
            return true;
        } catch (error) {
            console.error('Error closing blood request:', error);
            return false;
        }
    }
}

// Create global instance - with deferred initialization
console.log('🔍 firebase-service.js executing');
console.log('  typeof firebase:', typeof firebase);
console.log('  typeof window.firebaseReady:', typeof window.firebaseReady);
console.log('  typeof window.db:', typeof window.db);
console.log('  typeof window.storage:', typeof window.storage);

function createFirebaseService() {
    try {
        console.log('📍 createFirebaseService() called');
        
        // Check if Firebase is ready globally
        if (!window.firebaseReady) {
            console.warn('⚠️ Firebase not yet ready (window.firebaseReady = false)');
        }
        
        console.log('   - typeof window.db:', typeof window.db);
        console.log('   - typeof window.storage:', typeof window.storage);
        
        if (typeof window.db === 'undefined') {
            console.error('❌ Cannot create firebaseService - window.db is not defined');
            return false;
        }
        
        if (typeof window.storage === 'undefined') {
            console.error('❌ Cannot create firebaseService - window.storage is not defined');
            return false;
        }
        
        window.firebaseService = new FirebaseService();
        
        if (window.firebaseService && window.firebaseService.db) {
            console.log('✅ firebaseService successfully created and assigned to window');
            console.log('✅ firebaseService.db present:', !!window.firebaseService.db);
            console.log('✅ firebaseService.storage present:', !!window.firebaseService.storage);
            console.log('🎉 FirebaseService is now fully operational');
            window.firebaseServiceReady = true;
            return true;
        } else {
            console.error('❌ firebaseService created but is missing db reference');
            return false;
        }
    } catch (error) {
        console.error('❌ Critical error creating firebaseService:', error);
        console.error('Error stack:', error.stack);
        return false;
    }
}

// Try to create immediately
console.log('⏳ Attempting to create firebaseService...');
let created = createFirebaseService();

// If it failed, set up aggressive retries
if (!created) {
    console.warn('⚠️ Initial firebaseService creation failed - Firebase not ready yet');
    console.warn('Setting up aggressive retry mechanism (100ms intervals, 50 attempts = 5 seconds)');
    
    let retryCount = 0;
    const maxRetries = 50; // 50 * 100ms = 5 seconds
    const retryInterval = setInterval(() => {
        retryCount++;
        console.log(`🔄 [Retry ${retryCount}/50] Checking Firebase services...`);
        console.log(`   - window.db available: ${typeof window.db !== 'undefined'}`);
        console.log(`   - window.storage available: ${typeof window.storage !== 'undefined'}`);
        
        // Try to create firebaseService
        if (createFirebaseService()) {
            // Success!
            clearInterval(retryInterval);
            console.log('✅ firebaseService ready after retry ' + retryCount);
        } else if (retryCount >= maxRetries) {
            // Failed after max retries
            clearInterval(retryInterval);
            console.error('❌ CRITICAL: Failed to create firebaseService after ' + maxRetries + ' retries (5 seconds)');
            console.error('Final diagnostic state:');
            console.error('  - window.firebaseReady:', window.firebaseReady);
            console.error('  - window.db type:', typeof window.db);
            console.error('  - window.storage type:', typeof window.storage);
            console.error('  - window.auth type:', typeof window.auth);
            console.error('Firebase SDK may have failed to load from CDN. Check network tab in dev tools.');
        }
    }, 100);
} else {
    console.log('✅ firebaseService created immediately on first attempt');
}

// Make the function globally accessible
window.createFirebaseService = createFirebaseService;
