'use client';

import { useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import { useRouter } from 'next/navigation';
import { onAuthStateChanged } from 'firebase/auth';
import type { User } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import './onboarding_styles.css'

const ROLES = [
  { value: 'Member', desc: 'Join clubs, RSVP to events, and keep up with what’s happening.' },
  { value: 'Club leader', desc: 'Run a club, plan events, and manage your members.' },
  { value: 'Staff', desc: 'Oversee clubs and events across your campus.' },
];


const stars = [
  'radial-gradient(1px 1px at 8% 12%, #F5F7F3, transparent)',
  'radial-gradient(1px 1px at 22% 64%, #E9EBCB, transparent)',
  'radial-gradient(1.5px 1.5px at 37% 28%, #F5F7F3, transparent)',
  'radial-gradient(1px 1px at 64% 18%, #E9EBCB, transparent)',
  'radial-gradient(1.5px 1.5px at 78% 56%, #F5F7F3, transparent)',
  'radial-gradient(1px 1px at 91% 34%, #F5F7F3, transparent)',
  'radial-gradient(1px 1px at 15% 90%, #E9EBCB, transparent)',
  'radial-gradient(1px 1px at 86% 88%, #F5F7F3, transparent)',
].join(',');


export default function OnboardingPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    return onAuthStateChanged(auth, async (u) => {
      if (!u) return router.replace('/login');
      try {
        const snap = await getDoc(doc(db, 'users', u.uid));
        // Already picked a role? Skip straight to the app.
        if (snap.exists() && snap.data().role) return router.replace('/dashboard');
      } catch {
        /* if the lookup fails, just let them pick */
      }
      setUser(u);
    });
  }, [router]);

  const save = async () => {
    if (!user || !role) return;
    setSaving(true);
    setError('');
    try {
      await setDoc(doc(db, 'users', user.uid), { role }, { merge: true });
      router.push('/dashboard');
    } catch {
      setError('Couldn’t save your choice. Please try again.');
      setSaving(false);
    }
  };
  if (!user) return <main className='page' />;

  const first = user.displayName?.split(' ')[0];

  return (
    <main className='page'>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Tomorrow:wght@600;700&family=Space+Grotesk:wght@400;500;700&display=swap');
        .ob-card:hover { border-color: rgba(233,235,203,.45) !important; }
        .ob-card:focus-visible, .ob-btn:focus-visible { outline: 2px solid #1B91CE; outline-offset: 3px; }
        .ob-btn:disabled { opacity: .4; cursor: not-allowed; }
      `}</style>

      <section className='wrap'>
        <div className='avatarRing' aria-hidden="true">
          {user.photoURL ? (
            <img src={user.photoURL} alt="" referrerPolicy="no-referrer" className='avatar'/>
          ) : (
            <div className='avatar'>{(first ?? '?')[0].toUpperCase()}</div>
          )}
        </div>

        <h1 className='title'>{first ? `Welcome, ${first}` : 'Welcome to Orbito'}</h1>
        <p className='sub'>Pick how you’ll use Orbito.</p>

        <div role="radiogroup" aria-label="Your role" className='group'>
          {ROLES.map((r) => {
            const on = role === r.value;
            return (
              <button
                key={r.value}
                type="button"
                role="radio"
                aria-checked={on}
                className="ob-card card"
                onClick={() => setRole(r.value)}
                
              >
                <span className='dot' />
                <span>
                  <span className='cardTitle'>{r.value}</span>
                  <span className='cardDesc'>{r.desc}</span>
                </span>
              </button>
            );
          })}
        </div>

        <button type="button" className="ob-btn btn"  disabled={!role || saving} onClick={save}>
          {saving ? 'Saving…' : 'Continue'}
        </button>

        {error && <p className='err'>{error}</p>}
      </section>
    </main>
  );
}