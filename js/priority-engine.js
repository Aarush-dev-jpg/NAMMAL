// Smart Priority Scoring Engine
class PriorityEngine {
    constructor() {
        this.weights = {
            reportCount: 25,    // Number of similar reports
            upvotes: 20,        // Community upvotes
            urgency: 30,        // Urgency tag (high=30, medium=15, low=5)
            recency: 15,        // How old the issue is
            category: 10        // Category priority
        };
    }

    /**
     * Calculate priority score for an issue
     * Returns 0-100 score
     */
    calculateScore(issue) {
        let score = 0;

        // 1. Report Count Score (0-25)
        const reportScore = Math.min(issue.reportCount || 1, 10) * 2.5;
        score += reportScore;

        // 2. Upvotes Score (0-20)
        const upvoteScore = Math.min((issue.upvotes || 0) * 2, 20);
        score += upvoteScore;

        // 3. Urgency Score (0-30)
        let urgencyScore = 0;
        switch(issue.urgency) {
            case 'high': urgencyScore = 30; break;
            case 'medium': urgencyScore = 15; break;
            case 'low': urgencyScore = 5; break;
            default: urgencyScore = 10;
        }
        score += urgencyScore;

        // 4. Recency Score (0-15) - older = higher priority
        const ageInDays = this.getDaysSinceCreated(issue.createdAt);
        const recencyScore = Math.min((ageInDays / 7) * 15, 15);
        score += recencyScore;

        // 5. Category Priority (0-10)
        const categoryScore = this.getCategoryPriority(issue.category);
        score += categoryScore;

        return Math.round(Math.min(score, 100));
    }

    getDaysSinceCreated(createdAt) {
        if (!createdAt) return 0;
        
        // Handle both Firebase Timestamp objects and JavaScript Date objects
        let created;
        if (createdAt.seconds) {
            // Firestore Timestamp format
            created = new Date(createdAt.seconds * 1000);
        } else if (createdAt instanceof Date) {
            // JavaScript Date object
            created = createdAt;
        } else if (typeof createdAt === 'string') {
            // ISO string format
            created = new Date(createdAt);
        } else {
            return 0;
        }
        
        const now = new Date();
        const diffTime = Math.abs(now - created);
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        return Math.max(0, diffDays);
    }

    getCategoryPriority(category) {
        const priorities = {
            'water': 10,
            'health': 10,
            'electricity': 8,
            'road': 7,
            'waste': 6,
            'other': 5
        };
        return priorities[category] || 5;
    }

    /**
     * Get priority level based on score
     */
    getPriorityLevel(score) {
        if (score >= 70) return 'high';
        if (score >= 40) return 'medium';
        return 'low';
    }

    /**
     * Get priority badge emoji
     */
    getPriorityEmoji(level) {
        const emojis = {
            'high': '🔴',
            'medium': '🟡',
            'low': '🟢'
        };
        return emojis[level] || '⚪';
    }

    /**
     * Sort issues by priority
     */
    sortByPriority(issues) {
        return issues
            .map(issue => ({
                ...issue,
                priorityScore: this.calculateScore(issue),
                priorityLevel: this.getPriorityLevel(this.calculateScore(issue))
            }))
            .sort((a, b) => b.priorityScore - a.priorityScore);
    }

    /**
     * Get high priority issues (>= 70 score)
     */
    getHighPriorityIssues(issues) {
        const sorted = this.sortByPriority(issues);
        return sorted.filter(i => i.priorityScore >= 70);
    }
}

// Create global instance
const priorityEngine = new PriorityEngine();
