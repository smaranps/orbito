'use client';

import Link from 'next/link';
import type { FormEvent } from 'react';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  GoogleAuthProvider,
  signInWithPopup,
  getAdditionalUserInfo,
} from 'firebase/auth';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import { nextRoute } from '@/lib/nextRoute';
import AuthShell from '../auth/AuthShell';
import { Divider, Field, GoogleButton, PasswordField } from '../auth/AuthParts';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);

    try {
      const cred = await signInWithEmailAndPassword(auth, email, password);
      // Unverified -> verify-email, no school -> school step, otherwise dashboard
      router.push(await nextRoute(cred.user));
    } catch (err: any) {
      console.error(err.code, err.message);
      if (
        err.code === 'auth/invalid-credential' ||
        err.code === 'auth/wrong-password' ||
        err.code === 'auth/user-not-found'
      ) {
        setError('Incorrect email or password.');
      } else if (err.code === 'auth/too-many-requests') {
        setError('Too many attempts. Wait a few minutes and try again.');
      } else {
        setError('Something went wrong. Please try again.');
      }
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setError('');
    setInfo('');
    setLoading(true);

    try {
      const result = await signInWithPopup(auth, new GoogleAuthProvider());

      if (getAdditionalUserInfo(result)?.isNewUser) {
        await setDoc(doc(db, 'users', result.user.uid), {
          name: result.user.displayName,
          email: result.user.email,
          photoURL: result.user.photoURL,
          intendedRole: null,
          schoolId: null,
          createdAt: serverTimestamp(),
        });
      }

      router.push(await nextRoute(result.user));
    } catch (err: any) {
      console.error(err.code, err.message);
      if (err.code === 'auth/popup-closed-by-user') {
        setError('Sign-in was cancelled.');
      } else if (err.code === 'auth/account-exists-with-different-credential') {
        setError('That email is registered with a password. Log in with your password instead.');
      } else {
        setError('Google sign-in failed. Please try again.');
      }
      setLoading(false);
    }
  };

  const handleReset = async () => {
    setError('');
    setInfo('');
    if (!email) {
      setError('Enter your email above first, then click “Forgot password?”');
      return;
    }
    try {
      await sendPasswordResetEmail(auth, email);
    } catch {
      /* deliberately ignored: don't reveal whether an account exists */
    }
    setInfo('If that email has an account, a reset link is on its way.');
  };

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Log in to your Orbito account."
      footer={<>New to Orbito? <Link href="/signup">Create an account</Link></>}
    >
      <GoogleButton label="Log in with Google" onClick={handleGoogle} />
      <Divider />
      <form onSubmit={handleSubmit}>
        <Field id="email" value={email} onChange={(e) => setEmail(e.target.value)} label="Email" type="email" placeholder="example@gmail.com" autoComplete="email" required />
        <PasswordField id="password" value={password} onChange={(e) => setPassword(e.target.value)} label="Password" placeholder="Your password" autoComplete="current-password" required />

        <button
          type="button"
          onClick={handleReset}
          className="space-grotesk-regular"
          style={{ background: 'none', border: 0, padding: 0, margin: '2px 0 14px', color: 'inherit', opacity: 0.75, fontSize: 14, textDecoration: 'underline', textUnderlineOffset: 3, cursor: 'pointer' }}
        >
          Forgot password?
        </button>

        {error && <p className="a-error">{error}</p>}
        {info && <p className="a-success">{info}</p>}

        <button type="submit" disabled={loading} className="a-submit space-grotesk-regular">
          {loading ? 'Logging in...' : 'Log in'}
        </button>
      </form>
    </AuthShell>
  );
}