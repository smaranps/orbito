'use client';

import Link from 'next/link';
import type { FormEvent} from 'react';
import {useState} from 'react'
import AuthShell from '../auth/AuthShell';
import { Divider, Field, GoogleButton, PasswordField, RoleSelect } from '../auth/AuthParts';
import { useRouter } from 'next/navigation';
import { createUserWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import { nextRoute } from '@/lib/nextRoute';
import {
  GoogleAuthProvider,
  signInWithPopup,
  getAdditionalUserInfo,
  sendEmailVerification 
} from 'firebase/auth';

export default function SignupPage() {
  const router = useRouter()
  const [username,setUsername] = useState("")
  const [email,setEmail] = useState("")
  const [password,setPassword] = useState("")
  const [role, setRole] = useState('Member');
  const [error, setError] = useState('');
const [loading, setLoading] = useState(false);
const [success,setSuccess] = useState(false)

const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
  e.preventDefault();
  setError('');
  setLoading(true);

  try {
    const cred = await createUserWithEmailAndPassword(auth, email, password);

    await updateProfile(cred.user, { displayName: username });
    await sendEmailVerification(cred.user);

    await setDoc(doc(db, 'users', cred.user.uid), {
      name: username,
      email,
      intendedRole: role,
      schoolId: null,
      photoURL: null,
      createdAt: serverTimestamp(),
    });

  setSuccess(true);
    setTimeout(() => router.push('/verify-email'), 1200);
  } catch (err: any) {
    if (err.code === 'auth/email-already-in-use') {
      setError('That email is already registered.');
    } else if (err.code === 'auth/weak-password') {
      setError('Password should be at least 6 characters.');
    } else {
      setError('Something went wrong. Please try again.');
    }
  } finally {
    setLoading(false);
  }
};

const handleGoogle = async () => {
  setError('');
  setLoading(true);

  try {
    const provider = new GoogleAuthProvider();
    const result = await signInWithPopup(auth, provider);
    const isNew = getAdditionalUserInfo(result)?.isNewUser;
    if (isNew) {
      await setDoc(doc(db, 'users', result.user.uid), {
        name: result.user.displayName,
        email: result.user.email,
        photoURL: result.user.photoURL,
        intendedRole: null,
        createdAt: serverTimestamp(),
        schoolId: null
      });
      router.push('/onboarding');
    } else {
      router.push(await nextRoute(result.user));
    }
  } catch (err: any) {
    if (err.code === 'auth/popup-closed-by-user') {
      setError('Sign-up was cancelled.');
    } else if (err.code === 'auth/account-exists-with-different-credential') {
      setError('An account with that email already exists. Try logging in with your password.');
    } else {
      setError('Google sign-up failed. Please try again.');
    }
  } finally {
    setLoading(false);
  }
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
        <Field id="name" value={username} onChange={e => setUsername(e.target.value)} label="Full name" type="text" placeholder="Your name" autoComplete="name" required />
        <Field id="email" value={email} onChange={e => setEmail(e.target.value)}  label="Enter Email" type="email"  placeholder="example@gmail.com" autoComplete="email" required />
        <PasswordField id="password" value={password} onChange={e => setPassword(e.target.value)}  label="Password" placeholder="At least 8 characters" autoComplete="new-password" minLength={8} required />
        <RoleSelect value = {role} onChange={setRole} />
        {error && <p className="a-error">{error}</p>}
{success && <p className="a-success">Account created! Redirecting...</p>}
<button type="submit" disabled={loading || success} className="a-submit space-grotesk-regular">
  {success ? 'Account created ✓' : loading ? 'Creating account...' : 'Create account'}
</button>
        <p className="a-terms space-grotesk-regular">
          By creating an account you agree to the <Link href="/terms">Terms</Link> and <Link href="/privacy">Privacy Policy</Link>.
        </p>
      </form>
    </AuthShell>
  );
}