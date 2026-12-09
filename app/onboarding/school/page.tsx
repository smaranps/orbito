'use client';

import { useEffect, useState } from 'react';
import type { CSSProperties, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { onAuthStateChanged } from 'firebase/auth';
import type { User } from 'firebase/auth';
import {ROLES,roleInfo} from '@/lib/roles'
import { nextRoute } from '@/lib/nextRoute';
import {
  collection, doc, getDoc, getDocs, limit, orderBy, query,
  startAt, endAt, serverTimestamp, writeBatch,
} from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';

type School = { id: string; name: string; city?: string; country?: string };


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

const font = "'Space Grotesk', sans-serif";

const s: Record<string, CSSProperties> = {
  page: { minHeight: '100svh', display: 'grid', placeItems: 'center', padding: '48px 24px', background: '#103750', backgroundImage: stars, color: '#F5F7F3' },
  wrap: { width: '100%', maxWidth: 460 },
  title: { margin: 0, fontFamily: "'Tomorrow', sans-serif", fontWeight: 700, fontSize: 'clamp(30px, 6vw, 40px)', lineHeight: 1.1, letterSpacing: '-0.03em', textAlign: 'center', marginLeft: 80 },
  sub: { margin: '12px 0 26px', fontFamily: font, fontSize: 16, color: 'rgba(245,247,243,.75)', textAlign: 'center' },
  input: { width: '100%', height: 48, padding: '0 18px', borderRadius: 14, border: '1px solid rgba(233,235,203,.25)', background: 'rgba(233,235,203,.06)', color: '#F5F7F3', fontFamily: font, fontSize: 16 },
  label: { display: 'block', margin: '14px 0 6px', fontFamily: font, fontSize: 13, opacity: 0.8 },
  list: { display: 'flex', flexDirection: 'column', gap: 8, marginTop: 12 },
  item: { display: 'block', width: '100%', padding: '14px 18px', textAlign: 'left', borderRadius: 14, border: '1px solid rgba(233,235,203,.18)', background: 'rgba(233,235,203,.04)', color: 'inherit', fontFamily: font, cursor: 'pointer', transition: 'border-color .2s, background .2s' },
  itemOn: { borderColor: '#1B91CE', background: 'rgba(27,145,206,.14)' },
  itemName: { display: 'block', fontSize: 16, fontWeight: 700 },
  itemMeta: { display: 'block', marginTop: 2, fontSize: 13, opacity: 0.65 },
  btn: { width: '100%', height: 48, marginTop: 20, border: 0, borderRadius: 999, background: '#1B91CE', color: '#fff', fontFamily: font, fontSize: 16, fontWeight: 700, cursor: 'pointer' },
  link: { display: 'block', margin: '18px auto 0', padding: 4, border: 0, background: 'none', color: '#E9EBCB', fontFamily: font, fontSize: 14, textDecoration: 'underline', textUnderlineOffset: 4, cursor: 'pointer' },
  hint: { margin: '14px 0 0', fontFamily: font, fontSize: 14, textAlign: 'center', opacity: 0.7 },
  err: { margin: '14px 0 0', fontFamily: font, fontSize: 14, color: '#E9EBCB', textAlign: 'center' },
  badge: { display: 'block', width: 'fit-content', margin: '0 auto 14px', padding: '4px 14px', borderRadius: 999, border: '1px solid rgba(233,235,203,.25)', fontFamily: font, fontSize: 13, color: '#E9EBCB' },
};

export default function SchoolStepPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [intended, setIntended] = useState(ROLES[0].value);
  const info = roleInfo(intended) ?? ROLES[0];
const needsApproval = info.status === 'pending';
const canCreate = info.key === 'staff';

  const [mode, setMode] = useState<'search' | 'create'>('search');
  const [term, setTerm] = useState('');
  const [results, setResults] = useState<School[]>([]);
  const [searching, setSearching] = useState(false);
  const [picked, setPicked] = useState<School | null>(null);
  const [note,setNote] = useState("")
  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const [country, setCountry] = useState('');
  const [domain, setDomain] = useState('');

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    return onAuthStateChanged(auth, async (u) => {
      if (!u) return router.replace('/login');
      try {
        const route = await nextRoute(u);
        if (route !== '/onboarding/school') return router.replace(route);
        const data = (await getDoc(doc(db, 'users', u.uid))).data();
        if (data?.intendedRole) setIntended(data.intendedRole);
      } catch {}
      setUser(u);
    });
  }, [router]);

  useEffect(() => {
    const t = term.trim().toLowerCase();
    if (t.length < 2) { setResults([]); return; }
    const id = setTimeout(async () => {
      setSearching(true);
      try {
        const q = query(collection(db, 'schools'), orderBy('nameLower'), startAt(t), endAt(t + '\uf8ff'), limit(8));
        const snap = await getDocs(q);
        setResults(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<School, 'id'>) })));
      } catch {
        setError('Search failed. Please try again.');
      }
      setSearching(false);
    }, 300);
    return () => clearTimeout(id);
  }, [term]);

 
  const join = async () => {
    if (!user || !picked) return;
    setBusy(true);
    setError('');
    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'schools', picked.id, 'members', user.uid), {
        role: info.key,
        status: info.status,
        name: user.displayName ?? '',
        photoURL: user.photoURL ?? null,
        joinedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'users', user.uid), { schoolId: picked.id }, { merge: true });
      await batch.commit();
      router.push('/dashboard');
    } catch {
      setError('Couldn’t join that school. Please try again.');
      setBusy(false);
    }
  };
  const create = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setBusy(true);
    setError('');
    try {
      const clean = name.trim();
      const slug = `${clean} ${city.trim()}`.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
      const ref = slug ? doc(db, 'schools', slug) : doc(collection(db, 'schools'));

      const batch = writeBatch(db);
      batch.set(ref, {
        name: clean,
        nameLower: clean.toLowerCase(),
        city: city.trim(),
        country: country.trim(),
        emailDomain: domain.trim().toLowerCase().replace(/^@/, ''),
        ownerId: user.uid,
        status: 'unverified',
        createdAt: serverTimestamp(),
      });
      batch.set(doc(db, 'schools', ref.id, 'members', user.uid), {
        role: 'owner',
        status: 'active',
        name: user.displayName ?? '',
        photoURL: user.photoURL ?? null,
        joinedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'users', user.uid), { schoolId: ref.id }, { merge: true });
      await batch.commit();
      router.push('/dashboard');
    } catch (err: any) {
      setError(
        err.code === 'permission-denied'
          ? 'A school with that name and city may already exist. Try searching for it.'
          : 'Couldn’t create the school. Please try again.'
      );
      setBusy(false);
    }
  };

  if (!user) return <main style={s.page} />;

  return (
    <main style={s.page}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Tomorrow:wght@600;700&family=Space+Grotesk:wght@400;500;700&display=swap');
        .sc-input::placeholder { color: rgba(245,247,243,.4); }
        .sc-input:focus { outline: 2px solid #1B91CE; outline-offset: 2px; }
        .sc-item:hover { border-color: rgba(233,235,203,.45) !important; }
        .sc-item:focus-visible, .sc-btn:focus-visible, .sc-link:focus-visible { outline: 2px solid #1B91CE; outline-offset: 3px; }
        .sc-btn:disabled { opacity: .4; cursor: not-allowed; }
      `}</style>

      <section style={s.wrap}>
        <span style={s.badge}>Joining as {intended}</span>

        {mode === 'search' ? (
          <>
            <h1 style={s.title}>Find your school</h1>
            <p style={s.sub}>Search for your school to get started.</p>

            <input
              className="sc-input"
              style={s.input}
              value={term}
              onChange={(e) => { setTerm(e.target.value); setPicked(null); setError(''); }}
              placeholder="Start typing a school name"
              aria-label="Search schools"
              autoFocus
            />

            <div role="radiogroup" aria-label="Schools" style={s.list}>
              {results.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  role="radio"
                  aria-checked={picked?.id === r.id}
                  className="sc-item"
                  style={{ ...s.item, ...(picked?.id === r.id ? s.itemOn : {}) }}
                  onClick={() => setPicked(r)}
                >
                  <span style={s.itemName}>{r.name}</span>
                  <span style={s.itemMeta}>{[r.city, r.country].filter(Boolean).join(', ') || 'No location listed'}</span>
                </button>
              ))}
            </div>

            {searching && <p style={s.hint}>Searching…</p>}
            {!searching && term.trim().length >= 2 && results.length === 0 && (
              <p style={s.hint}>No schools found for “{term.trim()}”.</p>
            )}

            {picked && (
              <>
                <button type="button" className="sc-btn" style={s.btn} disabled={busy} onClick={join}>
                  {busy ? 'Joining…' : needsApproval ? 'Request to join' : 'Join school'}
                </button>
                {needsApproval && (
                  <p style={s.hint}>The school's owner will need to approve your request.</p>
                )}
              </>
            )}
            {picked && needsApproval && (
            <>
            <label style={s.label} htmlFor="sc-note">Message to the school owner (optional)</label>
            <textarea
              id="sc-note"
              className="sc-input"
              style={{ ...s.input, height: 96, padding: 14, resize: 'vertical' }}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={300}
              placeholder="e.g. I am a student/advisor/executive of this club."
            />
          </>
           ) }

            {canCreate ? (
              <button
                type="button"
                className="sc-link"
                style={s.link}
                onClick={() => { setName(term.trim()); setMode('create'); setError(''); }}
              >
                Can’t find your school? Add it
              </button>
            ) : (
              <p style={s.hint}>Can’t find yours? Ask your school’s staff advisor to add it to Orbito.</p>
            )}
          </>
        ) : (
          <form onSubmit={create}>
            <h1 style={s.title}>Add your school</h1>
            <p style={s.sub}>You will be your school's owner and can approve staff and club leaders.</p>

            {results.length > 0 && (
              <p style={{ ...s.hint, margin: '0 0 8px' }}>
                Already listed? Similar schools: {results.slice(0, 3).map((r) => r.name).join(' · ')}
              </p>
            )}

            <label style={s.label} htmlFor="sc-name">School name</label>
            <input id="sc-name" className="sc-input" style={s.input} value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={100} />

            <label style={s.label} htmlFor="sc-city">City</label>
            <input id="sc-city" className="sc-input" style={s.input} value={city} onChange={(e) => setCity(e.target.value)} required />

            <label style={s.label} htmlFor="sc-country">Country</label>
            <input id="sc-country" className="sc-input" style={s.input} value={country} onChange={(e) => setCountry(e.target.value)} required />

            <label style={s.label} htmlFor="sc-domain">School email domain (optional)</label>
            <input id="sc-domain" className="sc-input" style={s.input} value={domain} onChange={(e) => setDomain(e.target.value)} placeholder="yourschool.edu" />

            <button type="submit" className="sc-btn" style={s.btn} disabled={busy}>
              {busy ? 'Creating…' : 'Create school'}
            </button>
            <button type="button" className="sc-link" style={s.link} onClick={() => { setMode('search'); setError(''); }}>
              ← Back to search
            </button>
          </form>
        )}

        {error && <p style={s.err}>{error}</p>}
      </section>
    </main>
  );
}