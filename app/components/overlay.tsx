'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  addDoc,
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import ClubRequests from '@/app/components/clubRequests';
import { db } from '@/lib/firebase';
import type { Club } from '@/lib/clubs';
import { ArrowLeft, Calendar as CalendarIcon, Clock, Lock, MapPin, Plus, Trash2, X } from 'lucide-react';
import './overlay.css';

export type ClubEvent = {
  id: string;
  title: string;
  date: string; 
  time?: string;
  location?: string;
  rsvpIds?: string[];
  
};

type Props = {
  club: Club & { meetingTime?: string; location?: string };
  userId: string;
  userName: string;
  collapsed: boolean;
  canManage: boolean; 
  onClose: () => void;
  canApprove: boolean;
};

const EMPTY_DRAFT = { title: '', date: '', time: '', location: '' };

export default function ClubOverlay({ club, userId, userName, collapsed, canManage,canApprove, onClose }: Props) {
  const [memberStatus, setMemberStatus] = useState<'none' | 'pending' | 'approved'>('none');
  const [requesting, setRequesting] = useState(false);
  const [events, setEvents] = useState<ClubEvent[]>([]);

  const [showForm, setShowForm] = useState(false);
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  useEffect(() => {
    if (!club.id || !userId) return;
    const memberRef = doc(db, 'clubs', club.id, 'members', userId);
    return onSnapshot(
      memberRef,
      (snap) => {
        if (!snap.exists()) setMemberStatus('none');
        else setMemberStatus(snap.data()?.status === 'approved' ? 'approved' : 'pending');
      },
      (err) => {
        console.error('Membership listener error:', err);
        setMemberStatus('none');
      }
    );
  }, [club.id, userId]);
  useEffect(() => {
    if (!club.id) return;
    const q = query(collection(db, 'clubs', club.id, 'events'), orderBy('date', 'asc'));
    return onSnapshot(
      q,
      (snap) => setEvents(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as ClubEvent)),
      (err) => console.error('Events listener error:', err)
    );
  }, [club.id]);

  const handleRequestJoin = async () => {
    if (memberStatus !== 'none' || requesting) return;
    setRequesting(true);
    try {
      await setDoc(doc(db, 'clubs', club.id, 'members', userId), {
        userId,
        name: userName,
        role: 'member',
        status: 'pending',
        requestedAt: serverTimestamp(),
      });
    } finally {
      setRequesting(false);
    }
  };

  const isMember = memberStatus === 'approved';
  const canRsvp = isMember || canManage;

  const toggleRsvp = async (event: ClubEvent) => {
    if (!canRsvp) return;
    const isGoing = event.rsvpIds?.includes(userId) ?? false;
    await updateDoc(doc(db, 'clubs', club.id, 'events', event.id), {
      rsvpIds: isGoing ? arrayRemove(userId) : arrayUnion(userId),
    });
  };
  const handleCreateEvent = async () => {
    if (!canManage || saving) return;
    const title = draft.title.trim();
    if (!title || !draft.date) {
      setFormError('Title and date are required.');
      return;
    }
    setSaving(true);
    setFormError('');
    try {
      await addDoc(collection(db, 'clubs', club.id, 'events'), {
        title,
        date: draft.date,
        time: draft.time || null,
        location: draft.location.trim() || null,
        rsvpIds: [],
        createdBy: userId,
        createdAt: serverTimestamp(),
      });
      setDraft(EMPTY_DRAFT);
      setShowForm(false);
    } catch (e) {
      console.error(e);
      setFormError('Could not create event. Check your permissions.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteEvent = async (ev: ClubEvent) => {
    if (!canManage) return;
    if (!window.confirm(`Delete "${ev.title}"?`)) return;
    await deleteDoc(doc(db, 'clubs', club.id, 'events', ev.id));
  };

  const calendar = useMemo(() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const monthLabel = now.toLocaleString('en-US', { month: 'long', year: 'numeric' });
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const eventDays = new Set(
      events
        .map((ev) => {
          const d = new Date(ev.date + 'T00:00:00');
          return d.getFullYear() === year && d.getMonth() === month ? d.getDate() : null;
        })
        .filter((d): d is number => d !== null)
    );

    const cells: (number | null)[] = [
      ...Array(firstDay).fill(null),
      ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
    ];

    return { monthLabel, cells, today: now.getDate(), eventDays };
  }, [events]);

  const todayStr = new Date().toISOString().slice(0, 10);

  return (
    <div className="ov-layer" style={{ left: collapsed ? 72 : '30%' }} aria-label={`${club.name} details`}>
      <div className="ov-left">
        <button type="button" className="ov-back" onClick={onClose}>
          <ArrowLeft size={16} />
          <span>Back</span>
        </button>

        <section className="ov-glass ov-info">
          <div className="ov-club-badge">
            <span className="ov-eyebrow">Club</span>
          </div>

          <h1 className="ov-title">{club.name}</h1>
          {club.description && <p className="ov-desc">{club.description}</p>}

          <div className="ov-meta-box">
            <div className="ov-meta-row">
              <Clock size={16} className="ov-meta-icon" />
              <div>
                <span className="ov-meta-label">Timings</span>
                <b>{club.meetingTime || 'TBA'}</b>
              </div>
            </div>
            <div className="ov-meta-divider" />
            <div className="ov-meta-row">
              <MapPin size={16} className="ov-meta-icon" />
              <div>
                <span className="ov-meta-label">Room</span>
                <b>{club.location || 'TBA'}</b>
              </div>
            </div>
          </div>

          <div className="ov-join-wrap">
            {canManage ? (
              <div className="ov-joined-pill">★ You are allowed to manage this club</div>
            ) : (
              <>
                {memberStatus === 'none' && (
                  <button type="button" className="ov-btn primary" onClick={handleRequestJoin} disabled={requesting}>
                    {requesting ? 'Sending request…' : 'Request to join'}
                  </button>
                )}
                {memberStatus === 'pending' && (
                  <button type="button" className="ov-btn pending" disabled>
                    Request pending approval
                  </button>
                )}
                {memberStatus === 'approved' && (
                  <div className="ov-joined-pill">Club Member</div>
                )}
              </>
            )}
          </div>
        </section>
      </div>

      <aside className="ov-right">
      {canApprove && <ClubRequests clubId={club.id} approverId={userId} />}
        <section className="ov-glass ov-events">
          <div className="ov-section-head">
            <h2>Upcoming Events</h2>
            <div className="ov-head-actions">
              <span>{events.length}</span>
              {canManage && (
                <button
                  type="button"
                  className="ov-icon-btn"
                  onClick={() => {
                    setShowForm((s) => !s);
                    setFormError('');
                  }}
                  aria-label={showForm ? 'Cancel new event' : 'Create event'}
                  title={showForm ? 'Cancel' : 'Create event'}
                >
                  {showForm ? <X size={15} /> : <Plus size={15} />}
                </button>
              )}
            </div>
          </div>

          {canManage && showForm && (
            <div className="ov-form">
              <input
                className="ov-input"
                placeholder="Event title"
                maxLength={80}
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
              />
              <div className="ov-form-row">
                <input
                  className="ov-input"
                  type="date"
                  min={todayStr}
                  value={draft.date}
                  onChange={(e) => setDraft({ ...draft, date: e.target.value })}
                />
                <input
                  className="ov-input"
                  type="time"
                  value={draft.time}
                  onChange={(e) => setDraft({ ...draft, time: e.target.value })}
                />
              </div>
              <input
                className="ov-input"
                placeholder="Location (optional)"
                maxLength={60}
                value={draft.location}
                onChange={(e) => setDraft({ ...draft, location: e.target.value })}
              />
              {formError && <p className="ov-form-error">{formError}</p>}
              <button type="button" className="ov-btn primary ov-btn-sm" onClick={handleCreateEvent} disabled={saving}>
                {saving ? 'Creating…' : 'Create event'}
              </button>
            </div>
          )}

          {!canRsvp && (
            <p className="ov-lock-note">
              <Lock size={13} /> Join this club to RSVP to events
            </p>
          )}

          {events.length > 0 ? (
            <ul className="ov-event-list">
              {events.map((ev) => {
                const isGoing = ev.rsvpIds?.includes(userId) ?? false;
                return (
                  <li key={ev.id} className="ov-event-item">
                    <div className="ov-event-info">
                      <b>{ev.title}</b>
                      <span>
                        {ev.date}
                        {ev.time ? ` • ${ev.time}` : ''}
                        {ev.location ? ` • ${ev.location}` : ''}
                      </span>
                      {canManage && <span className="ov-rsvp-count">{ev.rsvpIds?.length ?? 0} going</span>}
                    </div>
                    <div className="ov-event-actions">
                      <button
                        type="button"
                        className={`ov-rsvp-btn${isGoing ? ' is-going' : ''}`}
                        disabled={!canRsvp}
                        onClick={() => toggleRsvp(ev)}
                        title={!canRsvp ? 'Join club to RSVP' : undefined}
                      >
                        {isGoing ? 'Going' : 'RSVP'}
                      </button>
                      {canManage && (
                        <button
                          type="button"
                          className="ov-icon-btn danger"
                          onClick={() => handleDeleteEvent(ev)}
                          aria-label={`Delete ${ev.title}`}
                          title="Delete event"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="ov-empty">No upcoming events scheduled yet.</p>
          )}
        </section>

        <section className="ov-glass ov-calendar">
          <div className="ov-section-head">
            <h2>
              <CalendarIcon size={15} /> {calendar.monthLabel}
            </h2>
          </div>
          <div className="ov-cal-weekdays">
            {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, idx) => (
              <span key={idx}>{d}</span>
            ))}
          </div>
          <div className="ov-cal-grid">
            {calendar.cells.map((day, idx) => {
              if (!day) return <span key={idx} className="ov-cal-cell is-blank" />;
              const isToday = day === calendar.today;
              const hasEvent = calendar.eventDays.has(day);
              return (
                <span
                  key={idx}
                  className={`ov-cal-cell${isToday ? ' is-today' : ''}${hasEvent ? ' has-event' : ''}`}
                >
                  {day}
                </span>
              );
            })}
          </div>
        </section>
      </aside>
    </div>
  );
}