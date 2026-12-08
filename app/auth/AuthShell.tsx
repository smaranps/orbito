import Link from 'next/link';
import type { ReactNode } from 'react';
import '../globals.css';
import '../auth.css';

function Logo({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 26 26" fill="none" aria-hidden="true">
      <ellipse cx="13" cy="13" rx="11.5" ry="5" transform="rotate(-24 13 13)" stroke="#1B91CE" strokeWidth="1.6" />
      <circle cx="13" cy="13" r="4.6" fill="#F5F7F3" />
      <circle cx="22.5" cy="8.2" r="2" fill="#E9EBCB" />
    </svg>
  );
}

type Props = {
  title: string;
  subtitle: string;
  footer: ReactNode;
  children: ReactNode;
};

export default function AuthShell({ title, subtitle, footer, children }: Props) {
  return (
    <div className="auth">
      <aside className="auth-art">
        <Link href="/#top" className="brand" aria-label="Orbito home">
          <Logo />
          Orbito
        </Link>

        <svg className="auth-orbits" viewBox="0 0 600 600" aria-hidden="true">
          <defs>
            <radialGradient id="authSun" cx="35%" cy="30%" r="75%">
              <stop offset="0" stopColor="#F5F7F3" />
              <stop offset="0.3" stopColor="#E9EBCB" />
              <stop offset="0.75" stopColor="#1B91CE" />
              <stop offset="1" stopColor="#477876" />
            </radialGradient>
          </defs>
          <g transform="translate(300 300)">
            <circle r="52" fill="#1B91CE" opacity="0.18" />
            <circle r="110" fill="none" stroke="#E9EBCB" strokeOpacity="0.22" />
            <circle r="170" fill="none" stroke="#E9EBCB" strokeOpacity="0.22" />
            <circle r="230" fill="none" stroke="#E9EBCB" strokeOpacity="0.22" />
            <circle r="285" fill="none" stroke="#E9EBCB" strokeOpacity="0.22" />
            <circle r="34" fill="url(#authSun)" />
            <circle cx="84" cy="-71" r="9" fill="#1B91CE" />
            <circle cx="-147" cy="85" r="13" fill="#477876" />
            <circle cx="199" cy="115" r="10" fill="#E9EBCB" />
            <circle cx="-233" cy="-168" r="15" fill="#F5F7F3" />
          </g>
        </svg>

        <div className="auth-art-copy">
          <h2>Every club, simplified.</h2>
          <p className="space-grotesk-regular">Attendance, events and members for your campus, in one place.</p>
        </div>
      </aside>

      <main className="auth-main">
        <div className="auth-top">
          <Link href="/" className="brand auth-brand-m" aria-label="Orbito home">
            <Logo />
            Orbito
          </Link>
          <Link href="/#top" className="auth-back space-grotesk-regular">Back to home</Link>
        </div>

        <div className="auth-box">
          <h1>{title}</h1>
          <p className="auth-sub space-grotesk-regular">{subtitle}</p>
          {children}
          <p className="auth-switch space-grotesk-regular">{footer}</p>
        </div>
      </main>
    </div>
  );
}