export type EnquiryType =
  | 'contacts'
  | 'hero'
  | 'bootcamps'
  | 'internships'
  | 'services'
  | 'chatbot-leads';

export type EnquiryStatus = 'new' | 'contacted' | 'in_progress' | 'converted' | 'closed';

export interface AdminUser {
  id: number;
  name: string;
  email: string;
  role: string;
}

export interface EnquiryRecord {
  id: number;
  status: EnquiryStatus;
  admin_notes?: string | null;
  ip_address?: string | null;
  created_at: string;
  updated_at?: string;
  name?: string;
  full_name?: string;
  email: string;
  phone?: string;
  mobile?: string;
  contact_number?: string;
  interest?: string;
  message?: string;
  graduation_year?: string;
  job_title?: string;
  occupation?: string;
  bootcamp?: string;
  call_time?: string;
  dob?: string;
  education?: string;
  college_name?: string;
  field_of_study?: string;
  city?: string;
  notes?: string;
  course_pursuing?: string;
  semester_year?: string;
  internship_program?: string;
  skills?: string[];
  skill_level?: string;
  company_name?: string;
  address?: string;
  service?: string;
  logo_url?: string | null;
}

export interface ProgramRecord {
  id: number;
  title: string;
  slug: string;
  category: 'course' | 'bootcamp' | 'internship' | 'service';
  level?: string | null;
  duration?: string | null;
  description?: string | null;
  technologies?: string[];
  is_active: boolean;
  sort_order: number;
  created_at?: string;
}

export interface EnquiryStats {
  total: number;
  new: number;
  by_type: Record<EnquiryType, { total: number; new: number }>;
}

export interface PaginatedResponse<T> {
  data: T[];
  current_page: number;
  last_page: number;
  total: number;
}

const API_BASE =
  (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ||
  'http://127.0.0.1:8000/api';
const TOKEN_KEY = 'bn_admin_token';
const USER_KEY = 'bn_admin_user';

export function getApiBase(): string {
  return API_BASE;
}

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function getStoredUser(): AdminUser | null {
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AdminUser;
  } catch {
    return null;
  }
}

export function clearAdminSession(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  localStorage.removeItem('bn_admin_mode');
}

export function safeParseJson<T = unknown>(text: string): T | null {
  try {
    return JSON.parse(text) as T;
  } catch {
    // Strip any stray PHP startup notice emitted before JSON on Windows/XAMPP file uploads
    const start = text.indexOf('{');
    const end = text.lastIndexOf('}');
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(text.slice(start, end + 1)) as T;
      } catch {
        return null;
      }
    }
    return null;
  }
}

async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (!(options.body instanceof FormData) && options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const rawText = await res.text();
  const json = safeParseJson<Record<string, unknown>>(rawText);

  if (res.status === 401 && path !== '/admin/login') {
    clearAdminSession();
    throw new Error('Session expired. Please login again.');
  }

  if (!res.ok) {
    const errMsg = (typeof json?.message === 'string' && json.message) || `Request failed (${res.status})`;
    throw new Error(errMsg);
  }
  if (!json) {
    throw new Error('Server returned an invalid response.');
  }
  return json as T;
}

export async function loginAdmin(email: string, password: string): Promise<AdminUser> {
  const res = await apiFetch<{ success: boolean; token: string; user: AdminUser }>('/admin/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  localStorage.setItem(TOKEN_KEY, res.token);
  localStorage.setItem(USER_KEY, JSON.stringify(res.user));
  localStorage.removeItem('bn_admin_mode');
  return res.user;
}

export async function logoutAdmin(): Promise<void> {
  if (getStoredToken()) {
    try {
      await apiFetch('/admin/logout', { method: 'POST' });
    } catch {
      // Ignore network errors during logout
    }
  }
  clearAdminSession();
}

export async function fetchStats(): Promise<EnquiryStats> {
  const res = await apiFetch<{ success: boolean; data: EnquiryStats }>('/admin/enquiries/stats');
  return res.data;
}

export async function fetchEnquiries(
  type: EnquiryType,
  params: { status?: string; search?: string; page?: number; per_page?: number } = {}
): Promise<PaginatedResponse<EnquiryRecord>> {
  const qs = new URLSearchParams();
  if (params.status && params.status !== 'all') qs.set('status', params.status);
  if (params.search?.trim()) qs.set('search', params.search.trim());
  if (params.page) qs.set('page', String(params.page));
  qs.set('per_page', String(params.per_page ?? 20));

  const res = await apiFetch<{ success: boolean; data: PaginatedResponse<EnquiryRecord> }>(
    `/admin/enquiries/${type}?${qs.toString()}`
  );
  return res.data;
}

export async function updateEnquiry(
  type: EnquiryType,
  id: number,
  payload: { status?: EnquiryStatus; admin_notes?: string }
): Promise<EnquiryRecord> {
  const res = await apiFetch<{ success: boolean; data: EnquiryRecord }>(`/admin/enquiries/${type}/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function deleteEnquiry(type: EnquiryType, id: number): Promise<void> {
  await apiFetch(`/admin/enquiries/${type}/${id}`, { method: 'DELETE' });
}

export async function exportEnquiriesCsv(type: EnquiryType): Promise<void> {
  const token = getStoredToken();
  const res = await fetch(`${API_BASE}/admin/enquiries/${type}/export`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) throw new Error('Failed to export CSV');
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `bn-intelhub-${type}-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function fetchPrograms(category?: string, search?: string): Promise<ProgramRecord[]> {
  const qs = new URLSearchParams();
  if (category && category !== 'all') qs.set('category', category);
  if (search?.trim()) qs.set('search', search.trim());
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  const res = await apiFetch<{ success: boolean; data: ProgramRecord[] }>(`/admin/programs${suffix}`);
  return res.data;
}

export async function createProgram(payload: Partial<ProgramRecord>): Promise<ProgramRecord> {
  const res = await apiFetch<{ success: boolean; data: ProgramRecord }>('/admin/programs', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function updateProgram(id: number, payload: Partial<ProgramRecord>): Promise<ProgramRecord> {
  const res = await apiFetch<{ success: boolean; data: ProgramRecord }>(`/admin/programs/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function deleteProgram(id: number): Promise<void> {
  await apiFetch(`/admin/programs/${id}`, { method: 'DELETE' });
}

export interface SmtpSettings {
  host: string;
  port: string;
  encryption: 'tls' | 'ssl' | 'none';
  username: string;
  password?: string;
  has_password?: boolean;
  from_address: string;
  from_name: string;
}

export async function changeAdminPassword(payload: {
  current_password: string;
  new_password: string;
  new_password_confirmation: string;
}): Promise<string> {
  const res = await apiFetch<{ success: boolean; message: string }>('/admin/settings/password', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return res.message;
}

export async function fetchSmtpSettings(): Promise<SmtpSettings> {
  const res = await apiFetch<{ success: boolean; data: SmtpSettings }>('/admin/settings/smtp');
  return res.data;
}

export async function saveSmtpSettings(payload: SmtpSettings): Promise<{ message: string; has_password: boolean }> {
  const res = await apiFetch<{ success: boolean; message: string; has_password: boolean }>('/admin/settings/smtp', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return { message: res.message, has_password: res.has_password };
}

export async function sendTestSmtpEmail(toEmail: string): Promise<string> {
  const res = await apiFetch<{ success: boolean; message: string }>('/admin/settings/smtp/test', {
    method: 'POST',
    body: JSON.stringify({ to_email: toEmail }),
  });
  return res.message;
}

export interface SlotBookingConfig {
  enabled: boolean;
  button_label: string;
  amount: number;
  countdown_end: string;
  upi_id: string;
  qr_url: string | null;
  course_ids: number[];
  courses: Array<{ id: number; title: string; category: string; duration?: string | null }>;
}

export interface SlotBookingRecord {
  id: number;
  name: string;
  email: string;
  mobile: string;
  college_or_company?: string | null;
  course_name: string;
  amount: number;
  screenshot_url: string | null;
  status: 'pending' | 'confirmed' | 'rejected';
  admin_notes?: string | null;
  confirmed_at?: string | null;
  created_at: string;
}

export async function fetchAdminSlotConfig(): Promise<SlotBookingConfig> {
  const res = await apiFetch<{ success: boolean; data: SlotBookingConfig }>('/admin/slot-booking/config');
  return res.data;
}

export async function saveAdminSlotConfig(formData: FormData): Promise<{ message: string; data: SlotBookingConfig }> {
  const res = await apiFetch<{ success: boolean; message: string; data: SlotBookingConfig }>('/admin/slot-booking/config', {
    method: 'POST',
    body: formData,
  });
  return { message: res.message, data: res.data };
}

export async function fetchAdminSlotBookings(): Promise<SlotBookingRecord[]> {
  const res = await apiFetch<{ success: boolean; data: SlotBookingRecord[] }>('/admin/slot-bookings');
  return res.data;
}

export async function updateSlotBookingStatus(
  id: number,
  payload: { status: 'pending' | 'confirmed' | 'rejected'; admin_notes?: string; send_mail?: boolean }
): Promise<{ message: string; data: SlotBookingRecord }> {
  const res = await apiFetch<{ success: boolean; message: string; data: SlotBookingRecord }>(
    `/admin/slot-bookings/${id}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }
  );
  return { message: res.message, data: res.data };
}

export async function deleteSlotBooking(id: number): Promise<void> {
  await apiFetch(`/admin/slot-bookings/${id}`, { method: 'DELETE' });
}

export interface NotificationItem {
  id: number;
  type: 'book-slot' | EnquiryType;
  label: string;
  name: string;
  detail: string;
  created_at: string;
}

export async function fetchAdminNotifications(): Promise<{
  unread_count: number;
  data: NotificationItem[];
}> {
  const res = await apiFetch<{
    success: boolean;
    unread_count: number;
    data: NotificationItem[];
  }>('/admin/notifications');
  return { unread_count: res.unread_count, data: res.data };
}
