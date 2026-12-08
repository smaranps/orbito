'use client';

import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import './globals.css';

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (t: number) => 1 - Math.pow(1 - t, 3);
const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function useScrollFrame(fn: () => void, deps: unknown[] = []) {
  useEffect(() => {
    let raf = 0;
    const run = () => {
      raf = 0;
      fn();
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(run);
    };
    run();
    window.addEventListener('scroll', on, { passive: true });
    window.addEventListener('resize', on);
    return () => {
      window.removeEventListener('scroll', on);
      window.removeEventListener('resize', on);
      cancelAnimationFrame(raf);
    };
  }, deps);
}

export function Logo({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 26 26" fill="none" aria-hidden="true">
      <ellipse cx="13" cy="13" rx="11.5" ry="5" transform="rotate(-24 13 13)" stroke="#1B91CE" strokeWidth="1.6" />
      <circle cx="13" cy="13" r="4.6" fill="#F5F7F3" />
      <circle cx="22.5" cy="8.2" r="2" fill="#E9EBCB" />
    </svg>
  );
}
function Tilt({ dir = 1, className = '', children }: { dir?: number; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useScrollFrame(() => {
    const el = ref.current;
    if (!el) return;
    const vh = window.innerHeight;
    const b = el.getBoundingClientRect();
    const t = prefersReducedMotion() ? 1 : ease(clamp(1 - (b.top + b.height / 2 - vh * 0.5) / (vh * 0.5)));
    el.style.transform = `rotateY(${dir * (1 - t) * 30}deg) rotateX(${(1 - t) * 14}deg) translateZ(${-(1 - t) * 140}px)`;
    el.style.opacity = String(0.2 + 0.8 * t);
  }, [dir]);

  return (
    <div className="persp">
      <div ref={ref} className={`tilt ${className}`}>
        {children}
      </div>
    </div>
  );
}
function Nav() {
  return (
    <nav className="nav">
      <div className="nav-in">
        <a href="#top" className="brand" aria-label="Orbito home">
          <Logo />
          Orbito
        </a>
        <div className="links">
          <a className="hide space-grotesk-regular" href="#attendance">Attendance</a>
          <a className="hide space-grotesk-regular" href="#calendar">Calendar</a>
          <a className="hide space-grotesk-regular" href="#campus">Campus</a>
          <a className="btn primary sm space-grotesk-regular" href="/login">Login</a>
          <a className="btn border-width-5 sm space-grotesk-regular sign" href="/signup">Sign up</a>
        </div>
      </div>
    </nav>
  );
}
const ORBITS: [number, number, number, number, string, string][] = [
  [300, 48, 20, 30, 'Robotics', '#1B91CE'],
  [480, 70, 200, 40, 'Debate', '#477876'],
  [480, 70, 330, 28, 'Chess', '#E9EBCB'],
  [660, 100, 90, 44, 'Film Society', '#F5F7F3'],
  [840, 130, 250, 36, 'Hiking', '#1B91CE'],
];

function Hero() {
  const scene = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const sys = useRef<HTMLDivElement>(null);
  const hero = useRef<HTMLDivElement>(null);

  useScrollFrame(() => {
    if (!scene.current || !stage.current || !sys.current || !hero.current) return;
    const vh = window.innerHeight;
    const r = scene.current.getBoundingClientRect();
    const p = clamp(-r.top / (scene.current.offsetHeight - vh));
    const e = ease(clamp(p / 0.36));
    const fit = Math.min(window.innerWidth, vh * 0.9) / 900;
    sys.current.style.transform = `translate3d(0,${(1 - e) * vh * 0.27}px,0) rotateX(${68 * (1 - e)}deg) scale(${fit * (0.6 + 0.4 * e)})`;
    const f = clamp(p / 0.2);
    hero.current.style.opacity = String(1 - f);
    hero.current.style.transform = `translate3d(0,${-f * 60}px,0)`;
    hero.current.style.pointerEvents = f > 0.8 ? 'none' : 'auto';
    stage.current.dataset.step = String(p < 0.4 ? 0 : p < 0.6 ? 1 : p < 0.8 ? 2 : 3);
  }, []);

  return (
    <section id="scene" ref={scene} className="scene" aria-label="Orbito overview">
      <div className="stage" ref={stage} data-step="0">
        <div className="hero" ref={hero}>
          <h1>Every Club, Simplified</h1>
          <p className='space-grotesk-regular'>Orbito gives your school one place to track attendance, schedule events and keep every club on time.</p>
          <div className="cta-row">
            <a className="btn primary space-grotesk-regular" href="/signup">Create an Account</a>
            <a className="btn ghost space-grotesk-regular" href="#attendance">See how it works</a>
          </div>
        </div>

        <div className="system" ref={sys} aria-hidden="true">
          {ORBITS.map(([d, t, a, size, name, color]) => {
            const delay = `${(-a / 360) * t}s`;
            const orbitStyle = { width: d, height: d, animationDuration: `${t}s`, animationDelay: delay, '--a': `${a}deg` } as CSSProperties;
            const planetStyle = { width: size, height: size, marginLeft: -size / 2, top: -size / 2, animationDuration: `${t}s`, animationDelay: delay, '--a': `${a}deg` } as CSSProperties;
            return (
              <div key={name} className="orbit" style={orbitStyle}>
                <div className="planet" style={planetStyle}>
                  <div className="body" style={{ background: `radial-gradient(circle at 32% 28%, rgba(255,255,255,.45) 0, transparent 38%), ${color}` }} />
                  <div className="pname">{name}</div>
                </div>
              </div>
            );
          })}
          <div className="sun" />
          <div className="sunname">Your School</div>
        </div>

        <div className="caps">
          <div className="cap cap1"><h2>Your school is the sun.</h2><p className='space-grotesk-regular'>Everything on campus is organised around it.</p></div>
          <div className="cap cap2"><h2>Each club is a planet.</h2><p className='space-grotesk-regular'>Every club gets its own orbit, its own members and its own schedule.</p></div>
          <div className="cap cap3"><h2>Run all of it from one place.</h2><p className='space-grotesk-regular'>Attendance, calendars and members stay in sync across the whole campus.</p></div>
        </div>
      </div>
    </section>
  );
}
type Status = 'Present' | 'Late' | 'Absent';
type Member = { name: string; ini: string; status: Status; time: string };

const NEXT_STATUS: Record<Status, Status> = { Present: 'Late', Late: 'Absent', Absent: 'Present' };
const STATUS_CLASS: Record<Status, string> = { Present: 'p', Late: 'l', Absent: 'a' };
const CIRC = 2 * Math.PI * 52;
const BASE_CHECKED_IN = 16;

const INITIAL_MEMBERS: Member[] = [
  { name: 'Amara Okafor', ini: 'AO', status: 'Present', time: '6:02 PM' },
  { name: 'John Doe', ini: 'JD', status: 'Present', time: '6:03 PM' },
  { name: 'Priya Nair', ini: 'PN', status: 'Late', time: '6:19 PM' },
  { name: 'Lucas Moreau', ini: 'LM', status: 'Absent', time: '' },
  { name: 'Sofia Reyes', ini: 'SR', status: 'Present', time: '5:58 PM' },
  { name: 'Jonah Park', ini: 'JP', status: 'Present', time: '6:05 PM' },
];

function Attendance() {
  const [rows, setRows] = useState<Member[]>(INITIAL_MEMBERS);
  const done = BASE_CHECKED_IN + rows.filter((r) => r.status !== 'Absent').length;

  const cycle = (i: number) =>
    setRows((rs) =>
      rs.map((r, k) => {
        if (k !== i) return r;
        const status = NEXT_STATUS[r.status];
        return { ...r, status, time: status === 'Absent' ? '' : r.time || '6:10 PM' };
      })
    );

  return (
    <section className="band band-canvas" id="attendance">
      <div className="feat">
        <div className="copy">
          <h2 className="t">Take attendance in seconds.</h2>
          <p className='space-grotesk-regular'>Open a meeting, check members in and see who showed up. Club leaders get a record they can trust, and the school gets numbers it can report.</p>
        </div>
        <Tilt dir={1} className="circles">
          <div className="big">
            <div className="bigin">
              <div className="bt">Robotics Club</div>
              {rows.map((r, i) => (
                <div className="row" key={r.name}>
                  <span className="av">
                    <i className={i % 2 ? 'alt' : ''}>{r.ini}</i>
                    {r.name}
                  </span>
                  <span>
                    <span className="time">{r.time}</span>
                    <button
                      className={`pill ${STATUS_CLASS[r.status]}`}
                      onClick={() => cycle(i)}
                      aria-label={`${r.name}: ${r.status}. Change status`}
                    >
                      {r.status}
                    </button>
                  </span>
                </div>
              ))}
            </div>
          </div>
          <div className="small">
            <svg viewBox="0 0 120 120" aria-hidden="true">
              <circle className="trk" cx="60" cy="60" r="52" />
              <circle
                className="prg"
                cx="60"
                cy="60"
                r="52"
                transform="rotate(-90 60 60)"
                style={{ strokeDasharray: `${(done / 24) * CIRC} ${CIRC}` }}
              />
            </svg>
            <div className="sm-txt"><b>{done}</b><span>of 24</span></div>
          </div>
        </Tilt>
      </div>
    </section>
  );
}
const CLUB_STYLE: Record<string, CSSProperties> = {
  Robotics: { background: '#103750', color: '#F5F7F3' },
  Debate: { background: '#477876', color: '#F5F7F3' },
  Film: { background: '#E9EBCB', color: '#103750' },
  Chess: { border: '1px solid #1B91CE', color: '#103750' },
  Hiking: { border: '1px solid #477876', color: '#103750' },
};
const EVENTS: Record<number, [string, string][]> = {
  3: [['Robotics', '6:00']],
  5: [['Chess', '4:00']],
  12: [['Debate', '5:00'], ['Film', '7:30']],
  17: [['Robotics', '3:00']],
  19: [['Hiking', '8:00']],
  24: [['Debate', '5:30']],
  26: [['Film', '6:00']],
  27: [['Debate', '5:30']],
  30: [['Robotics', '6:00']],
};
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function Calendar() {
  const [today, setToday] = useState<Date | null>(null);

  useEffect(() => {
    setToday(new Date());
  }, []);
  if (!today) {
    return <div>Loading calendar...</div>;
  }

  const currentMonthName = today.toLocaleString('default', {
    month: 'long',
  });

  const currentYear = today.getFullYear();
  return (
    <section className="band band-teal" id="calendar">
      <div className="feat flip">
        <div className="copy">
          <h2 className="t">One calendar for every club.</h2>
          <p className='space-grotesk-regular'>Schedule meetings and events once. Members see them in their own calendar, and rooms never get booked twice, leading to an efficient club life. Both for students and staff advisors.</p>
        </div>
        <Tilt dir={-1}>
          <div className="ph"><b>{currentMonthName} {today.getFullYear()}</b></div>
          <div className="cal">
            {WEEKDAYS.map((d) => (
              <span className="d" key={d}>{d}</span>
            ))}
            {Array.from({ length: 35 }, (_, i) => {
              const d = i + 1;
              if (d > 30) return <div className="c o" key={i} />;
              return (
                <div className={`c${d === 27 ? ' t' : ''}`} key={i}>
                  <b className="n">{d}</b>
                  {(EVENTS[d] ?? []).map(([club, time]) => (
                    <i className="chip" style={CLUB_STYLE[club]} key={club}>
                      {club} {time}
                    </i>
                  ))}
                </div>
              );
            })}
          </div>
        </Tilt>
      </div>
    </section>
  );
}
const CLUBS: [string, number][] = [['Robotics', 82], ['Debate', 71], ['Film Society', 64], ['Chess', 48], ['Hiking', 39]];
const WEEKLY = [52, 58, 55, 63, 60, 68, 72, 76];

function Campus() {
  return (
    <section className="band band-canvas" id="campus">
      <div className="feat">
        <div className="copy">
          <h2 className="t">See the whole campus at a glance.</h2>
          <p className='space-grotesk-regular'>Staff can compare activity across clubs, find the ones that need support and keep an up to date view of student life.</p>
        </div>
        <Tilt dir={1} className="dark">
          <div className="ph"><b>Campus overview</b><span>Last 30 days</span></div>
          <p className="note space-grotesk-regular">Hiking and Chess are below 50% this month. Staff can check in with their leaders.</p>
          <br/>
          <div className="sum">
            <div><b>24</b><span>Clubs</span></div>
            <div><b>1,840</b><span>Members</span></div>
            <div><b>76%</b><span>Attendance</span></div>
          </div>
          <div className="spark" aria-hidden="true">
            {WEEKLY.map((h, i) => (
              <i key={i} style={{ height: `${h}%` }} />
            ))}
          </div>
          <div className="ph"><span>Weekly attendance across all clubs</span></div>
          {CLUBS.map(([name, pct]) => (
            <div className="stat" key={name}>
              <span>{name}</span>
              <div className="bar"><u style={{ width: `${pct}%` }} /></div>
              <em>{pct}%</em>
            </div>
          ))}
                 </Tilt>
      </div>
    </section>
  );
}
function Glyph({ children }: { children: ReactNode }) {
  return (
    <svg width="56" height="56" viewBox="0 0 56 56" fill="none" aria-hidden="true">
      {children}
    </svg>
  );
}

function Roles() {
  return (
    <section className="band band-ivory roles" id="roles">
      <div className="roles-in">
        <h2 className="t">Built for everyone on campus.</h2>
        <div className="cols">
          <div>
            <Glyph>
              <circle cx="28" cy="28" r="22" stroke="#477876" strokeWidth="1.4" />
              <circle cx="46" cy="20" r="5" fill="#1B91CE" />
            </Glyph>
            <h3>Members</h3>
            <p className='space-grotesk-regular'>Join clubs, see every meeting in one calendar and keep a record of the events you attended.</p>
          </div>
          <div>
            <Glyph>
              <circle cx="28" cy="28" r="22" stroke="#477876" strokeWidth="1.4" />
              <circle cx="28" cy="28" r="12" stroke="#477876" strokeWidth="1.4" />
              <circle cx="28" cy="6" r="5" fill="#1B91CE" />
              <circle cx="17" cy="37" r="3.5" fill="#103750" />
            </Glyph>
            <h3>Club leaders</h3>
            <p className='space-grotesk-regular'>Create meetings, take attendance and keep your member list current without a single spreadsheet.</p>
          </div>
          <div>
            <Glyph>
              <circle cx="28" cy="28" r="27" stroke="#477876" strokeWidth="1.2" />
              <circle cx="28" cy="28" r="18" stroke="#477876" strokeWidth="1.2" />
              <circle cx="28" cy="28" r="7" fill="#103750" />
              <circle cx="46" cy="28" r="3.5" fill="#1B91CE" />
              <circle cx="19" cy="12.5" r="2.5" fill="#1B91CE" />
            </Glyph>
            <h3>Club Advisors and Staff</h3>
            <p className='space-grotesk-regular'>See participation across every club and report on student life without chasing leaders for numbers.</p>
          </div>
        </div>
      </div>
    </section>
  );
}

function Cta() {
  const end = useRef<HTMLElement>(null);
  const hz = useRef<HTMLDivElement>(null);

  useScrollFrame(() => {
    if (!end.current || !hz.current) return;
    const t = clamp(1 - end.current.getBoundingClientRect().top / (window.innerHeight * 0.9));
    const y = prefersReducedMotion() ? 0 : (1 - ease(t)) * 150;
    hz.current.style.transform = `translateX(-50%) translateY(${y}px)`;
  }, []);

  return (
    <section className="end" id="cta" ref={end}>
      <div className="end-in">
        <h2>Bring your campus into orbit.</h2>
        <p className='space-grotesk-regular'>Orbito is in early development meaning that not all features are active yet. If you are interested, please sign up below!</p>
        <div className="cta-row">
          <a className="btn primary space-grotesk-regular" href="/signup">Create an Account</a>
          <a className="btn ghost space-grotesk-regular" href="#top">Back to the top</a>
        </div>
      </div>
      <div className="horizon" ref={hz} aria-hidden="true" />
    </section>
  );
}

function Footer() {
  return (
    <footer className="footer space-grotesk-regular">
      <div className="foot">
        <div className="fbrand">
          <a href="#top" className="brand"><Logo />Orbito</a>
          <p className='space-grotesk-regular'>Student life, organised around your campus.</p>
        </div>
        <div className="fcol"><b>Product</b><a href="#attendance">Attendance</a><a href="#calendar">Calendar</a><a href="#campus">Campus overview</a></div>
        <div className="fcol"><b>Company</b><a href="#roles">Who it is for</a><a href="#cta">Contact</a></div>
        <div className="fcol"><b>Legal</b><a href="#top">Privacy</a><a href="#top">Terms</a></div>
      </div>
      <div className="fbase"><span>© 2026 Orbito. All rights reserved.</span><span>Made for school clubs.</span></div>
    </footer>
  );
}
export default function Page() {
  return (
    <>
      <Nav />
      <main id="top">
        <Hero />
        <Attendance />
        <Calendar />
        <Campus />
        <Roles />
        <Cta />
      </main>
      <Footer />
    </>
  );
}