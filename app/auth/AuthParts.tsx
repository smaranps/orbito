'use client';

import { useState } from 'react';
import type { InputHTMLAttributes, ReactNode } from 'react';
import { Eye, EyeOff } from 'lucide-react'

export function GoogleButton({ label, onClick }: { label: string; onClick?: () => void }) {
  return (
    <button type="button" className="a-google space-grotesk-regular" onClick={onClick}>
      <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
        <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
        <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
        <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
        <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
      </svg>
      {label}
    </button>
  );
}

export function Divider({ children = 'or' }: { children?: ReactNode }) {
  return <div className="a-div space-grotesk-regular" role="separator">{children}</div>;
}

type FieldProps = InputHTMLAttributes<HTMLInputElement> & {
  id: string;
  label: string;
  aside?: ReactNode;
};

export function Field({ id, label, aside, ...input }: FieldProps) {
  return (
    <div className="a-field">
      <div className="a-label-row">
        <label htmlFor={id} className="space-grotesk-regular">{label}</label>
        {aside}
      </div>
      <input id={id} name={id} className="a-input space-grotesk-regular" {...input} />
    </div>
  );
}

export function PasswordField({ id, label, aside, ...input }: FieldProps) {
  const [show, setShow] = useState(false);
  return (
    <div className="a-field">
      <div className="a-label-row">
        <label htmlFor={id} className="space-grotesk-regular">{label}</label>
        {aside}
      </div>
      <div className="a-pass">
        <input id={id} name={id} className="a-input space-grotesk-regular" type={show ? 'text' : 'password'} {...input} />
        <button type="button" className="a-toggle space-grotesk-regular" onClick={() => setShow((s) => !s)} aria-pressed={show}>
          {show ? <EyeOff /> : <Eye />}
        </button>
      </div>
    </div>
  );
}

const ROLES = ['Member', 'Club leader', 'Staff'];

export function RoleSelect({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const [role, setRole] = useState(ROLES[0]);
  return (
    <fieldset className="a-field a-roles">
      <legend className="space-grotesk-regular">I am a</legend>
      <div className="a-seg">
        {ROLES.map((r) => (
          <label key={r}>
            <input
              type="radio"
              name="role"
              value={r}
              checked={role === r}
              onChange={(e) => setRole(e.target.value)}
            />
            <span className="space-grotesk-regular">{r}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}