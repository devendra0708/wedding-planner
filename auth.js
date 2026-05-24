/* ═══════════════════════════════════════════════════════════
   WEDDING PLANNER — Authentication
   ═══════════════════════════════════════════════════════════ */

'use strict';

// ─── DOM refs ─────────────────────────────────────────────────────────────────
const authOverlay   = document.getElementById('authOverlay');
const appLoader     = document.getElementById('appLoader');
const authError     = document.getElementById('authError');
const authEmailInp  = document.getElementById('authEmail');
const authPassInp   = document.getElementById('authPassword');
const authNameInp   = document.getElementById('authName');
const authNameGroup = document.getElementById('authNameGroup');
const authSubmitBtn = document.getElementById('authSubmitBtn');
const authSubmitLbl = document.getElementById('authSubmitLbl');
const tabSignIn     = document.getElementById('tabSignIn');
const tabSignUp     = document.getElementById('tabSignUp');

let authMode = 'signin'; // 'signin' | 'signup'

// ─── Expose state reference for localStorage stub ────────────────────────────
window._state = state;

// ─── Guest mode flag ──────────────────────────────────────────────────────────
window.IS_GUEST = false;

// ─── Guest prompt modal ───────────────────────────────────────────────────────
window.showGuestPrompt = function () {
  document.getElementById('guestPromptModal').classList.add('open');
};

document.getElementById('closeGuestPrompt').addEventListener('click',  () => {
  document.getElementById('guestPromptModal').classList.remove('open');
});
document.getElementById('cancelGuestPrompt').addEventListener('click', () => {
  document.getElementById('guestPromptModal').classList.remove('open');
});

function returnToAuthFromGuest() {
  document.getElementById('guestPromptModal').classList.remove('open');
  document.getElementById('guestModeBanner').style.display = 'none';
  IS_GUEST = false;
  authOverlay.classList.remove('hidden');
  authOverlay.classList.add('open');
}

document.getElementById('guestPromptSignIn').addEventListener('click',  returnToAuthFromGuest);
document.getElementById('guestBannerSignIn').addEventListener('click', (e) => {
  e.preventDefault();
  returnToAuthFromGuest();
});

// ═══════════════════════════════════════════════════════════════════════════════
//  LOCAL MODE  — skip auth, load from localStorage
// ═══════════════════════════════════════════════════════════════════════════════
if (!FIREBASE_CONFIGURED) {
  // Show local-mode banner
  const banner = document.getElementById('localModeBanner');
  if (banner) banner.style.display = 'block';

  // Update header badge to "Local Mode"
  const avatar   = document.getElementById('userAvatar');
  const userName = document.getElementById('userName');
  if (avatar)   avatar.textContent  = '💾';
  if (userName) userName.textContent = 'Local Mode';

  // Hide logout button — nothing to sign out of
  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) logoutBtn.style.display = 'none';

  // Boot the app immediately (auth overlay stays hidden by default)
  loadUserData(state).then(() => {
    if (!state.budgetItems.length && !state.guests.length) seedData();
    hideLoader();
    renderAll();
  });

} else {
  // ═══════════════════════════════════════════════════════════════════════════
  //  FIREBASE MODE
  // ═══════════════════════════════════════════════════════════════════════════

  // ─── Skip login / Guest mode ─────────────────────────────────────────────────
  document.getElementById('skipLoginBtn').addEventListener('click', (e) => {
    e.preventDefault();
    IS_GUEST = true;

    // Load sample data for guest browsing
    seedData();

    // Show guest banner, fade out auth overlay
    document.getElementById('guestModeBanner').style.display = 'block';
    authOverlay.classList.add('hidden');
    setTimeout(() => { authOverlay.classList.remove('open', 'hidden'); }, 400);

    // Update header badge
    const avatar   = document.getElementById('userAvatar');
    const userName = document.getElementById('userName');
    if (avatar)   avatar.textContent  = '👤';
    if (userName) userName.textContent = 'Guest';

    // Change logout button to "Sign In"
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
      logoutBtn.textContent = 'Sign In';
      logoutBtn.onclick = (ev) => { ev.preventDefault(); returnToAuthFromGuest(); };
    }

    hideLoader();
    renderAll();
  });

  // ─── Tab toggle ─────────────────────────────────────────────────────────────
  tabSignIn.addEventListener('click', () => setAuthMode('signin'));
  tabSignUp.addEventListener('click', () => setAuthMode('signup'));

  function setAuthMode(mode) {
    authMode = mode;
    tabSignIn.classList.toggle('active', mode === 'signin');
    tabSignUp.classList.toggle('active', mode === 'signup');
    authNameGroup.style.display = mode === 'signup' ? 'block' : 'none';
    authSubmitLbl.textContent   = mode === 'signin' ? 'Sign In' : 'Create Account';
    clearAuthError();
  }

  // ─── Error helpers ──────────────────────────────────────────────────────────
  function showAuthError(msg) {
    authError.textContent = msg;
    authError.classList.add('show');
  }

  function clearAuthError() {
    authError.classList.remove('show');
  }

  function setAuthLoading(loading) {
    authSubmitBtn.disabled = loading;
    authSubmitLbl.innerHTML = loading
      ? '<span class="btn-spinner"></span> Please wait...'
      : (authMode === 'signin' ? 'Sign In' : 'Create Account');
  }

  function friendlyError(code) {
    const map = {
      'auth/user-not-found':             'No account found with this email.',
      'auth/wrong-password':             'Incorrect password. Please try again.',
      'auth/invalid-credential':         'Incorrect email or password.',
      'auth/email-already-in-use':       'An account with this email already exists.',
      'auth/weak-password':              'Password must be at least 6 characters.',
      'auth/invalid-email':              'Please enter a valid email address.',
      'auth/too-many-requests':          'Too many attempts. Please try again later.',
      'auth/popup-closed-by-user':       'Google sign-in was cancelled. Please try again.',
      'auth/cancelled-popup-request':    'Google sign-in was cancelled. Please try again.',
      'auth/popup-blocked':              'Popup was blocked by the browser. Please allow popups or try again.',
      'auth/network-request-failed':     'Network error. Check your connection.',
      'auth/invalid-api-key':            'Firebase is not configured. See SETUP.md.',
      'auth/configuration-not-found':    'Email/Password sign-in is not enabled. Go to Firebase Console → Authentication → Sign-in method → Enable Email/Password.',
      'auth/operation-not-allowed':      'This sign-in method is disabled. Enable it in Firebase Console → Authentication → Sign-in method.',
    };
    return map[code] || `Error (${code}): Something went wrong. Please try again.`;
  }

  // ─── Email / Password submit ─────────────────────────────────────────────────
  authSubmitBtn.addEventListener('click', async () => {
    const email    = authEmailInp.value.trim();
    const password = authPassInp.value;
    const name     = authNameInp ? authNameInp.value.trim() : '';

    clearAuthError();

    if (!email || !password) {
      showAuthError('Please enter your email and password.');
      return;
    }
    if (authMode === 'signup' && !name) {
      showAuthError('Please enter your name.');
      return;
    }

    setAuthLoading(true);
    try {
      if (authMode === 'signup') {
        const cred = await fbAuth.createUserWithEmailAndPassword(email, password);
        // Update profile after creation, then re-read user for badge
        await cred.user.updateProfile({ displayName: name });
        await cred.user.reload();
        // onAuthStateChanged will fire and boot the app
      } else {
        await fbAuth.signInWithEmailAndPassword(email, password);
      }
    } catch (err) {
      showAuthError(friendlyError(err.code));
      setAuthLoading(false);
    }
  });

  // Allow Enter key to submit
  [authEmailInp, authPassInp, authNameInp].forEach(el => {
    if (el) el.addEventListener('keydown', e => { if (e.key === 'Enter') authSubmitBtn.click(); });
  });

  // ─── Google Sign-In (redirect — more reliable than popup for repeat sign-ins) ─
  document.getElementById('authGoogleBtn').addEventListener('click', () => {
    clearAuthError();
    document.getElementById('authGoogleBtn').disabled = true;
    document.getElementById('authGoogleBtn').innerHTML =
      '<span class="btn-spinner" style="border-color:rgba(0,0,0,.2);border-top-color:#c9748a"></span> Redirecting...';
    const provider = new firebase.auth.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    fbAuth.signInWithRedirect(provider);
  });

  // ─── Handle Google redirect result on page load ───────────────────────────────
  fbAuth.getRedirectResult().catch(err => {
    if (err && err.code) showAuthError(friendlyError(err.code));
  });

  // ─── Logout ──────────────────────────────────────────────────────────────────
  document.getElementById('logoutBtn').addEventListener('click', async () => {
    if (!confirm('Sign out of Wedding Planner?')) return;
    await fbAuth.signOut();
  });

  // ─── Show / hide app ─────────────────────────────────────────────────────────
  function showApp() {
    authOverlay.classList.add('hidden');
    setTimeout(() => { authOverlay.classList.remove('open', 'hidden'); }, 400);
  }

  function showAuthScreen() {
    authOverlay.classList.remove('hidden');
    authOverlay.classList.add('open');
    appLoader.classList.add('hidden');
    setTimeout(() => { appLoader.style.display = 'none'; }, 300);
  }

  // ─── Update header user badge ────────────────────────────────────────────────
  function updateUserBadge(user) {
    const avatar   = document.getElementById('userAvatar');
    const userName = document.getElementById('userName');
    const name     = user.displayName || user.email.split('@')[0];
    const initials = name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();

    if (user.photoURL) {
      avatar.innerHTML = `<img src="${user.photoURL}" style="width:100%;height:100%;border-radius:50%;object-fit:cover" alt="${initials}" />`;
    } else {
      avatar.textContent = initials;
    }
    userName.textContent = name;
  }

  // ─── Auth state listener ─────────────────────────────────────────────────────
  fbAuth.onAuthStateChanged(async user => {
    if (user) {
      updateUserBadge(user);
      try {
        await loadUserData(state);
      } catch (e) {
        console.warn('Firestore load error:', e);
      }
      if (!state.budgetItems.length && !state.guests.length) seedData();
      showApp();
      hideLoader();
      renderAll();
    } else {
      state.settings    = { weddingDate: '', coupleNames: '', venue: '', totalBudget: 0 };
      state.budgetItems = [];
      state.guests      = [];
      state.vendors     = [];
      state.reminders   = [];
      showAuthScreen();
    }
  });
}

// ─── Shared helpers (used by both modes) ─────────────────────────────────────
function hideLoader() {
  appLoader.classList.add('hidden');
  setTimeout(() => { appLoader.style.display = 'none'; }, 300);
}
