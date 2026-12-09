export type Role = "ADMIN_MVUGIRA" | "PARTNER" | "BENEFICIARY";

export type ReportStatus = "RECEIVED" | "IN_PROGRESS" | "REFERRED" | "CLOSED";

export type Sector = "SCHOOL" | "ACADEMIC" | "PROFESSIONAL" | "RELIGIOUS" | "COMMUNITY" | "OTHER";

export interface AuthUser {
  id: number;
  username: string;
  email: string;
  full_name: string;
  phone: string;
  role: Role;
  organization: number | null;
  organization_name: string | null;
  is_active: boolean;
  is_staff: boolean;
  /** Seul critère d'administration côté frontend (jamais `is_staff`). */
  is_admin_mvugira: boolean;
  date_joined: string;
}

export interface PartnerOrganization {
  id: number;
  name: string;
  kind: "NGO" | "POLICE" | "HEALTH" | "LEGAL" | "OTHER";
  description: string;
  contact_email: string;
  contact_phone: string;
  province: string;
  is_active: boolean;
  members_count: number;
  created_at: string;
  updated_at: string;
}

export interface Evidence {
  id: number;
  media_type: "IMAGE" | "VIDEO" | "AUDIO" | "DOCUMENT";
  /** Plus envoyé par l'API (nom d'origine jamais conservé, tâche 13 bis). */
  original_name?: string;
  size: number;
  metadata_stripped: boolean;
  url: string | null;
  created_at: string;
}

export interface StatusHistoryItem {
  id: number;
  from_status: string;
  to_status: ReportStatus;
  note?: string;
  is_internal?: boolean;
  changed_by_name?: string | null;
  created_at: string;
}

export interface AdminReport {
  id: number;
  tracking_code: string;
  status: ReportStatus;
  sector: Sector;
  category: string;
  province: string;
  commune: string;
  is_anonymous: boolean;
  assigned_organization: number | null;
  assigned_organization_name: string | null;
  description?: string;
  reporter_name?: string;
  reporter_contact?: string;
  consent_to_contact?: boolean;
  assigned_by_name?: string | null;
  assigned_at?: string | null;
  evidences?: Evidence[];
  history?: StatusHistoryItem[];
  created_at: string;
  updated_at: string;
}

export type PartnerReport = AdminReport;

export interface TrackingHistoryItem {
  status: ReportStatus;
  at: string;
  /** Message du partenaire à la victime ; chaîne vide s'il n'y en a pas. */
  message: string;
}

/** Vue publique renvoyée par `POST /public/reports/track/`. */
export interface TrackingReport {
  tracking_code: string;
  status: ReportStatus;
  handled_by_partner: boolean;
  created_at: string;
  updated_at: string;
  history: TrackingHistoryItem[];
}

export interface Paginated<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface AdminStats {
  total: number;
  unassigned: number;
  by_status: Partial<Record<ReportStatus, number>>;
}
