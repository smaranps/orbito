'use client';

import { useEffect, useState } from 'react';
import { collection, deleteDoc, doc, onSnapshot, query, updateDoc, where } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { ROLES } from '@/lib/roles';
import './approvals.css';
type Pending = { uid: string; name?: string; photoURL?: string | null; role: string; note?: string };

export default function ApprovalsPanel({ schoolId, onClose }: { schoolId: string; onClose: () => void }) {
  const [rows, setRows] = useState<Pending[] | null>(null); 
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    const q = query(collection(db, 'schools', schoolId, 'members'), where('status', '==', 'pending'));
    return onSnapshot(
      q,
      (snap) => setRows(snap.docs.map((d) => ({ uid: d.id, ...d.data() }) as Pending)),
      () => { setError('Couldn’t load requests.'); setRows([]); }
    );
  }, [schoolId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const decide = async (uid: string, approve: boolean) => {
    setBusyId(uid);
    setError('');
    try {
      const ref = doc(db, 'schools', schoolId, 'members', uid);
      if (approve) await updateDoc(ref, { status: 'active' });
      else await deleteDoc(ref);
    } catch {
      setError('That did not go through. Please try again.');
    }
    setBusyId('');
  };

  const label = (role: string) => ROLES.find((r) => r.key === role)?.value ?? role;

  return (
    <div className="apr-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <section className="apr-card" role="dialog" aria-modal="true" aria-labelledby="apr-title">
        <h2 id="apr-title">Approvals</h2>
        <p className="apr-sub">People waiting to join your school.</p>
        {rows === null && <p className="apr-empty">Loading…</p>}
        {rows?.length === 0 && !error && <p className="apr-empty">No pending requests. You’re all caught up.</p>}
        <ul className="apr-list">
          {rows?.map((r) => (
            <li key={r.uid} className="apr-row">
              <div className="apr-top">
                {r.photoURL ? (
                  <img className="apr-av" src={r.photoURL} alt="" referrerPolicy="no-referrer" />
                ) : (
                  <div className="apr-av" aria-hidden="true">{(r.name?.[0] ?? '?').toUpperCase()}</div>
                )}
                <div className="apr-who">
                  <b>{r.name || 'Unnamed user'}</b>
                  <span>{label(r.role)}</span>
                </div>
              </div>

              {r.note && <p className="apr-note">“{r.note}”</p>}
              <div className="apr-actions">
                <button type="button" className="apr-btn ghost" disabled={busyId === r.uid} onClick={() => decide(r.uid, false)}>
                  Decline
                </button>
                <button type="button" className="apr-btn primary" disabled={busyId === r.uid} onClick={() => decide(r.uid, true)}>
                  Approve
                </button>
              </div>
            </li>
          ))}
        </ul>

        {error && <p className="apr-err">{error}</p>}

        <button type="button" className="apr-close" onClick={onClose}>Close</button>
      </section>
    </div>
  );
}