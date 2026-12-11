'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  arrayRemove,
  arrayUnion,
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db,auth } from '@/lib/firebase';
import type { Club } from '@/lib/clubs';
import { ArrowLeft, Calendar as CalendarIcon, Clock, Lock, MapPin } from 'lucide-react';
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
  onClose: () => void;
};

export default function ClubOverlay({ club, userId, userName, collapsed, onClose }: Props) {
  const [memberStatus, setMemberStatus] = useState<'none' | 'pending' | 'approved'>('none');
  const [requesting, setRequesting] = useState(false);
  const [events, setEvents] = useState<ClubEvent[]>([]);
  useEffect(() => {
    const memberRef = doc(db, 'clubs', club.id, 'members', userId);
    return onSnapshot(memberRef, (snap) => {
      if (!snap.exists()) {
        setMemberStatus('none');
      } else {
        const status = snap.data()?.status;
        setMemberStatus(status === 'approved' ? 'approved' : 'pending');
      }
    });
  }, [club.id, userId]);
  useEffect(() => {
    if (!club.id || !userId) return;

    const memberRef = doc(db, 'clubs', club.id, 'members', userId);
    return onSnapshot(
      memberRef,
      (snap) => {
        if (!snap.exists()) {
          setMemberStatus('none');
        } else {
          const status = snap.data()?.status;
          setMemberStatus(status === 'approved' ? 'approved' : 'pending');
        }
      },
      (err) => {
        console.error('Membership listener error:', err);
        setMemberStatus('none');
      }
    );
  }, [club.id, userId]);

  // Request to join the club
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

  // Toggle RSVP (only available once memberStatus === 'approved')
  const toggleRsvp = async (event: ClubEvent) => {
    if (memberStatus !== 'approved') return;
    const isGoing = event.rsvpIds?.includes(userId) ?? false;
    const eventRef = doc(db, 'clubs', club.id, 'events', event.id);
    await updateDoc(eventRef, {
      rsvpIds: isGoing ? arrayRemove(userId) : arrayUnion(userId),
    });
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

  const isMember = memberStatus === 'approved';

  return (
    <div
      className="ov-layer"
      style={{ left: collapsed ? 72 : '30%' }}
      aria-label={`${club.name} details`}
    >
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
            {memberStatus === 'none' && (
              <button
                type="button"
                className="ov-btn primary"
                onClick={handleRequestJoin}
                disabled={requesting}
              >
                {requesting ? 'Sending request…' : 'Request to join'}
              </button>
            )}
            {memberStatus === 'pending' && (
              <button type="button" className="ov-btn pending" disabled>
                Request pending approval
              </button>
            )}
            {memberStatus === 'approved' && (
              <div className="ov-joined-pill">✓ Club Member • RSVP Unlocked</div>
            )}
          </div>
        </section>
      </div>
      <aside className="ov-right">
        <section className="ov-glass ov-events">
          <div className="ov-section-head">
            <h2>Upcoming Events</h2>
            <span>{events.length}</span>
          </div>

          {!isMember && (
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
                      </span>
                    </div>
                    <button
                      type="button"
                      className={`ov-rsvp-btn${isGoing ? ' is-going' : ''}`}
                      disabled={!isMember}
                      onClick={() => toggleRsvp(ev)}
                      title={!isMember ? 'Join club to RSVP' : undefined}
                    >
                      {isGoing ? 'Going' : 'RSVP'}
                    </button>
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