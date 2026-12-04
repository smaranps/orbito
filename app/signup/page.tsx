'use client';

import Link from 'next/link';
import type { FormEvent } from 'react';
import AuthShell from '../auth/AuthShell';
import { Divider, Field, GoogleButton, PasswordField, RoleSelect } from '../auth/AuthParts';

export default function SignupPage() {
  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    // TODO: Firebase account creation goes here.
  };

  const handleGoogle = () => {
    // TODO: Firebase Google sign-up goes here.
  };

  return (
    <AuthShell
      title="Create your account"
      subtitle="Set up Orbito for your club or campus."
      footer={<>Already have an account? <Link href="/login">Log in</Link></>}
    >
      <GoogleButton label="Sign up with Google" onClick={handleGoogle} />
      <Divider />
      <form onSubmit={handleSubmit}>
        <Field id="name" label="Full name" type="text" placeholder="Alex Johnson" autoComplete="name" required />
        <Field id="email" label="Enter Email" type="email"  placeholder="example@gmail.com" autoComplete="email" required />
        <PasswordField id="password" label="Password" placeholder="At least 8 characters" autoComplete="new-password" minLength={8} required />
        <RoleSelect />
        <button type="submit" className="a-submit space-grotesk-regular">Create account</button>
        <p className="a-terms space-grotesk-regular">
          By creating an account you agree to the <Link href="/terms">Terms</Link> and <Link href="/privacy">Privacy Policy</Link>.
        </p>
      </form>
    </AuthShell>
  );
}