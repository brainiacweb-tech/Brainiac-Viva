export type UserRole = "student" | "lecturer" | "admin";
export type LecturerStatus = "pending" | "approved" | "rejected";
export type StudyLevel = "BSc" | "HND" | "MSc" | "MPhil" | "Other";

export interface Profile {
  id: string;
  full_name: string | null;
  email: string | null;
  avatar_url_google: string | null;
  avatar_url: string | null;
  role: UserRole | null;
  lecturer_status: LecturerStatus | null;
  institution_id: string | null;
  department: string | null;
  programme: string | null;
  level: StudyLevel | null;
  is_pro: boolean;
  suspended_at: string | null;
  suspended_reason: string | null;
  onboarded: boolean;
  settings: { voice?: boolean; theme?: "light" | "dark" | "system" };
  created_at: string;
}

export interface Institution {
  id: string;
  name: string;
  country: string;
}
