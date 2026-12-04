'use client';

import Link from 'next/link';
import type { FormEvent } from 'react';
import AuthShell from '../auth/AuthShell';
import { Divider, Field, GoogleButton, PasswordField } from '../auth/AuthParts';

export default function LoginPage() {
  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
  };

  const handleGoogle = () => {
  };

  return (
    <AuthShell
      title="Welcome Back!"
      subtitle="Log in to your Orbito account."
      footer={<>New to Orbito? <Link href="/signup">Create an account</Link></>}
    >
      <GoogleButton label="Continue with Google" onClick={handleGoogle} />
      <Divider />
      <form onSubmit={handleSubmit} noValidate={false}>
        <Field id="email" label="Email" type="email" placeholder="example@gmail.com" autoComplete="email" required />
        <PasswordField
          id="password"
          label="Password"
          placeholder="Enter your password"
          autoComplete="current-password"
          required
          aside={<Link href="/forgot-password" className="a-link space-grotesk-regular">Forgot password?</Link>}
        />
        <button type="submit" className="a-submit space-grotesk-regular">Log in</button>
      </form>
    </AuthShell>
  );
}