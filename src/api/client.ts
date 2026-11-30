import type {
  AuthSession,
  AvailabilityRecord,
  EquipmentItem,
  HospitalDetail,
  LoginPayload,
  LoginResponse,
  RegisterHospitalPayload,
  SearchParams,
  SearchResponse,
  UpdateAvailabilityPayload,
} from '../types/api';

const STORAGE_AUTH_KEY = 'medgrid_auth_session';

const API_BASE_URL = (
  (typeof import.meta.env.VITE_API_BASE_URL === 'string' &&
    import.meta.env.VITE_API_BASE_URL.trim()) ||
  'http://localhost:5001'
).replace(/\/+$/, '');

export class ApiError extends Error {
  status: number;
  isNetworkError: boolean;

  constructor(message: string, status = 0, isNetworkError = false) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.isNetworkError = isNetworkError;
  }
}

export function getStoredSession(): AuthSession | null {
  try {
    const raw = localStorage.getItem(STORAGE_AUTH_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthSession;
    if (!parsed || typeof parsed.token !== 'string' || !parsed.role) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function setStoredSession(session: AuthSession | null): void {
  try {
    if (!session) {
      localStorage.removeItem(STORAGE_AUTH_KEY);
    } else {
      localStorage.setItem(STORAGE_AUTH_KEY, JSON.stringify(session));
    }
  } catch {
    // Ignore storage errors
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null,
  onUnauthorized?: () => void
): Promise<T> {
  const url = `${API_BASE_URL}${path}`;
  const headers = new Headers(options.headers);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  let response: Response;
  try {
    response = await fetch(url, {
      ...options,
      headers,
    });
  } catch {
    throw new ApiError(
      'Unable to reach the hospital directory service right now. Please try again in a moment.',
      0,
      true
    );
  }

  let data: unknown = null;
  const contentType = (response.headers.get('content-type') || '').toLowerCase();
  if (contentType.includes('application/json')) {
    try {
      data = await response.json();
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    const errorMessage =
      data &&
      typeof data === 'object' &&
      'error' in data &&
      typeof (data as { error: unknown }).error === 'string'
        ? (data as { error: string }).error
        : 'Something went wrong while completing your request.';

    if (response.status === 401 && onUnauthorized) {
      onUnauthorized();
    }

    throw new ApiError(errorMessage, response.status, false);
  }

  if (data === null || data === undefined) {
    throw new ApiError(
      'Unable to reach the hospital directory service right now. Please try again in a moment.',
      response.status,
      true
    );
  }

  return data as T;
}

export const apiClient = {
  searchEquipment(params: SearchParams) {
    const qs = new URLSearchParams();
    qs.set('equipment', params.equipment.trim());
    if (params.state && params.state.trim()) {
      qs.set('state', params.state.trim());
    }
    if (typeof params.lat === 'number' && typeof params.lng === 'number') {
      qs.set('lat', String(params.lat));
      qs.set('lng', String(params.lng));
    }
    if (typeof params.radiusKm === 'number' && !Number.isNaN(params.radiusKm)) {
      qs.set('radiusKm', String(params.radiusKm));
    }
    if (typeof params.limit === 'number' && !Number.isNaN(params.limit)) {
      qs.set('limit', String(params.limit));
    }
    return request<SearchResponse>(`/api/search?${qs.toString()}`);
  },

  listEquipment(category?: string) {
    const qs = new URLSearchParams();
    if (category && category.trim()) {
      qs.set('category', category.trim());
    }
    const query = qs.toString();
    return request<EquipmentItem[]>(`/api/equipment${query ? `?${query}` : ''}`);
  },
  
    createEquipment(
    payload: { name: string; category?: string },
    token: string,
    onUnauthorized?: () => void
  ) {
    return request<EquipmentItem>(
      '/api/equipment',
      { method: 'POST', body: JSON.stringify(payload) },
      token,
      onUnauthorized
    );
  },

  getHospitalById(id: number) {
    return request<HospitalDetail>(`/api/hospitals/${id}`);
  },

  registerHospital(payload: RegisterHospitalPayload) {
    return request<{ message: string }>('/api/auth/register-hospital', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  login(payload: LoginPayload) {
    return request<LoginResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getMyAvailability(token: string, onUnauthorized?: () => void) {
    return request<AvailabilityRecord[]>(
      '/api/availability/mine',
      { method: 'GET' },
      token,
      onUnauthorized
    );
  },

  updateAvailability(
    equipmentId: number,
    payload: UpdateAvailabilityPayload,
    token: string,
    onUnauthorized?: () => void
  ) {
    return request<AvailabilityRecord>(
      `/api/availability/${equipmentId}`,
      {
        method: 'PUT',
        body: JSON.stringify(payload),
      },
      token,
      onUnauthorized
    );
  },
};
