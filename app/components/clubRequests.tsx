'use client';

import { useEffect, useState } from 'react';
import { collection, deleteDoc, doc, onSnapshot, query, serverTimestamp, updateDoc, where } from 'firebase/firestore';
import { Check, X } from 'lucide-react';
import { db } from '@/lib/firebase';

type Request = { id: string; name?: string };

export default function ClubRequests({ clubId, approverId }: { clubId: string; approverId: string }) {
  const [rows, setRows] = useState<Request[]>([]);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const q = query(collection(db, 'clubs', clubId, 'members'), where('status', '==', 'pending'));
    return onSnapshot(
      q,
      (snap) => setRows(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Request)),
      () => setError('Couldn’t load requests.')
    );
  }, [clubId]);

  const decide = async (uid: string, approve: boolean) => {
    setBusyId(uid);
    setError('');
    try {
      const ref = doc(db, 'clubs', clubId, 'members', uid);
      if (approve) await updateDoc(ref, { status: 'approved', approvedBy: approverId, approvedAt: serverTimestamp() });
      else await deleteDoc(ref); 
    } catch {
      setError('That did not go through. Please try again.');
    }
    setBusyId('');
  };

  return (
    <section className="ov-glass ov-requests">
      <div className="ov-section-head">
        <h2>Join Requests</h2>
        <span>{rows.length}</span>
      </div>

      {rows.length === 0 ? (
        <p className="ov-empty">No pending requests.</p>
      ) : (
        <ul className="ov-event-list">
          {rows.map((r) => (
            <li key={r.id} className="ov-event-item">
              <div className="ov-event-info">
                <b>{r.name || 'Unnamed user'}</b>
                <span>Wants to join</span>
              </div>
              <div className="ov-event-actions">
                <button
                  type="button"
                  className="ov-icon-btn danger"
                  disabled={busyId === r.id}
                  onClick={() => decide(r.id, false)}
                  aria-label={`Decline ${r.name ?? 'request'}`}
                  title="Decline"
                >
                  <X size={14} />
                </button>
                <button
                  type="button"
                  className="ov-icon-btn"
                  disabled={busyId === r.id}
                  onClick={() => decide(r.id, true)}
                  aria-label={`Approve ${r.name ?? 'request'}`}
                  title="Approve"
                >
                  <Check size={14} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {error && <p className="ov-form-error">{error}</p>}
    </section>
  );
}