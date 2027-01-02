export interface Requirement {
  id: string;
  name: string;
  email: string;
  company: string | null;
  title: string;
  description: string;
  type: "full_time" | "contract" | "one_off";
  tech_stack: string | null;
  timeline: string | null;
  status: "new" | "accepted" | "in_progress" | "completed" | "rejected";
  progress: number;
  created_at: string;
  updated_at: string;
}

export interface Note {
  id: string;
  requirement_id: string;
  content: string;
  created_at: string;
}

export type UserRole = "admin" | "editor" | "client";

export interface LoginResponse {
  access_token: string;
  role: UserRole;
}

export interface UserInfo {
  id: string;
  email: string;
  role: UserRole;
  created_at: string;
}

export interface ClientTestimonialPayload {
  content: string;
  rating: number;
  author_role?: string;
}

export interface InviteInfo {
  email: string;
}

export interface RequirementStatusResponse extends Requirement {
  invite_link?: string | null;
}

export interface Project {
  name: string;
  description: string;
  tech_stack: string[];
  role: string;
}

export interface TechnologyItem {
  name: string;
  category: string;
  description?: string | null;
}

export interface GalleryItem {
  url: string;
  caption: string;
  type: "screenshot" | "architecture";
}

export interface CaseStudy {
  id: string;
  slug: string;
  title: string;
  role: string;
  description: string;
  industry: string;
  live_url?: string | null;
  logo_url?: string | null;
  technologies: TechnologyItem[];
  featured: boolean;
  metrics?: {
    value: string;
    label: string;
  }[];
  problem?: string;
  solution?: string;
  role_description?: string;
  key_features?: string[];
  architecture?: string;
  challenges?: string;
  impact?: string;
  gallery?: GalleryItem[];
  visual: {
    color: string;
    icon: string;
  };
  display_order: number;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface CaseStudyFormData {
  slug: string;
  title: string;
  role: string;
  description: string;
  industry: string;
  live_url: string;
  logo_url: string;
  technologies: TechnologyItem[];
  featured: boolean;
  metrics: { value: string; label: string }[];
  problem: string;
  solution: string;
  role_description: string;
  key_features: string[];
  architecture: string;
  challenges: string;
  impact: string;
  gallery: GalleryItem[];
  display_order: number;
  is_active: boolean;
}

export interface Service {
  id: string;
  slug: string;
  title: string;
  description: string;
  icon: string;
  tags: string[];
  created_at?: string;
  updated_at?: string;
}

export type TestimonialStatus = "pending" | "approved" | "rejected";

/** An approved testimonial, as shown on the public site. */
export interface Testimonial {
  id: string;
  name: string;
  role: string;
  company: string;
  photo: string | null;
  testimonial_text: string;
  project: { title: string; slug: string; live_url?: string | null } | null;
  created_at: string;
}

/** An unused invite link has a token but no name, role, company or text. */
export interface AdminTestimonial {
  id: string;
  name: string | null;
  role: string | null;
  company: string | null;
  photo: string | null;
  testimonial_text: string | null;
  linkedin_url: string | null;
  rating: number | null;
  project_id: string | null;
  status: TestimonialStatus;
  token: string | null;
  verified: boolean;
  created_at: string;
}

export interface SiteContent {
  id: string;
  key: string;
  title?: string;
  content: string;
  metadata?: Record<string, unknown>;
  created_at?: string;
  updated_at?: string;
}

export interface SiteContentFormData {
  key: string;
  title?: string;
  content: string;
  metadata?: Record<string, unknown>;
}
