'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { onAuthStateChanged, sendEmailVerification, signOut } from 'firebase/auth';
import type { User } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { nextRoute } from '@/lib/nextRoute';
import './verify-email.css';

const COOLDOWN = 30; 

export default function VerifyEmailPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [verified, setVerified] = useState(false);
  const [cooldown, setCooldown] = useState(COOLDOWN);
  const [note, setNote] = useState('');
  useEffect(() => {
    return onAuthStateChanged(auth, async (u) => {
      if (!u) router.replace('/login');
      else if (u.emailVerified) router.replace(await nextRoute(u));
      else setUser(u);
    });
  }, [router]);
  useEffect(() => {
    if (!user || verified) return;
    const id = setInterval(async () => {
      try {
        await auth.currentUser?.reload();
        if (auth.currentUser?.emailVerified) {
          setVerified(true);
          setTimeout(() => router.push('/dashboard'), 1400);
        }
      } catch {
      }
    }, 4000);
    return () => clearInterval(id);
  }, [user, verified, router]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(id);
  }, [cooldown]);

  const resend = async () => {
    if (!user || cooldown > 0) return;
    setNote('');
    try {
      await sendEmailVerification(user);
      setCooldown(COOLDOWN);
      setNote('Sent. Check your spam folder if it doesn’t show up.');
    } catch (err: any) {
      setNote(
        err.code === 'auth/too-many-requests'
          ? 'Too many requests. Wait a few minutes and try again.'
          : 'Couldn’t send the email. Please try again.'
      );
    }
  };

  const switchAccount = async () => {
    await signOut(auth);
    router.push('/signup');
  };
  return (
    <main className="v-page">
      <Link href="/" className="v-brand">Orbito</Link>
      <section className="v-wrap" aria-live="polite">
        <div className={`v-orbit${verified ? ' is-done' : ''}`} aria-hidden="true">
          <span className="v-ring v-ring-1"><i className="v-dot" /></span>
          <span className="v-ring v-ring-2"><i className="v-dot v-dot-b" /></span>
          <div className="v-sun">
            {verified ? (
              <svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="5" width="18" height="14" rx="3" />
                <path d="M3.5 7.5l8.5 6 8.5-6" />
              </svg>
            )}
          </div>
        </div>

        <h1 className="v-title">{verified ? 'You’re verified' : 'Check your inbox'}</h1>

        <p className="v-sub space-grotesk-regular">
          {verified ? (
            'Taking you to Orbito now.'
          ) : (
            <>
              We sent a verification link to
              <span className="v-email">{user?.email ?? '…'}</span>
              Open it and this page will move on by itself.
            </>
          )}
        </p>

        {!verified && (
          <>
            <p className="v-status space-grotesk-regular">
              <span className="v-pulse" /> Waiting for verification
            </p>
            <div className="v-actions">
              <button
                type="button"
                className="v-btn space-grotesk-regular"
                onClick={resend}
                disabled={cooldown > 0}
              >
                {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend email'}
              </button>
              <button type="button" className="v-link space-grotesk-regular" onClick={switchAccount}>
                Use a different email
              </button>
            </div>

            {note && <p className="v-note space-grotesk-regular">{note}</p>}
          </>
        )}
      </section>
    </main>
  );
}