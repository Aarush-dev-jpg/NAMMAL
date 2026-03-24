// Internationalization (i18n) Manager
class I18nManager {
    constructor() {
        this.currentLanguage = 'ml'; // Default: Malayalam
        this.translations = {
            ml: {
                'appTitle': 'നമ്മാൾ',
                'home': 'വീട്',
                'report': 'റിപ്പോർട്ട്',
                'map': 'നിരപഛേദ',
                'leaderboard': 'നേതൃത്വം',
                'admin': 'കൈയാൾ',
            },
            en: {
                'appTitle': 'NAMMAL',
                'home': 'Home',
                'report': 'Report',
                'map': 'Map',
                'leaderboard': 'Leaderboard',
                'admin': 'Admin',
            }
        };
    }

    setLanguage(lang) {
        this.currentLanguage = lang;
        localStorage.setItem('language', lang);
        this.updateUI();
    }

    get(key) {
        return this.translations[this.currentLanguage]?.[key] || key;
    }

    updateUI() {
        // Update all elements with data-en and data-ml attributes
        document.querySelectorAll('[data-en][data-ml]').forEach(element => {
            if (this.currentLanguage === 'en') {
                element.textContent = element.getAttribute('data-en');
            } else {
                element.textContent = element.getAttribute('data-ml');
            }
        });

        // Update document direction for Malayalam
        if (this.currentLanguage === 'ml') {
            document.documentElement.lang = 'ml';
            document.body.style.direction = 'ltr'; // Keep LTR for now
        } else {
            document.documentElement.lang = 'en';
            document.body.style.direction = 'ltr';
        }

        // Update app title in navbar
        const appTitle = document.getElementById('appTitle');
        if (appTitle) {
            appTitle.textContent = this.currentLanguage === 'ml' ? 'നമ്മാൾ' : 'NAMMAL';
        }

        // Update language button
        const langBtn = document.getElementById('langToggle');
        if (langBtn) {
            langBtn.textContent = this.currentLanguage === 'ml' ? '🌐 English' : '🌐 മലയാളം';
        }

        // Trigger custom event for other components to update
        window.dispatchEvent(new CustomEvent('languageChanged', { detail: { lang: this.currentLanguage } }));
    }
}

// Create global i18n instance
const i18n = new I18nManager();

// Load saved language
const savedLanguage = localStorage.getItem('language') || 'ml';
i18n.setLanguage(savedLanguage);

// Set up language toggle button
document.addEventListener('DOMContentLoaded', () => {
    const langToggle = document.getElementById('langToggle');
    if (langToggle) {
        langToggle.addEventListener('click', () => {
            const newLang = i18n.currentLanguage === 'ml' ? 'en' : 'ml';
            i18n.setLanguage(newLang);
        });
    }
});
