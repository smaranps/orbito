'use client';

import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Club } from '@/lib/clubs';
import './club.css';

const COLORS = ['#1B91CE', '#477876', '#E9EBCB', '#F5F7F3', '#B9C7A0', '#8FB8D8'];

export type EditableClub = Club & {
  meetingTime?: string;
  location?: string;
};

type Props = {
  clubs: EditableClub[];
  initialClubId?: string | null;
  onClose: () => void;
  onDeleted?: (deletedId: string) => void;
};

export default function ClubSettingsModal({
  clubs,
  initialClubId,
  onClose,
  onDeleted,
}: Props) {
  const [selectedId, setSelectedId] = useState<string>(
    initialClubId && clubs.some((c) => c.id === initialClubId)
      ? initialClubId
      : clubs[0]?.id ?? ''
  );

  const activeClub = clubs.find((c) => c.id === selectedId) ?? null;

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [meetingTime, setMeetingTime] = useState('');
  const [location, setLocation] = useState('');
  const [color, setColor] = useState(COLORS[0]);

  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!activeClub) return;
    setName(activeClub.name ?? '');
    setDescription(activeClub.description ?? '');
    setMeetingTime(activeClub.meetingTime ?? '');
    setLocation(activeClub.location ?? '');
    setColor(activeClub.color ?? COLORS[0]);
    setConfirmDelete(false);
    setError('');
  }, [activeClub]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    const clean = name.trim();
    if (!clean || !activeClub || saving || deleting) return;

    setSaving(true);
    setError('');
    try {
      await updateDoc(doc(db, 'clubs', activeClub.id), {
        name: clean,
        description: description.trim(),
        meetingTime: meetingTime.trim(),
        location: location.trim(),
        color,
      });
      onClose();
    } catch {
      setError('Couldn’t save changes. Please try again.');
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!activeClub || deleting || saving) return;

    setDeleting(true);
    setError('');
    try {
      const deletedId = activeClub.id;
      await deleteDoc(doc(db, 'clubs', deletedId));
      onDeleted?.(deletedId);
      onClose();
    } catch {
      setError('Couldn’t delete this club. Please try again.');
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  const displayTitle = name.trim() || 'Club Name';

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
        aria-labelledby="acm-settings-title"
        onSubmit={handleSave}
      >
        <div className="acm-header">
          <div>
            <h2 id="acm-settings-title">Club settings</h2>
            <p className="acm-sub">Update club details, planet appearance, or remove a club.</p>
          </div>
        </div>

        {clubs.length === 0 ? (
          <>
            <p className="acm-sub">There are no clubs in your school yet.</p>
            <div className="acm-actions">
              <button type="button" className="acm-btn ghost" onClick={onClose}>
                Close
              </button>
            </div>
          </>
        ) : (
          <>
            <label className="acm-label" htmlFor="acm-club-select">Select club</label>
            <select
              id="acm-club-select"
              className="acm-input acm-select"
              value={selectedId}
              onChange={(e) => setSelectedId(e.target.value)}
            >
              {clubs.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <div className="acm-preview" aria-hidden="true" style={{ marginTop: 14 }}>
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

            <label className="acm-label" htmlFor="acm-edit-name">Club name</label>
            <input
              id="acm-edit-name"
              className="acm-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={60}
              placeholder="Club Name"
              required
            />

            <div className="acm-row">
              <div>
                <label className="acm-label" htmlFor="acm-edit-time">Meeting time</label>
                <input
                  id="acm-edit-time"
                  className="acm-input"
                  value={meetingTime}
                  onChange={(e) => setMeetingTime(e.target.value)}
                  maxLength={50}
                  placeholder="Thursdays, 3:15 PM"
                />
              </div>
              <div>
                <label className="acm-label" htmlFor="acm-edit-loc">Location</label>
                <input
                  id="acm-edit-loc"
                  className="acm-input"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  maxLength={50}
                  placeholder="Room #"
                />
              </div>
            </div>

            <label className="acm-label" htmlFor="acm-edit-desc">Description</label>
            <textarea
              id="acm-edit-desc"
              className="acm-input"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={200}
              placeholder="What is this club about?"
            />

            <span className="acm-label" id="acm-edit-color">Planet color</span>
            <div className="acm-swatches" role="radiogroup" aria-labelledby="acm-edit-color">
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
              <button
                type="submit"
                className="acm-btn primary"
                disabled={saving || deleting || !name.trim()}
              >
                {saving ? 'Saving…' : 'Save changes'}
              </button>
            </div>
            <div className="acm-danger-zone">
              {!confirmDelete ? (
                <button
                  type="button"
                  className="acm-btn danger-outline"
                  onClick={() => setConfirmDelete(true)}
                  disabled={saving || deleting}
                >
                  Delete club
                </button>
              ) : (
                <div className="acm-danger-confirm">
                  <p>Remove <b>{activeClub?.name}</b> from the solar system?</p>
                  <div className="acm-danger-btns">
                    <button
                      type="button"
                      className="acm-btn ghost"
                      onClick={() => setConfirmDelete(false)}
                      disabled={deleting}
                    >
                      Keep
                    </button>
                    <button
                      type="button"
                      className="acm-btn danger"
                      onClick={handleDelete}
                      disabled={deleting}
                    >
                      {deleting ? 'Deleting…' : 'Yes, delete'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </form>
    </div>
  );
}