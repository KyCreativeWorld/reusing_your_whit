import { useState } from 'react';

// Remembers the staff passcode for this browser tab only (cleared when the tab
// closes). Shared by the shop and rentals pages.
const SESSION_KEY = 'ryw-staff-passcode';

function read() {
  try { return sessionStorage.getItem(SESSION_KEY) || ''; } catch { return ''; }
}
function write(value) {
  try {
    if (value) sessionStorage.setItem(SESSION_KEY, value);
    else sessionStorage.removeItem(SESSION_KEY);
  } catch { /* storage unavailable: staff will just sign in again next visit */ }
}

export default function useStaffSession() {
  const [passcode, setPasscode] = useState(read);

  return {
    passcode,
    isStaff: Boolean(passcode),
    signIn(code) {
      setPasscode(code);
      write(code);
    },
    signOut() {
      setPasscode('');
      write('');
    },
  };
}
