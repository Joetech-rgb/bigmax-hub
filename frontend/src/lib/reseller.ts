const API = process.env.NEXT_PUBLIC_API_URL;
const TK = "bigmax_reseller_token";

export const getToken = () => { try { return localStorage.getItem(TK); } catch { return null; } };
export function logout() { try { localStorage.removeItem(TK); } catch {} }

export async function login(identifier: string, password: string): Promise<boolean> {
  const res = await fetch(`${API}/reseller/login/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ identifier, password }),
  });
  if (!res.ok) return false;
  const d = await res.json();
  try { localStorage.setItem(TK, d.access); } catch {}
  return true;
}

export async function rget<T>(path: string): Promise<T> {
  const res = await fetch(`${API}${path}`, { headers: { Authorization: `Bearer ${getToken()}` } });
  if (res.status === 401 || res.status === 403) { logout(); throw new Error("unauthorized"); }
  if (!res.ok) throw new Error("request failed");
  return res.json();
}

export async function resellerLoginDetailed(identifier: string, password: string): Promise<{ ok: true } | { ok: false; message: string }> {
  let res: Response;
  try {
    res = await fetch(`${API}/reseller/login/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ identifier: identifier.trim(), password }),
    });
  } catch {
    return { ok: false, message: "Cannot reach the server. Check your connection." };
  }
  if (res.status === 401) return { ok: false, message: "Wrong phone or password, or your account is not approved yet." };
  if (res.status === 429) return { ok: false, message: "Too many attempts. Wait a minute and try again." };
  if (!res.ok) return { ok: false, message: `Server error (${res.status}). Please try again.` };
  const d = await res.json().catch(() => null);
  if (!d?.access) return { ok: false, message: "Unexpected server reply. Try again." };
  try { localStorage.setItem(TK, d.access); } catch {}
  return { ok: true };
}