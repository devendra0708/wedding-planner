/* ═══════════════════════════════════════════════════════════
   FIREBASE CONFIGURATION
   ───────────────────────────────────────────────────────────
   STEP 1: Replace the placeholder values below with your real
   Firebase project config (see SETUP.md for instructions).

   Until you do, the app runs in LOCAL MODE using localStorage —
   fully functional, but data is stored only in this browser.
   ═══════════════════════════════════════════════════════════ */

   const firebaseConfig = {
    apiKey: "AIzaSyB_hsIHJv20g0cvSGm4t41yz5YiT5mb6RM",
    authDomain: "wedding-planner-dee2c.firebaseapp.com",
    projectId: "wedding-planner-dee2c",
    storageBucket: "wedding-planner-dee2c.firebasestorage.app",
    messagingSenderId: "1000590180193",
    appId: "1:1000590180193:web:bf6e5473e54ea67b4b0f20",
    measurementId: "G-VGQGDPVJZN"
  };

// ─── Detect if real credentials have been entered ────────────────────────────
window.FIREBASE_CONFIGURED = firebaseConfig.apiKey !== "YOUR_API_KEY";

// ═══════════════════════════════════════════════════════════════════════════════
//  FIREBASE MODE  (real credentials present)
// ═══════════════════════════════════════════════════════════════════════════════
if (FIREBASE_CONFIGURED) {
  firebase.initializeApp(firebaseConfig);

  window.fbAuth = firebase.auth();
  window.fbDb   = firebase.firestore();

  function userRef() {
    return fbDb.collection('users').doc(fbAuth.currentUser.uid);
  }

  window.saveItem = (collName, item) => {
    if (window.IS_GUEST) { showGuestPrompt(); return Promise.resolve(); }
    return userRef().collection(collName).doc(item.id).set(item);
  };

  window.deleteItem = (collName, id) => {
    if (window.IS_GUEST) { showGuestPrompt(); return Promise.resolve(); }
    return userRef().collection(collName).doc(id).delete();
  };

  window.saveSettingsToDb = (settings) => {
    if (window.IS_GUEST) { showGuestPrompt(); return Promise.resolve(); }
    return userRef().collection('meta').doc('settings').set(settings);
  };

  window.loadUserData = async (state) => {
    const [settingsSnap, budgetSnap, guestsSnap, vendorsSnap, remindersSnap] = await Promise.all([
      userRef().collection('meta').doc('settings').get(),
      userRef().collection('budgetItems').get(),
      userRef().collection('guests').get(),
      userRef().collection('vendors').get(),
      userRef().collection('reminders').get(),
    ]);
    if (settingsSnap.exists) Object.assign(state.settings, settingsSnap.data());
    state.budgetItems = budgetSnap.docs.map(d => d.data());
    state.guests      = guestsSnap.docs.map(d => d.data());
    state.vendors     = vendorsSnap.docs.map(d => d.data());
    state.reminders   = remindersSnap.docs.map(d => d.data());
  };

// ═══════════════════════════════════════════════════════════════════════════════
//  LOCAL MODE  (no Firebase config — use localStorage)
// ═══════════════════════════════════════════════════════════════════════════════
} else {
  const LS_KEY = 'weddingPlannerState';

  function lsSave(state) {
    localStorage.setItem(LS_KEY, JSON.stringify({
      settings:    state.settings,
      budgetItems: state.budgetItems,
      guests:      state.guests,
      vendors:     state.vendors,
      reminders:   state.reminders,
    }));
  }

  // These stubs mirror the Firebase API but write to localStorage instead
  window.saveItem = (collName, item) => {
    if (window.IS_GUEST) { showGuestPrompt(); return Promise.resolve(); }
    const arr = window._state[collName];
    const idx = arr.findIndex(x => x.id === item.id);
    if (idx !== -1) arr[idx] = item; else arr.push(item);
    lsSave(window._state);
    return Promise.resolve();
  };

  window.deleteItem = (collName, id) => {
    if (window.IS_GUEST) { showGuestPrompt(); return Promise.resolve(); }
    window._state[collName] = window._state[collName].filter(x => x.id !== id);
    lsSave(window._state);
    return Promise.resolve();
  };

  window.saveSettingsToDb = (settings) => {
    if (window.IS_GUEST) { showGuestPrompt(); return Promise.resolve(); }
    Object.assign(window._state.settings, settings);
    lsSave(window._state);
    return Promise.resolve();
  };

  window.loadUserData = (state) => {
    const saved = localStorage.getItem(LS_KEY);
    if (saved) {
      const data = JSON.parse(saved);
      Object.assign(state.settings, data.settings   || {});
      state.budgetItems = data.budgetItems || [];
      state.guests      = data.guests      || [];
      state.vendors     = data.vendors     || [];
      state.reminders   = data.reminders   || [];
    }
    return Promise.resolve();
  };
}
