import { answer, sample } from '@/api/sample';

// The API's company roles. An admin sees the same as the owner.
export type Role = 'owner' | 'admin' | 'staff';
export type Session = { name: string; email: string; role: Role; company: string };

let session: Session | undefined;
export const me = () => session;
export const isStaff = () => session?.role === 'staff';

// POST /api/login, then GET /api/company for the role. For now any email and password opens the owner's app.
export function logIn(email: string) {
  session = { name: 'Santosh', email, role: 'owner', company: sample.company };
  return answer(session);
}

// Only for trying the screens. Goes away with the sample data.
export function tryAs(role: 'owner' | 'staff') {
  session = { name: role === 'staff' ? 'Ravi' : 'Santosh', email: `${role}@example.com`, role, company: sample.company };
}

// POST /api/logout
export function logOut() {
  session = undefined;
  return answer(undefined);
}
