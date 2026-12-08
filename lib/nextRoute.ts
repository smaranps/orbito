import type { User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export async function nextRoute(user: User): Promise<string> {
  if (!user.emailVerified) return '/verify-email';

  const snap = await getDoc(doc(db, 'users', user.uid));
  const data = snap.data();

  if (!data?.intendedRole) return '/onboarding';
  if (!data?.schoolId) return '/onboarding/school';
  return '/dashboard';
}