import { deleteToken, readToken, saveToken } from '@/api/token';
import { text } from '@/en';
import { newId } from '@/newId';
import { clearSaved, getSaved, save } from '@/saved';

export const server = process.env.EXPO_PUBLIC_API_URL ?? 'https://construction-management-x567.onrender.com';

// The API said no, with a message for the person
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

// No answer that can be used, so nobody knows if something was saved. server is true when the internet works
// but the server is still waking up, is broken, or took too long.
export class ConnectionError extends Error {
  constructor(readonly server: boolean) {
    super();
  }
}

export type Problem = 'offline' | 'server' | 'other';
export function problemOf(error: unknown): Problem {
  if (error instanceof ConnectionError) return error.server ? 'server' : 'offline';
  return error instanceof ApiError && error.status >= 500 ? 'server' : 'other';
}

// The API's company roles. An admin sees the same as the owner.
export type Role = 'owner' | 'admin' | 'staff';
export type Session = { name: string; email: string; role: Role; company: string; newPassword: boolean };

let session: Session | undefined;
let accessToken = '';
export const me = () => session;

let loggedOut = () => {};
export const onLoggedOut = (listener: () => void) => {
  loggedOut = listener;
};

let showWaiting: (waiting: boolean) => void = () => {};
export const onWaiting = (listener: typeof showWaiting) => {
  showWaiting = listener;
};

const wait = (seconds: number) => new Promise((done) => setTimeout(done, seconds * 1000));

type Request = { method?: string; body?: unknown; headers?: Record<string, string>; file?: boolean };
type Answer = { status: number; json: any };

async function sendOnce(path: string, { method = 'GET', body, headers, file }: Request = {}): Promise<Answer> {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), 90_000);
  let answered = false;
  try {
    const answer = await fetch(`${server}/api${path}`, {
      method,
      headers: {
        ...(body !== undefined && { 'Content-Type': 'application/json' }),
        ...(accessToken && { Authorization: `Bearer ${accessToken}` }),
        ...headers,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: stop.signal,
    });
    answered = true;
    if (file && answer.ok && answer.headers.get('content-type')?.includes('pdf')) return { status: answer.status, json: new Uint8Array(await answer.arrayBuffer()) };
    // While the server wakes up, the answer is a web page and not JSON, so this fails too
    return { status: answer.status, json: JSON.parse(await answer.text()) };
  } catch {
    throw new ConnectionError(answered || stop.signal.aborted);
  } finally {
    clearTimeout(timer);
  }
}

// 429: too many requests in one minute. REQUEST_IN_PROGRESS: the first try of the same save is still running.
const isBusy = ({ status, json }: Answer) => status === 429 || json.code === 'REQUEST_IN_PROGRESS';

// The server sleeps when nobody uses it and needs up to a minute to wake. So this tries again for
// 90 seconds, or for 20 seconds when the internet is off. Use it only where sending the same thing twice does no harm.
async function sendPatiently(path: string, request?: Request): Promise<Answer> {
  const started = Date.now();
  const slow = setTimeout(() => showWaiting(true), 5000);
  try {
    while (true) {
      const tried = Date.now() - started;
      const late = tried > 90_000;
      try {
        const answer = await sendOnce(path, request);
        if (late || !isBusy(answer)) return answer;
      } catch (error) {
        if (late || (tried > 20_000 && problemOf(error) === 'offline')) throw error;
      }
      await wait(3);
    }
  } finally {
    clearTimeout(slow);
    showWaiting(false);
  }
}

// The API's own words say best what is wrong. A broken server (500) has none for the person.
function read<T>({ status, json }: Answer): T {
  if (status < 400) return json as T;
  throw new ApiError((status < 500 || status === 503) && typeof json.error === 'string' ? json.error : '', status);
}

const wake = () => sendPatiently('/health');

type Tokens = { token: string; refreshToken: string | null };

async function keep({ token, refreshToken }: Tokens) {
  accessToken = token;
  if (refreshToken) await saveToken(refreshToken);
}

type Person = { email: string; fullName: string | null; role: string; mustChangePassword: boolean };
type LoginAnswer = Tokens & { user: Person };

// Logged in, but without a company yet
let newOwner: Person | undefined;

function open(user: Person, company: { name: string; callerRole: Role }) {
  newOwner = undefined;
  session = { name: user.fullName ?? user.email, email: user.email, role: company.callerRole, company: company.name, newPassword: user.mustChangePassword };
  save('session', session);
  return session;
}

// POST /api/login, then GET /api/company for the company and the role in it.
// Gives nothing for an owner who has not added the company yet.
export async function start(email: string, password: string) {
  await wake();
  const login = await sendOnce('/login', { method: 'POST', body: { email, password } });
  if (login.status === 401) throw new ApiError(text.login.wrong, 401);
  if (login.status === 429) throw new ApiError(text.login.tooMany, 429);
  const { user, ...tokens } = read<LoginAnswer>(login);
  await keep(tokens);
  const { company } = await get<{ company: { name: string; callerRole: Role } | null }>('/company');
  if (company) return open(user, company);
  if (user.role === 'client' || user.role === 'investor') {
    await endSession();
    throw new ApiError(text.login.noCompany, 403);
  }
  newOwner = user;
}

// POST /api/signup. The company comes next.
export async function register(fullName: string, email: string, password: string) {
  await wake();
  const answer = await sendOnce('/signup', { method: 'POST', body: { fullName, email, password } });
  if (answer.status === 429) throw new ApiError(text.login.tooMany, 429);
  const { user, ...tokens } = read<LoginAnswer>(answer);
  await keep(tokens);
  newOwner = user;
}

// POST /api/company. The website's Settings page has the GST number, bank and logo.
export async function addCompany({ name, phone, city, state, works }: { name: string; phone: string; city: string; state: string; works: string[] }) {
  if (!newOwner) throw new ApiError(text.login.again, 401);
  const owner = newOwner;
  try {
    await post('/company', { name, phone, city, state, default_state: state, email: owner.email, enabled_business_models: works });
  } catch (error) {
    // 409: an earlier try was saved, but its answer was lost
    if (!(error instanceof ApiError && error.status === 409)) throw error;
  }
  const { company } = await get<{ company: { name: string; callerRole: Role } }>('/company');
  return open(owner, company);
}

// Opens the app without waiting for the server: the first call gets the access token
export async function resume() {
  session = (await readToken()) ? getSaved<Session>('session') : undefined;
  return session;
}

let renewing: Promise<boolean> | undefined;

// A new access token from the saved refresh token. False when the person has to log in.
// A refresh token works only once, so the server is woken first and the token is sent once.
function renew() {
  renewing ??= (async () => {
    const refreshToken = await readToken();
    if (!refreshToken) return false;
    await wake();
    const answer = await sendOnce('/refresh', { method: 'POST', body: { refreshToken } });
    if (answer.status === 401) return false;
    await keep(read<Tokens>(answer));
    return true;
  })().finally(() => {
    renewing = undefined;
  });
  return renewing;
}

async function forget(keepDrafts = false) {
  session = undefined;
  newOwner = undefined;
  accessToken = '';
  clearSaved(keepDrafts);
  loading.clear();
  recent.clear();
  await deleteToken();
}

// The access token ends after 15 minutes, so renew it once and try again
async function loggedIn<T>(send: () => Promise<Answer>): Promise<T> {
  const used = accessToken;
  const answer = used ? await send() : undefined;
  if (answer && answer.status !== 401) return read(answer);
  // Another call may have renewed it already
  if (accessToken !== used || (await renew())) return read(await send());
  await forget(true);
  loggedOut();
  throw new ApiError('', 401);
}

const loading = new Map<string, Promise<unknown>>();

// Screens that open one after the other need the same lists, so an answer is used again for 5 seconds.
// A save on this phone, a pull to refresh and a log out throw the answers away.
const recent = new Map<string, { answer: unknown; at: number }>();
export const forgetRecent = () => recent.clear();

// Home needs the same list for more than one thing. Calls for it at the same time share one request.
export function get<T>(path: string): Promise<T> {
  const known = recent.get(path);
  if (known && Date.now() - known.at < 5000) return Promise.resolve(known.answer as T);
  const same = loading.get(path);
  if (same) return same as Promise<T>;
  const mine: Promise<T> = loggedIn<T>(() => sendPatiently(path))
    .then((answer) => {
      // Not when something was saved in the meantime
      if (loading.get(path) === mine) recent.set(path, { answer, at: Date.now() });
      return answer;
    })
    .finally(() => {
      if (loading.get(path) === mine) loading.delete(path);
    });
  loading.set(path, mine);
  return mine;
}

// A PDF made by the server
export const getFile = (path: string) => loggedIn<Uint8Array>(() => sendPatiently(path, { file: true }));

// When this phone last changed something on the server. What was loaded before that is old.
let changedAt = Date.now();
export const lastChange = () => changedAt;
const changing = <T>(send: () => Promise<T>) =>
  send().finally(() => {
    changedAt = Date.now();
    loading.clear(); // what is loading now is from before this change
    recent.clear();
  });

type Unanswered = { save: string; key: string; at: number };
const day = 86_400_000; // as long as the API knows a key

// Saves money. The key lets the API save it only once, also when it is sent again after a lost answer,
// or after the phone closed the app. With an answer the key is used up, so the same amount can be saved twice on purpose.
export async function saveMoney<T>(path: string, body: unknown): Promise<T> {
  const same = path + JSON.stringify(body);
  const before = getSaved<Unanswered>('unanswered');
  const key = before?.save === same && Date.now() - before.at < day ? before.key : newId();
  save('unanswered', { save: same, key, at: Date.now() } satisfies Unanswered);
  try {
    const answer = await changing(() => loggedIn<T>(() => sendPatiently(path, { method: 'POST', body, headers: { 'Idempotency-Key': key } })));
    save('unanswered', undefined);
    return answer;
  } catch (error) {
    if (error instanceof ApiError) save('unanswered', undefined); // the API said no, so nothing was saved
    throw error;
  }
}

// Any other POST. Sent once, so without internet it fails at once.
export const post = <T>(path: string, body: unknown) => changing(() => loggedIn<T>(() => sendOnce(path, { method: 'POST', body })));

export const put = <T>(path: string, body: unknown) => changing(() => loggedIn<T>(() => sendOnce(path, { method: 'PUT', body })));

export const patch = <T>(path: string, body: unknown) => changing(() => loggedIn<T>(() => sendOnce(path, { method: 'PATCH', body })));

export const remove = (path: string, body?: unknown) => changing(() => loggedIn<void>(() => sendOnce(path, { method: 'DELETE', body })));

// The company's new name, for the screens and messages
export function renameCompany(company: string) {
  if (!session) return;
  session = { ...session, company };
  save('session', session);
}

type Me = { user: { fullName: string | null; phone: string | null } };
export async function getMe() {
  const { user } = await get<Me>('/me');
  return { name: user.fullName ?? '', phone: user.phone ?? '' };
}

// PATCH /api/me
export async function saveMe({ name, phone }: { name: string; phone: string }) {
  await patch<Me>('/me', { fullName: name.trim(), phone: phone || null });
  if (!session) return;
  session = { ...session, name: name.trim() };
  save('session', session);
}

// POST /api/password-reset/request: sends an email with a link to choose a new password
export async function askNewPassword(email: string) {
  await wake();
  const answer = await sendOnce('/password-reset/request', { method: 'POST', body: { email } });
  if (answer.status === 429) throw new ApiError(text.login.tooMany, 429);
  read(answer);
}

// DELETE /api/me. An owner's company closes with the account.
export async function deleteAccount(password: string) {
  await loggedIn<void>(() => sendOnce('/me', { method: 'DELETE', body: { password } }));
  await forget();
}

// POST /api/change-password. Renewed first, so 401 can only mean that the current password is wrong.
export async function changePassword(current: string, next: string) {
  await renew();
  const answer = await sendOnce('/change-password', { method: 'POST', body: { currentPassword: current, newPassword: next } });
  if (answer.status === 401) throw new ApiError(text.newPassword.wrong, 401);
  read(answer);
  if (session) session = { ...session, newPassword: false };
  save('session', session);
}

// Logs out on this phone at once, even without internet, and tells the server when it can
export async function endSession() {
  const refreshToken = await readToken();
  if (refreshToken) sendOnce('/logout', { method: 'POST', body: { refreshToken } }).catch(() => {});
  await forget();
}
