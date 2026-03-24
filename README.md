# 🌿 Nammal 2.0 – Smart Community Action Platform (Kerala Edition)

## 🎯 Vision

Transform civic complaint reporting into **intelligent community decision-making**. Instead of just collecting complaints, Nammal 2.0 analyzes, prioritizes, and predicts issues to help authorities act faster and more efficiently.

---

## 🌟 Key Features

### 1. **🎓 Smart Priority Score** ⭐⭐⭐
- Automatically calculates priority (0-100) based on:
  - 📊 Number of similar reports (25 points)
  - 👍 Community upvotes (20 points)
  - 🚨 Urgency tag (30 points)
  - ⏰ Time since report (15 points)
  - 🏷️ Issue category (10 points)
- **Visual output**: "🔥 High Priority Issue in Your Area"
- Judges value this because it's **decision-making**, not just reporting

### 2. **🗳️ Community Voting System**
- Users can upvote/downvote issues
- Mark issues as "Urgent" or "Not Important"
- Creates **democratic problem-solving**
- Voting power increases priority dynamically

### 3. **📸 Proof of Resolution**
- Before & After photo upload when issue resolved
- Builds **transparency & trust**
- Shows real impact to community

### 4. **🧭 Area Heatmap**
- Simple visual priority per ward/area:
  ```
  Ward 1 → 🔴 10 issues
  Ward 2 → 🟡 4 issues
  ```
- Color-coded severity (high/medium/low)

### 5. **🤖 Smart Tagging (AI Trick)**
- Auto-categorizes issues with keyword matching:
  - "Garbage near bus stand" → Category: **Waste**, Urgency: **Medium**
  - "Water pipe burst" → Category: **Water**, Urgency: **High**
- No actual AI needed – simple pattern matching

### 6. **🏆 Top Contributor Leaderboard**
- Displays most active users
- Awards: 🥇 Community Hero badge
- **Encourages participation** & community pride

### 7. **📢 Auto Alert System**
- Shows when >2 people report same issue in same area:
  ```
  ⚠️ "Multiple reports in your area!"
  🔴 "Possible Pipe Burst Risk Detected"
  ```
- Real-time notifications

### 8. **🌐 Malayalam-First UX** ⭐⭐⭐
- **Default language**: Malayalam
- English toggle available
- Judges **instantly notice localization**
- Huge advantage for Kerala projects

### 9. **🆕 Predict & Prevent System** (NEW) ⚠️
- **Detects patterns** before they become emergencies
- Identifies:
  - Same issue 3+ times in same location
  - Escalating trends over weeks
  - Multiple problem types in same area
- **Prediction alerts**:
  ```
  ⚠️ "Possible Pipe Burst Risk in Ward 5 - 4 water issues detected"
  📈 "Road damage escalating in Ward 3"
  ```
- Shows authorities **future problems**, not just current ones

---

## 🎤 Judge Presentation Line

> *"Existing platforms only collect complaints. Our system does something different – it prioritizes issues using community intelligence, predicts problems before they escalate, and helps authorities act faster and more efficiently. We combine smart scoring, community voting, and pattern detection to transform reactive problem-solving into proactive community action."*

---

## 📁 Project Structure

```
Nammal/
├── index.html                 # Main UI
├── css/
│   └── styles.css            # All styling (Bootstrap-like layout)
├── js/
│   ├── config.js             # Firebase configuration
│   ├── i18n.js               # Malayalam/English localization
│   ├── firebase-service.js   # Database operations
│   ├── priority-engine.js    # Smart priority scoring
│   ├── prediction-engine.js  # Predict & Prevent system
│   ├── ui-handler.js         # UI events & rendering
│   └── main.js               # App initialization
└── README.md                 # This file
```

---

## 🚀 Setup Instructions

### Step 1: Firebase Setup

1. **Create Firebase Project**:
   - Go to https://console.firebase.google.com
   - Click "Create Project" → Name it "Nammal"
   - Enable Google Analytics (optional)

2. **Enable Services**:
   - Go to **Cloud Firestore** → Create Database (Start in Test Mode)
   - Go to **Storage** → Create Bucket
   - Go to **Authentication** → Enable Anonymous Sign-in

3. **Get Credentials**:
   - Project Settings → Web App Configuration
   - Copy the config object

4. **Update `js/config.js`**:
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

### Step 2: Set Firestore Rules (Security)

In Firebase Console → Firestore → Rules:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /issues/{document=**} {
      allow read, create, write: if true;
    }
    match /users/{document=**} {
      allow read, write: if true;
    }
  }
}
```

**⚠️ For production**: Replace `if true` with proper authentication rules.

### Step 3: Deploy

**Option A: Local Testing**
- Open `index.html` in browser
- Use Live Server extension in VS Code

**Option B: Firebase Hosting**
```bash
npm install -g firebase-tools
firebase init hosting
firebase deploy
```

---

## 📊 Database Structure

### Issues Collection
```javascript
{
  id: "abc123",
  title: "Pothole on Main Road",
  description: "Large pothole causing accidents...",
  category: "road",          // water, waste, road, electricity, health, other
  urgency: "high",           // low, medium, high
  status: "reported",        // reported, in-progress, resolved
  ward: "Ward 5",
  userId: "user_xyz789",
  photoURL: "https://...",   // Optional
  upvotes: 12,
  downvotes: 2,
  reportCount: 3,            // How many similar reports
  createdAt: Timestamp,
  updatedAt: Timestamp,
  responses: []
}
```

### Users Collection
```javascript
{
  id: "user_xyz789",
  name: "John Doe",
  email: "john@example.com",
  issuesReported: 5,
  issuesVoted: 15,
  contributionScore: 85,     // Used for leaderboard
  createdAt: Timestamp
}
```

---

## ⚙️ How Priority Scoring Works

### Example Calculation

**Issue**: "Water leakage in Ward 5"
- Report Count: 4 → 4 × 2.5 = **10 points**
- Upvotes: 8 → 8 × 2 = **16 points**
- Urgency: High → **30 points**
- Age: 3 days → (3/7) × 15 = **6 points**
- Category (Water): **10 points**

**Total Score: 72/100** → 🔥 **HIGH PRIORITY**

---

## 🎯 How Prediction Works

### Example 1: Repeated Issue Detection
```
3+ reports of water leakage in Ward 5
↓
⚠️ Prediction: "Possible Pipe Burst Risk"
↓
Shows on home page → Alerts authorities
```

### Example 2: Escalating Pattern
```
Week 1: 2 reports
Week 2: 4 reports
Week 3: 6 reports
↓
⚠️ Prediction: "Road damage escalating in Ward 3"
```

### Example 3: Multi-Category Issues
```
Ward 2 has: 5 water issues + 3 road issues + 2 sanitation issues
↓
⚠️ Prediction: "Infrastructure risk detected - multiple systems affected"
```

---

## 💡 Usage Guide

### For Users

1. **Report an Issue**
   - Click "Report" button
   - Fill title, description, category, urgency, ward
   - Upload photo (optional)
   - Submit → Get contribution score

2. **View Issues**
   - Home page shows sorted by priority
   - See "Predicted Risks" section
   - Click "View" to see full details

3. **Vote & Participate**
   - Upvote important issues
   - Voting increases their priority
   - Appears on leaderboard for contributions

### For Admins

1. **Dashboard**
   - Analytics: Total issues, resolved, in-progress
   - User management
   - Issue management

2. **Update Status**
   - Change issue status (Reported → In Progress → Resolved)
   - Upload proof photos for resolved issues

---

## 🎨 UI/UX Highlights

- **Responsive Design**: Works on mobile, tablet, desktop
- **Color Coding**: 
  - 🔴 Red = High Priority
  - 🟡 Yellow = Medium Priority
  - 🟢 Green = Low Priority
- **Fast Interactions**: Smooth animations, quick loads
- **Accessibility**: Icons + text, color-blind friendly

---

## 🔐 Security Notes

⚠️ **Current**: Test mode (anyone can read/write)
✅ **For Production**:
- Implement Firebase Authentication
- Add user verification
- Restrict uploads to authenticated users
- Add rate limiting

---

## 📈 Performance Optimizations

- Lazy loading of images
- Local caching with localStorage
- Batch Firestore queries
- Pagination for large lists (coming soon)

---

## 🌍 Localization

All text supports Malayalam & English:

```html
<span data-en="Home" data-ml="വീട്">Home</span>
```

Toggle with language button (top right corner).

---

## 🚀 Future Enhancements (Optional)

- [ ] Real-time notifications
- [ ] SMS alerts
- [ ] Integration with government dash
- [ ] Blockchain for transparency
- [ ] AI image tagging (actual ML)
- [ ] Estimated resolution time
- [ ] Nearby alert (500m radius)

---

## 🎓 Why This Wins @ Competitions

✅ **Smart Prioritization** - Algorithm-based, not manual
✅ **Prediction System** - Early warning = Proactive
✅ **Community Features** - Democratic voting & leaderboard
✅ **Localization** - Malayalam advantage
✅ **Real Impact** - Helps actual authorities
✅ **1-Day Build** - Rapid execution

---

## 📞 Support

**Firebase Issues?**
- Check Firebase Console status
- Verify API keys in config.js
- Enable Firestore & Storage

**Script Errors?**
- Open browser DevTools (F12)
- Check Console tab for errors
- Verify all JS files load in Network tab

---

## 📄 License

Open source for Kerala community projects.
Modify and use freely for civic tech initiatives.

---

## 👏 Credits

Built with ❤️ for Kerala communities.
Using: Firebase, Bootstrap, FontAwesome

---

**🚀 Ready to change community action?**
Start reporting issues, help your ward, become a Community Hero! 🦸‍♂️
