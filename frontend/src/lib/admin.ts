const API = process.env.NEXT_PUBLIC_API_URL;
const TK = "bigmax_staff_token";
const RK = "bigmax_staff_role";

export const getStaffToken = () => { try { return localStorage.getItem(TK); } catch { return null; } };
export const staffRole = () => { try { return localStorage.getItem(RK); } catch { return null; } };
export function staffLogout() { try { localStorage.removeItem(TK); localStorage.removeItem(RK); } catch {} }

export async function staffLogin(identifier: string, password: string): Promise<boolean> {
  const res = await fetch(`${API}/admin/login/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ identifier, password }),
  });
  if (!res.ok) return false;
  const d = await res.json();
  try { localStorage.setItem(TK, d.access); localStorage.setItem(RK, d.role); } catch {}
  return true;
}

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${getStaffToken()}` },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.status === 401) { staffLogout(); window.location.href = "/admin/login"; throw new Error("Session expired"); }
  if (!res.ok) {
    const e = await res.json().catch(() => ({}));
    throw new Error(res.status === 403 ? "Your role cannot do this." : e.detail || "Request failed");
  }
  return res.json();
}

export const aget = <T,>(p: string) => call<T>("GET", p);
export const apost = <T,>(p: string, b?: unknown) => call<T>("POST", p, b ?? {});
export const apatch = <T,>(p: string, b: unknown) => call<T>("PATCH", p, b);
export const adelete = <T,>(p: string) => call<T>("DELETE", p);

export async function adownload(path: string, filename: string) {
  const res = await fetch(`${API}${path}`, { headers: { Authorization: `Bearer ${getStaffToken()}` } });
  if (!res.ok) throw new Error(res.status === 403 ? "Your role cannot do this." : "Export failed");
  const url = URL.createObjectURL(await res.blob());
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

export async function aupload<T>(path: string, field: string, file: File): Promise<T> {
  const fd = new FormData();
  fd.append(field, file);
  const res = await fetch(`${API}${path}`, { method: "POST", headers: { Authorization: `Bearer ${getStaffToken()}` }, body: fd });
  if (res.status === 401) { staffLogout(); window.location.href = "/admin/login"; throw new Error("Session expired"); }
  if (!res.ok) {
    const e = await res.json().catch(() => ({}));
    throw new Error(res.status === 403 ? "Your role cannot do this." : e.detail || "Upload failed");
  }
  return res.json();
}

export function waNumber(phone: string) {
  const d = phone.replace(/\D/g, "");
  return d.startsWith("0") ? "233" + d.slice(1) : d;
}

export type LoginResult = { ok: true; role?: string } | { ok: false; message: string };

export async function staffLoginDetailed(identifier: string, password: string): Promise<LoginResult> {
  let res: Response;
  try {
    res = await fetch(`${API}/admin/login/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ identifier: identifier.trim(), password }),
    });
  } catch {
    return { ok: false, message: "Cannot reach the server. Check that Django is running." };
  }
  if (res.status === 401) return { ok: false, message: "Wrong username or password." };
  if (res.status === 429) return { ok: false, message: "Too many attempts. Wait a minute and try again." };
  if (res.status === 404) return { ok: false, message: "Login service not found. Restart the Django server." };
  if (!res.ok) return { ok: false, message: `Server error (${res.status}). Check the Django window.` };
  const d = await res.json().catch(() => null);
  if (!d?.access) return { ok: false, message: "Unexpected server reply. Try again." };
  try { localStorage.setItem(TK, d.access); localStorage.setItem(RK, d.role); } catch {}
  return { ok: true, role: d.role };
}