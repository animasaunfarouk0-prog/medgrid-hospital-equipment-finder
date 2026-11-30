export type UserRole = 'ADMIN' | 'HOSPITAL_STAFF';

export type AvailabilityStatus = 'AVAILABLE' | 'LIMITED' | 'UNAVAILABLE';

export interface AuthSession {
  token: string;
  role: UserRole;
  hospitalId: number | null;
  email?: string;
}

export interface EquipmentItem {
  id: number;
  name: string;
  category: string | null;
}

export interface HospitalSummary {
  id: number;
  name: string;
  address: string;
  state: string;
  lga: string | null;
  phone: string | null;
  lat: number;
  lng: number;
}

export interface SearchResultItem {
  hospital: HospitalSummary;
  equipment: {
    id: number;
    name: string;
  };
  status: AvailabilityStatus;
  quantity: number | null;
  updatedAt: string;
  isStale: boolean;
  distanceKm: number | null;
}

export interface SearchResponse {
  count: number;
  results: SearchResultItem[];
}

export interface AvailabilityRecord {
  id: number;
  hospitalId: number;
  equipmentId: number;
  status: AvailabilityStatus;
  quantity: number | null;
  updatedAt: string;
  updatedById: number | null;
  equipment: EquipmentItem;
}

export interface HospitalDetail extends HospitalSummary {
  verified: boolean;
  createdAt: string;
  availability: AvailabilityRecord[];
}

export interface SearchParams {
  equipment: string;
  state?: string;
  lat?: number;
  lng?: number;
  radiusKm?: number;
  limit?: number;
}

export interface RegisterHospitalPayload {
  email: string;
  password: string;
  hospitalName: string;
  address: string;
  state: string;
  lga?: string;
  lat: number;
  lng: number;
  phone?: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  role: UserRole;
  hospitalId: number | null;
}

export interface UpdateAvailabilityPayload {
  status: AvailabilityStatus;
  quantity?: number | null;
}
