'use client';

import { useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import { useRouter } from 'next/navigation';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import type { User } from 'firebase/auth';
import { deleteDoc, doc, getDoc, onSnapshot, setDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import { ROLES } from '@/lib/roles';

const font = "'Space Grotesk', sans-serif";

const stars = [
  'radial-gradient(1px 1px at 8% 12%, #F5F7F3, transparent)',
  'radial-gradient(1px 1px at 22% 64%, #E9EBCB, transparent)',
  'radial-gradient(1.5px 1.5px at 37% 28%, #F5F7F3, transparent)',
  'radial-gradient(1px 1px at 64% 18%, #E9EBCB, transparent)',
  'radial-gradient(1.5px 1.5px at 78% 56%, #F5F7F3, transparent)',
  'radial-gradient(1px 1px at 91% 34%, #F5F7F3, transparent)',
  'radial-gradient(1px 1px at 15% 90%, #E9EBCB, transparent)',
].join(',');

const style: Record<string, CSSProperties> = {
  page: { minHeight: '100svh', display: 'grid', placeItems: 'center', padding: '48px 24px', background: '#06111c', backgroundImage: stars, color: '#F5F7F3', fontFamily: font },
  wrap: { width: '100%', maxWidth: 420, textAlign: 'center' },
  title: { margin: '38px 50 0', fontFamily: "'Tomorrow', sans-serif", fontWeight: 700, fontSize: 'clamp(28px, 6vw, 38px)', lineHeight: 1.1, letterSpacing: '-0.03em' },
  text: { margin: '14px 0 0', fontSize: 16, lineHeight: 1.55, color: 'rgba(245,247,243,.75)' },
  school: { display: 'inline-block', margin: '18px 0 0', padding: '6px 16px', borderRadius: 999, border: '1px solid rgba(233,235,203,.25)', background: 'rgba(233,235,203,.06)', color: '#E9EBCB', fontSize: 14, fontWeight: 700 },
  btn: { width: '100%', height: 48, marginTop: 28, border: '1px solid rgba(233,235,203,.3)', borderRadius: 999, background: 'transparent', color: '#F5F7F3', fontFamily: font, fontSize: 15, fontWeight: 700, cursor: 'pointer' },
  link: { display: 'block', margin: '16px auto 0', padding: 4, border: 0, background: 'none', color: 'rgba(245,247,243,.65)', fontFamily: font, fontSize: 14, textDecoration: 'underline', textUnderlineOffset: 4, cursor: 'pointer' },
};

export default function PendingPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [schoolId, setSchoolId] = useState('');
  const [schoolName, setSchoolName] = useState('');
  const [roleKey, setRoleKey] = useState('');
  const [state, setState] = useState<'waiting' | 'declined'>('waiting');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    return onAuthStateChanged(auth, async (u) => {
      if (!u) return router.replace('/login');
      const data = (await getDoc(doc(db, 'users', u.uid))).data();
      if (!data?.schoolId) return router.replace('/onboarding/school');
      const school = await getDoc(doc(db, 'schools', data.schoolId));
      setSchoolName(school.data()?.name ?? '');
      setSchoolId(data.schoolId);
      setUser(u);
    });
  }, [router]);
  useEffect(() => {
    if (!user || !schoolId) return;
    return onSnapshot(doc(db, 'schools', schoolId, 'members', user.uid), (snap) => {
      if (!snap.exists()) return setState('declined');
      if (snap.data().status === 'active') return router.replace('/dashboard');
      setRoleKey(snap.data().role);
      setState('waiting');
    });
  }, [user, schoolId, router]);

  const chooseAnother = async () => {
    if (!user) return;
    setBusy(true);
    try {
      if (state === 'waiting') await deleteDoc(doc(db, 'schools', schoolId, 'members', user.uid));
      await setDoc(doc(db, 'users', user.uid), { schoolId: null }, { merge: true });
      router.replace('/onboarding/school');
    } catch {
      setBusy(false);
    }
  };

  if (!user) return <main style={style.page} />;
  const roleLabel = ROLES.find((r) => r.key === roleKey)?.value;

  return (
    <main style={style.page}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Tomorrow:wght@600;700&family=Space+Grotesk:wght@400;500;700&display=swap');
        .pd-orbit { position: relative; width: 120px; height: 120px; margin: 0 auto; margin-top: 10px; }
        .pd-orbit i { position: absolute; inset: 0; border: 1px solid rgba(233,235,203,.25); border-radius: 50%; animation: pd-spin 9s linear infinite; }
        .pd-orbit i::after { content: ''; position: absolute; top: -5px; left: 50%; width: 10px; height: 10px; margin-left: -5px; border-radius: 50%; background: #E9EBCB; box-shadow: 0 0 14px rgba(233,235,203,.8); }
        .pd-orbit b { position: absolute; top: 50%; left: 50%; width: 38px; height: 38px; margin: -19px 0 0 -19px; border-radius: 50%; background: radial-gradient(circle at 35% 30%, #F5F7F3, #E9EBCB 30%, #1B91CE 80%); box-shadow: 0 0 40px rgba(27,145,206,.55); }
        .pd-orbit.off i { animation: none; opacity: .4; }
        @keyframes pd-spin { to { transform: rotate(360deg); } }
        .pd-btn:hover:not(:disabled) { border-color: rgba(233,235,203,.6) !important; }
        .pd-btn:focus-visible, .pd-link:focus-visible { outline: 2px solid #1B91CE; outline-offset: 3px; }
        .pd-btn:disabled { opacity: .45; cursor: not-allowed; }
        @media (prefers-reduced-motion: reduce) { .pd-orbit i { animation: none; } }
      `}</style>

      <section style={style.wrap} aria-live="polite">
        <div className={`pd-orbit${state === 'declined' ? ' off' : ''}`} aria-hidden="true"><i /><b /></div>

        {state === 'waiting' ? (
          <>
            <h1 style={style.title}>Waiting for approval</h1>
            <p style={style.text}>
              Your request{roleLabel ? ` to join as ${roleLabel}` : ''} has been sent. The school's owner needs to approve it.
              This page will update by itself the moment they do.
            </p>
          </>
        ) : (
          <>
            <h1 style={style.title}>Request not approved</h1>
            <p style={style.text}>Unfortunately, the school's owner did not approve your request. You can search for a different school instead.</p>
          </>
        )}

        {schoolName && <span style={style.school}>{schoolName}</span>}

        <button type="button" className="pd-btn" style={style.btn} disabled={busy} onClick={chooseAnother}>
          {state === 'waiting' ? 'Cancel and choose a different school' : 'Choose a different school'}
        </button>
        <button type="button" className="pd-link" style={style.link} onClick={async () => { await signOut(auth); router.replace('/login'); }}>
          Log out
        </button>
      </section>
    </main>
  );
}