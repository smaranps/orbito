import type { User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export async function nextRoute(user: User): Promise<string> {
  if (!user.emailVerified) return '/verify-email';

  const data = (await getDoc(doc(db, 'users', user.uid))).data();
  if (!data?.intendedRole) return '/onboarding';
  if (!data?.schoolId) return '/onboarding/school';
  const member = await getDoc(doc(db, 'schools', data.schoolId, 'members', user.uid));
  if (!member.exists()) return '/onboarding/school';
  if (member.data().status !== 'active') return '/pending';

  return '/dashboard';
}