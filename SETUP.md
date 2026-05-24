# Wedding Planner — Firebase Setup Guide

## Step 1: Create a Firebase Project (5 minutes)

1. Go to https://console.firebase.google.com
2. Click **Add project** → give it a name (e.g. `my-wedding-planner`)
3. Disable Google Analytics (optional) → **Create project**

## Step 2: Enable Authentication

1. In the left sidebar → **Build → Authentication → Get started**
2. Click **Sign-in method** tab
3. Enable **Email/Password** → Save
4. Enable **Google** → set your support email → Save

## Step 3: Enable Firestore Database

1. In the left sidebar → **Build → Firestore Database → Create database**
2. Select **Production mode** → choose your nearest region → **Done**

## Step 4: Register Your Web App & Get Config Keys

1. In **Project Overview** (top-left) → click **</>** (Web app icon)
2. Give the app a nickname → **Register app**
3. Copy the `firebaseConfig` object shown — it looks like:

```js
const firebaseConfig = {
  apiKey: "AIza...",
  authDomain: "my-wedding-planner.firebaseapp.com",
  projectId: "my-wedding-planner",
  storageBucket: "my-wedding-planner.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abc123"
};
```

4. Open **firebase-config.js** in this project and replace the placeholder values with your real values.
5. Also open **.firebaserc** and replace `YOUR_PROJECT_ID` with your actual project ID.

## Step 5: Deploy to Firebase Hosting (free HTTPS URL)

Open a terminal in this folder and run:

```bash
# Install Firebase CLI (once)
npm install -g firebase-tools

# Login to your Google account
firebase login

# Deploy the app
firebase deploy
```

Your app will be live at: `https://YOUR_PROJECT_ID.web.app`

## Step 6: Deploy Firestore Security Rules

The `firestore.rules` file is already configured so each user can only
access their own data. It is deployed automatically with `firebase deploy`.

---

## Local Testing (without deploying)

Just open `index.html` in a browser directly — it works locally too,
as long as you have filled in the real Firebase config keys.

Firebase Auth and Firestore work from localhost out of the box.

---

## How User Data Works

```
Firestore Database
└── users/
    └── {userId}/           ← one per logged-in user
        ├── meta/
        │   └── settings    ← wedding date, budget, etc.
        ├── budgetItems/    ← one document per budget item
        ├── guests/         ← one document per guest
        ├── vendors/        ← one document per vendor
        └── reminders/      ← one document per reminder
```

Each user's data is completely private and isolated from other users.
