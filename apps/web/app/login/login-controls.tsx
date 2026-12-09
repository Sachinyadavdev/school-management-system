'use client';

import { useState } from 'react';
import { useFormStatus } from 'react-dom';

export function PasswordInput() {
  const [visible, setVisible] = useState(false);

  return (
    <div className="input-shell input-shell-password">
      <span className="input-icon" aria-hidden="true">
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" width="18" height="18">
          <rect x="4.25" y="8.75" width="11.5" height="8" rx="2.25" />
          <path d="M6.75 8.75V6.5a3.25 3.25 0 0 1 6.5 0v2.25" strokeLinecap="round" />
        </svg>
      </span>
      <input
        id="password"
        name="password"
        type={visible ? 'text' : 'password'}
        autoComplete="current-password"
        placeholder="Enter your password"
        maxLength={128}
        required
      />
      <button
        type="button"
        className="password-toggle"
        onClick={() => setVisible((prev) => !prev)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        aria-pressed={visible}
      >
        {visible ? (
          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" width="18" height="18" aria-hidden="true">
            <path d="M3 3l14 14" strokeLinecap="round" />
            <path d="M8.5 5.2A7.7 7.7 0 0 1 10 5c4.2 0 7.2 3.1 8.2 5-.4.8-1.1 1.9-2.2 2.9M6.1 6.9C4.1 8 2.8 9.6 1.8 10c1 1.9 4 5 8.2 5 1.3 0 2.5-.3 3.5-.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        ) : (
          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" width="18" height="18" aria-hidden="true">
            <path d="M1.8 10c1-2.1 4-5 8.2-5s7.2 2.9 8.2 5c-1 2.1-4 5-8.2 5s-7.2-2.9-8.2-5Z" strokeLinejoin="round" />
            <circle cx="10" cy="10" r="2.4" />
          </svg>
        )}
      </button>
    </div>
  );
}

export function LoginSubmitButton() {
  const { pending } = useFormStatus();

  return (
    <button type="submit" className="auth-submit" disabled={pending} aria-busy={pending}>
      {pending ? (
        <>
          <span className="btn-spinner" aria-hidden="true" />
          <span>Signing in…</span>
        </>
      ) : (
        <>
          <span>Sign in to workspace</span>
          <svg className="btn-arrow" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.9" width="18" height="18" aria-hidden="true">
            <path d="M4.5 10h11m0 0-4-4m4 4-4 4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </>
      )}
    </button>
  );
}
