import { Request } from 'express';

export type UserRole = 'ADMIN' | 'DOCTOR' | 'NURSE' | 'RECEPTIONIST';
export type BedStatus = 'AVAILABLE' | 'OCCUPIED' | 'MAINTENANCE' | 'RESERVED';
export type AdmissionType = 'IPD' | 'OPD';
export type AdmissionStatus = 'ACTIVE' | 'DISCHARGED' | 'TRANSFERRED' | 'LAMA';
export type FormStatus = 'DRAFT' | 'IN_PROGRESS' | 'COMPLETED' | 'LOCKED';
export type SyncOperation = 'CREATE' | 'UPDATE' | 'DELETE';
export type Gender = 'MALE' | 'FEMALE' | 'OTHER';

export interface JwtPayload {
  userId: string;
  username: string;
  role: UserRole;
  entityId: string | null;
}

export interface AuthRequest extends Request {
  user?: JwtPayload;
}

export interface User {
  id: string;
  username: string;
  password_hash: string;
  role: UserRole;
  entity_id: string | null;
  permissions_json: Record<string, string[]>;
  last_login: Date | null;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface Patient {
  id: string;
  mrn: string;
  name: string;
  dob: string | null;
  gender: Gender | null;
  phone: string | null;
  address_json: Record<string, unknown>;
  abha_id: string | null;
  created_at: Date;
  synced_at: Date | null;
  updated_at: Date;
}

export interface Bed {
  id: string;
  ward: string;
  room: string;
  number: string;
  status: BedStatus;
  created_at: Date;
  updated_at: Date;
}

export interface Admission {
  id: string;
  patient_id: string;
  bed_id: string | null;
  doctor_id: string | null;
  type: AdmissionType;
  status: AdmissionStatus;
  admitted_at: Date;
  discharged_at: Date | null;
  created_at: Date;
  updated_at: Date;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
  };
}
