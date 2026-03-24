# 🔥 Firebase Setup Guide for Nammal 2.0

## Quick Start (5 minutes)

### 1. Create Firebase Project

```
Go to: https://console.firebase.google.com
Click: "Create Project" or "Add Project"
Name: "Nammal" (or any name)
Select: "Enable Google Analytics" (optional)
Create Project
```

**Wait for project to create** (~2 minutes)

---

### 2. Set Up Firestore Database

**Path**: Firebase Console → Firestore Database

```
Click: "Create Database"
Security Rules: Choose "Start in test mode"
Location: Choose your region (default is fine)
Enable
```

---

### 3. Set Up Cloud Storage

**Path**: Firebase Console → Storage

```
Click: "Get Started"
Security Rules: Choose "Start in test mode"
Location: Select your region
Done
```

---

### 4. Enable Authentication (Optional)

**Path**: Firebase Console → Authentication

```
Click: "Get started"
Sign-in method: Click "Anonymous"
Enable toggle: ON
Save
```

---

### 5. Get Your Config

**Path**: Firebase Console → Project Settings (⚙️ top left)

**Go to**: "Your apps" section
- Look for "Nammal" (or your app name)
- If not there, click "Add app" → Web

**Copy the config**:
```javascript
const firebaseConfig = {
  apiKey: "AIzaSyD...",
  authDomain: "nammal-xxx.firebaseapp.com",
  projectId: "nammal-xxx",
  storageBucket: "nammal-xxx.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abcd..."
};
```

---

### 6. Update Your App

**File**: `js/config.js`

Replace the config object with your actual credentials:

```javascript
const firebaseConfig = {
    apiKey: "YOUR_API_KEY",
    authDomain: "your-project.firebaseapp.com",
    projectId: "your-project",
    storageBucket: "your-project.appspot.com",
    messagingSenderId: "YOUR_ID",
    appId: "YOUR_APP_ID"
};
```

---

### 7. Set Firestore Security Rules

**Path**: Firebase Console → Firestore → Rules

**Clear the default and paste**:
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /issues/{document=**} {
      allow read: if true;
      allow create: if true;
      allow update, delete: if true;
    }
    match /users/{document=**} {
      allow read: if true;
      allow write: if true;
    }
  }
}
```

**Click**: Publish

⚠️ **Warning**: These rules allow anyone to read/write. For production, add authentication checks.

---

### 8. Set Cloud Storage Security Rules

**Path**: Firebase Console → Storage → Rules

**Clear and paste**:
```javascript
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /{allPaths=**} {
      allow read, write: if true;
    }
  }
}
```

**Click**: Publish

⚠️ **Warning**: Test mode rules only.

---

## ✅ That's it! Your Firebase is ready.

Now just:
1. Open `index.html` in your browser
2. Start reporting issues
3. Watch the magic happen! ✨

---

## 🧪 Test It Out

### Create a test issue:

1. Open app → Click "Report"
2. Fill in:
   - Title: "Test Pothole"
   - Description: "Test issue for checking Firebase"
   - Category: "Road"
   - Urgency: "High"
   - Ward: "Ward 5"
3. Click "Submit"
4. **Check Firebase Console → Firestore** → You should see a new `issues` document!

### Verify it works:

- **Firestore**: Should show your issue in the `issues` collection
- **App**: Go to Home → You should see your issue listed

---

## 🚨 Troubleshooting

### "Firebase not initialized" error
- ✓ Check Firebase config is correct in `js/config.js`
- ✓ Verify API key is valid
- ✓ Check Firebase project status

### Issues don't appear
- ✓ Check Firestore access (test mode should allow all)
- ✓ Check browser console for errors (F12)
- ✓ Verify collection name is "issues" (case-sensitive)

### Images not uploading
- ✓ Check Storage rules are published
- ✓ Check file size < 5MB
- ✓ Check Storage bucket exists

### Changes not reflecting
- ✓ Refresh browser (Ctrl+R)
- ✓ Clear browser cache
- ✓ Check Firebase Console for actual data

---

## 🌐 Deploy to Web (Optional)

### Using Firebase Hosting:

```bash
# Install tools
npm install -g firebase-tools

# Login
firebase login

# Initialize
firebase init hosting

# Build
npm run build

# Deploy
firebase deploy
```

Your app will be live at: `https://your-project.web.app`

---

## 📊 Database Collections

After setup, you'll see these collections:
- `issues` - All reported issues
- `users` - User profiles & scores

---

## 💪 You're Ready!

Go build something amazing for your community! 🚀

For questions, check:
- Firebase docs: https://firebase.google.com/docs
- Nammal README: `README.md`
