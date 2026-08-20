// Shared CRM auth utilities — JWT, password hashing, admin verification, rate limiting.
// Used by crmAuth and populatePoliticos backend functions.

// Deno Web Crypto caps PBKDF2 at 100000 iterations — using the maximum supported.
const PBKDF2_ITERATIONS = 100000;
const TOKEN_TTL_SECONDS = 8 * 60 * 60; // 8 hours

// --- Base64URL helpers ---
function base64UrlEncode(bytes: ArrayBuffer | Uint8Array): string {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let binary = '';
  for (let i = 0; i < arr.length; i++) binary += String.fromCharCode(arr[i]);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlDecode(str: string): Uint8Array {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(padded);
  const arr = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) arr[i] = binary.charCodeAt(i);
  return arr;
}

// --- JWT (HS256) ---
export async function signJWT(payload: any, secret: string): Promise<string> {
  const enc = new TextEncoder();
  const header = { alg: 'HS256', typ: 'JWT' };
  const headerB64 = base64UrlEncode(enc.encode(JSON.stringify(header)));
  const now = Math.floor(Date.now() / 1000);
  const fullPayload = { ...payload, iat: now, exp: now + TOKEN_TTL_SECONDS };
  const payloadB64 = base64UrlEncode(enc.encode(JSON.stringify(fullPayload)));
  const signingInput = `${headerB64}.${payloadB64}`;
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(signingInput));
  const sigB64 = base64UrlEncode(sig);
  return `${signingInput}.${sigB64}`;
}

export async function verifyJWT(token: string, secret: string): Promise<any | null> {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [headerB64, payloadB64, sigB64] = parts;
    const signingInput = `${headerB64}.${payloadB64}`;
    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
    const sig = base64UrlDecode(sigB64);
    const valid = await crypto.subtle.verify('HMAC', key, sig, enc.encode(signingInput));
    if (!valid) return null;
    const payload = JSON.parse(new TextDecoder().decode(base64UrlDecode(payloadB64)));
    const now = Math.floor(Date.now() / 1000);
    if (payload.exp && payload.exp < now) return null;
    return payload;
  } catch {
    return null;
  }
}

// --- Password hashing ---
export async function hashPassword(password: string, salt: string, iterations: number = PBKDF2_ITERATIONS): Promise<string> {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey('raw', enc.encode(password), { name: 'PBKDF2' }, false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: enc.encode(salt), iterations, hash: 'SHA-256' },
    keyMaterial, 256
  );
  return Array.from(new Uint8Array(bits)).map(b => b.toString(16).padStart(2, '0')).join('');
}

export function generateSalt(): string {
  const arr = new Uint8Array(16);
  crypto.getRandomValues(arr);
  return Array.from(arr).map(b => b.toString(16).padStart(2, '0')).join('');
}

export function generateRandomPassword(length: number = 16): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*';
  const arr = new Uint8Array(length);
  crypto.getRandomValues(arr);
  return Array.from(arr).map(b => chars[b % chars.length]).join('');
}

// --- Sanitize colaborador (remove sensitive fields) ---
export function sanitize(c: any): any {
  if (!c) return null;
  const { senha_hash, senha_salt, ...safe } = c;
  return safe;
}

// --- Verify admin from JWT token ---
export async function verifyAdminFromToken(
  svc: any,
  token: string | undefined,
  secret: string
): Promise<{ ok: true; colaborador_id: string } | { ok: false; response: Response }> {
  if (!token) {
    return { ok: false, response: Response.json({ error: 'Token não fornecido' }, { status: 401 }) };
  }
  const payload = await verifyJWT(token, secret);
  if (!payload) {
    return { ok: false, response: Response.json({ error: 'Token inválido ou expirado' }, { status: 401 }) };
  }
  if (payload.role !== 'admin' || payload.status !== 'aprovado') {
    return { ok: false, response: Response.json({ error: 'Acesso restrito a administradores' }, { status: 403 }) };
  }
  // Re-verify the colaborador still exists and is still admin (token may be stale)
  try {
    const colaborador = await svc.entities.Colaborador.get(payload.colaborador_id);
    if (!colaborador || colaborador.role !== 'admin' || colaborador.status !== 'aprovado') {
      return { ok: false, response: Response.json({ error: 'Acesso restrito a administradores' }, { status: 403 }) };
    }
    return { ok: true, colaborador_id: payload.colaborador_id };
  } catch {
    return { ok: false, response: Response.json({ error: 'Não autorizado' }, { status: 401 }) };
  }
}

// --- Verify any authenticated user from JWT token (admin, gestor, or user) ---
export async function verifyUserFromToken(
  svc: any,
  token: string | undefined,
  secret: string
): Promise<{ ok: true; colaborador_id: string; role: string; colaborador: any } | { ok: false; response: Response }> {
  if (!token) {
    return { ok: false, response: Response.json({ error: 'Token não fornecido' }, { status: 401 }) };
  }
  const payload = await verifyJWT(token, secret);
  if (!payload) {
    return { ok: false, response: Response.json({ error: 'Token inválido ou expirado' }, { status: 401 }) };
  }
  if (payload.status !== 'aprovado') {
    return { ok: false, response: Response.json({ error: 'Usuário não aprovado' }, { status: 403 }) };
  }
  try {
    const colaborador = await svc.entities.Colaborador.get(payload.colaborador_id);
    if (!colaborador || colaborador.status !== 'aprovado') {
      return { ok: false, response: Response.json({ error: 'Não autorizado' }, { status: 401 }) };
    }
    return { ok: true, colaborador_id: payload.colaborador_id, role: colaborador.role, colaborador };
  } catch {
    return { ok: false, response: Response.json({ error: 'Não autorizado' }, { status: 401 }) };
  }
}

// --- Check if role has manager-level access (admin or gestor = global visibility) ---
export function isManager(role: string): boolean {
  return role === 'admin' || role === 'gestor';
}

// --- Rate limiting (in-memory, per nome_usuario) ---
const loginAttempts = new Map<string, { count: number; firstAttempt: number; blockedUntil: number }>();
const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000;
const BLOCK_MS = 15 * 60 * 1000;

export function isRateLimited(nome_usuario: string): boolean {
  const now = Date.now();
  const record = loginAttempts.get(nome_usuario);
  return !!(record && record.blockedUntil > now);
}

export function recordFailedAttempt(nome_usuario: string): void {
  const now = Date.now();
  let record = loginAttempts.get(nome_usuario);
  if (!record || (now - record.firstAttempt) > WINDOW_MS) {
    record = { count: 0, firstAttempt: now, blockedUntil: 0 };
  }
  record.count++;
  if (record.count >= MAX_ATTEMPTS) {
    record.blockedUntil = now + BLOCK_MS;
  }
  loginAttempts.set(nome_usuario, record);
}

export function resetAttempts(nome_usuario: string): void {
  loginAttempts.delete(nome_usuario);
}

export { PBKDF2_ITERATIONS, LEGACY_ITERATIONS };