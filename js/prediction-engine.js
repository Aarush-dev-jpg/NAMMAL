// Predict & Prevent System
class PredictionEngine {
    constructor() {
        this.detectionThreshold = 3; // Minimum reports to detect pattern
        this.timeWindow = 7; // Days to consider for pattern
    }

    /**
     * Detect repeated issues in the same location
     */
    async detectRepeatedIssues(issues) {
        const patterns = {};

        // Group by ward and category
        issues.forEach(issue => {
            const key = `${issue.ward}__${issue.category}`;
            if (!patterns[key]) {
                patterns[key] = [];
            }
            patterns[key].push(issue);
        });

        // Find patterns with >= 3 reports
        const predictions = [];
        for (const [key, issueGroup] of Object.entries(patterns)) {
            if (issueGroup.length >= this.detectionThreshold) {
                const [ward, category] = key.split('__');
                predictions.push({
                    type: 'repeated',
                    ward,
                    category,
                    count: issueGroup.length,
                    severity: this.calculateSeverity(issueGroup),
                    message: `${issueGroup.length} reports of ${this.getCategoryName(category)} in ${ward}`,
                    issues: issueGroup
                });
            }
        }

        return predictions;
    }

    /**
     * Detect escalating patterns
     * If issue count increases over time
     */
    detectEscalatingPatterns(issues) {
        const patterns = {};
        const now = new Date();

        // Group by ward and category with time tracking
        issues.forEach(issue => {
            const key = `${issue.ward}__${issue.category}`;
            if (!patterns[key]) {
                patterns[key] = {
                    week1: 0,
                    week2: 0,
                    week3: 0
                };
            }

            const issueDate = new Date(issue.createdAt.seconds * 1000);
            const daysAgo = Math.floor((now - issueDate) / (1000 * 60 * 60 * 24));

            if (daysAgo <= 7) patterns[key].week1++;
            else if (daysAgo <= 14) patterns[key].week2++;
            else if (daysAgo <= 21) patterns[key].week3++;
        });

        // Find escalating patterns
        const escalations = [];
        for (const [key, counts] of Object.entries(patterns)) {
            if (counts.week1 > counts.week2 && counts.week2 > counts.week3 && counts.week1 >= 2) {
                const [ward, category] = key.split('__');
                escalations.push({
                    type: 'escalating',
                    ward,
                    category,
                    trend: 'increasing',
                    message: `Escalating ${this.getCategoryName(category)} issues in ${ward}`,
                    severity: 'high'
                });
            }
        }

        return escalations;
    }

    /**
     * Detect similar categories that might indicate root cause
     */
    detectRelatedIssues(issues) {
        const relatedPatterns = [];
        const categoryGroups = {};

        // Group by category and ward
        issues.forEach(issue => {
            const key = issue.ward;
            if (!categoryGroups[key]) {
                categoryGroups[key] = {};
            }
            if (!categoryGroups[key][issue.category]) {
                categoryGroups[key][issue.category] = [];
            }
            categoryGroups[key][issue.category].push(issue);
        });

        // Find wards with multiple issue types
        for (const [ward, categories] of Object.entries(categoryGroups)) {
            const categoryCount = Object.keys(categories).length;
            if (categoryCount >= 2) {
                const totalIssues = Object.values(categories).reduce((sum, arr) => sum + arr.length, 0);
                if (totalIssues >= 5) {
                    relatedPatterns.push({
                        type: 'multi-category',
                        ward,
                        categories: Object.keys(categories),
                        count: totalIssues,
                        severity: 'medium',
                        message: `Multiple types of issues reported in ${ward} - may indicate infrastructure problem`
                    });
                }
            }
        }

        return relatedPatterns;
    }

    /**
     * Calculate severity based on issue characteristics
     */
    calculateSeverity(issueGroup) {
        if (!issueGroup || issueGroup.length === 0) return 'low';

        const highUrgencyCount = issueGroup.filter(i => i.urgency === 'high').length;
        const avgUpvotes = issueGroup.reduce((sum, i) => sum + (i.upvotes || 0), 0) / issueGroup.length;

        if (highUrgencyCount >= issueGroup.length * 0.6 || avgUpvotes >= 5) {
            return 'high';
        }
        if (highUrgencyCount >= issueGroup.length * 0.3 || avgUpvotes >= 2) {
            return 'medium';
        }
        return 'low';
    }

    /**
     * Get human-readable category name
     */
    getCategoryName(category) {
        const names = {
            'water': 'Water Issues',
            'waste': 'Waste Management',
            'road': 'Road Damage',
            'electricity': 'Electricity Issues',
            'health': 'Health & Sanitation',
            'other': 'Other Issues'
        };
        return names[category] || category;
    }

    /**
     * Generate prediction alerts
     */
    async generatePredictions(issues) {
        const predictions = [];

        // Check for repeated issues
        const repeated = await this.detectRepeatedIssues(issues);
        predictions.push(...repeated);

        // Check for escalating patterns
        const escalating = this.detectEscalatingPatterns(issues);
        predictions.push(...escalating);

        // Check for related issues
        const related = this.detectRelatedIssues(issues);
        predictions.push(...related);

        return predictions;
    }

    /**
     * Get risk warning message
     */
    getRiskMessage(prediction) {
        switch(prediction.type) {
            case 'repeated':
                return `⚠️ Possible ${prediction.category.toUpperCase()} System Failure in ${prediction.ward} - ${prediction.count} reports detected`;
            case 'escalating':
                return `📈 ${prediction.category.toUpperCase()} issues escalating in ${prediction.ward}`;
            case 'multi-category':
                return `🚨 Infrastructure risk in ${prediction.ward} - Multiple problem types detected`;
            default:
                return prediction.message;
        }
    }
}

// Create global instance
const predictionEngine = new PredictionEngine();
