/** Mirrors the backend DTOs (Hirely .NET microservices). */

export type Role = 'admin' | 'employer' | 'jobseeker';

export const WORK_MODELS = ['Office', 'Hybrid', 'Home'] as const;
export type WorkModel = (typeof WORK_MODELS)[number];

export const SENIORITIES = ['Junior', 'Intermediate', 'Senior'] as const;
export type Seniority = (typeof SENIORITIES)[number];

export const APPLICATION_STATUSES = ['Pending', 'Accepted', 'Rejected', 'Withdrawn'] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export interface PaginatedList<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
}

export interface JobPost {
  id: string;
  title: string;
  description: string;
  location: string;
  companyId: string;
  companyName: string;
  validUntil: string | null;
  coverLetter: boolean;
  workModel: WorkModel;
  seniority: Seniority;
  requiredTechnologies: string[];
  isActive: boolean;
  userId: string;
}

/** Body of POST /jobpost. Enums are sent as their numeric value. */
export interface CreateJobPostRequest {
  title: string;
  description: string;
  location: string;
  companyId: string;
  validUntil: string | null;
  coverLetter: boolean;
  workModel: number;
  seniority: number;
  requiredTechnologies: string[];
}

/** Body of PUT /jobpost/{id}: every field is optional. */
export type UpdateJobPostRequest = Partial<Omit<CreateJobPostRequest, 'companyId'>>;

export interface JobPostQuery {
  page?: number;
  pageSize?: number;
  search?: string;
  technologyIds?: string[];
  sortBy?: 'newest' | 'expiring';
}

export interface Company {
  id: string;
  name: string;
  description: string;
  location: string;
  pib: string;
  createdBy?: string | null;
  createdByEmail?: string | null;
}

export interface CompanyRequest {
  name: string;
  description: string;
  location: string;
  pib: string;
}

export interface Technology {
  id: string;
  name: string;
}

export interface JobApplication {
  id: string;
  resumeUrl?: string | null;
  coverLetter?: string | null;
  submittedAt: string;
  jobPostId: string;
  userId?: string | null;
  email?: string | null;
  status: ApplicationStatus;
  jobPostTitle?: string | null;
}

export interface NotificationMessage {
  type: 'ApplicationSubmitted' | 'NewApplicationForJob' | string;
  message: string;
  jobPostId: string;
  timestamp: string;
}

/** Backend enums are serialized either as numbers or as names: accept both. */
export function enumName<T extends string>(value: unknown, names: readonly T[]): T {
  if (typeof value === 'number') return names[value] ?? names[0];
  const match = names.find((n) => n.toLowerCase() === String(value).toLowerCase());
  return match ?? names[0];
}

export function normalizeJobPost(raw: any): JobPost {
  return {
    ...raw,
    workModel: enumName(raw.workModel, WORK_MODELS),
    seniority: enumName(raw.seniority, SENIORITIES),
    requiredTechnologies: raw.requiredTechnologies ?? [],
  };
}

export function normalizeApplication(raw: any): JobApplication {
  return { ...raw, status: enumName(raw.status, APPLICATION_STATUSES) };
}
