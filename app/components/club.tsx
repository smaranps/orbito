'use client';

import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import { RINGS } from '@/lib/clubs';
import './club.css';

const COLORS = ['#1B91CE', '#477876', '#E9EBCB', '#F5F7F3', '#B9C7A0', '#8FB8D8'];

type Props = {
  schoolId: string;
  clubCount: number;
  onClose: () => void;
};

export default function ClubModal({ schoolId, clubCount, onClose }: Props) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [meetingTime, setMeetingTime] = useState('');
  const [location, setLocation] = useState('');
  const [color, setColor] = useState(COLORS[0]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    const clean = name.trim();
    if (!clean || !auth.currentUser) return;

    setSaving(true);
    setError('');
    try {
      await addDoc(collection(db, 'clubs'), {
        schoolId,
        name: clean,
        description: description.trim(),
        meetingTime: meetingTime.trim(),
        location: location.trim(),
        color,
        ring: clubCount % RINGS.length,
        angle: Math.random() * Math.PI * 2,
        createdBy: auth.currentUser.uid,
        leaderIds: [],
        createdAt: serverTimestamp(),
      });
      onClose();
    } catch {
      setError('Couldn’t create the club. Please try again.');
      setSaving(false);
    }
  };

  const displayTitle = name.trim() || 'Your Club’s Name';

  return (
    <div
      className="acm-overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form
        className="acm-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="acm-title"
        onSubmit={save}
      >
        <div className="acm-header">
          <div>
            <h2 id="acm-title">Add a club</h2>
            <p className="acm-sub">It will appear as a new planet in your school’s solar system.</p>
          </div>
        </div>
        <div className="acm-preview" aria-hidden="true">
          <div className="acm-preview-orbit" />
          <div className="acm-preview-pill">
            <span className="acm-preview-dot" style={{ background: color }} />
            <span className="acm-preview-pill-text">{displayTitle}</span>
          </div>
          <div
            className="acm-preview-planet"
            style={{
              backgroundColor: color,
              boxShadow: `0 0 28px -4px ${color}66, inset -16px -14px 26px rgba(6, 17, 28, 0.72), inset 6px 6px 14px rgba(255, 255, 255, 0.35)`,
            }}
          />
          {(meetingTime.trim() || location.trim()) && (
            <p className="acm-preview-meta">
              {[meetingTime.trim(), location.trim()].filter(Boolean).join(' • ')}
            </p>
          )}
        </div>

        <label className="acm-label" htmlFor="acm-name">Club name</label>
        <input
          id="acm-name"
          className="acm-input"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={60}
          placeholder="Club Name"
          autoFocus
          required
        />

        <div className="acm-row">
          <div>
            <label className="acm-label" htmlFor="acm-time">Meeting time</label>
            <input
              id="acm-time"
              className="acm-input"
              value={meetingTime}
              onChange={(e) => setMeetingTime(e.target.value)}
              maxLength={50}
              placeholder="Thursdays, 3:15 PM"
            />
          </div>
          <div>
            <label className="acm-label" htmlFor="acm-loc">Location</label>
            <input
              id="acm-loc"
              className="acm-input"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              maxLength={50}
              placeholder="Room #"
            />
          </div>
        </div>

        <label className="acm-label" htmlFor="acm-desc">Description</label>
        <textarea
          id="acm-desc"
          className="acm-input"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={200}
          placeholder="What is this club about?"
        />

        <span className="acm-label" id="acm-color">Planet color</span>
        <div className="acm-swatches" role="radiogroup" aria-labelledby="acm-color">
          {COLORS.map((c) => (
            <button
              key={c}
              type="button"
              role="radio"
              aria-checked={color === c}
              aria-label={`Color ${c}`}
              className="acm-swatch"
              style={{ background: c }}
              onClick={() => setColor(c)}
            />
          ))}
        </div>

        {error && <p className="acm-err">{error}</p>}

        <div className="acm-actions">
          <button type="button" className="acm-btn ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="acm-btn primary" disabled={saving || !name.trim()}>
            {saving ? 'Creating…' : 'Create club'}
          </button>
        </div>
      </form>
    </div>
  );
}