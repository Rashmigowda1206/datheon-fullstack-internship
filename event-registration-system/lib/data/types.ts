export type UserRole = "participant" | "organiser";

export interface SessionUser {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
}

export interface EventItem {
  id: string;
  title: string;
  description: string;
  category: string;
  eventDate: string;
  venue: string;
  capacity: number;
  featured: boolean;
  createdAt: string;
  confirmedCount: number;
  waitlistCount: number;
  availableSeats: number;
  isFull: boolean;
}

export type RegistrationStatus = "confirmed" | "waitlisted" | "cancelled";

export interface RegistrationItem {
  id: string;
  eventId: string;
  eventTitle?: string;
  eventDate?: string;
  venue?: string;
  userId: string | null;
  fullName: string;
  email: string;
  phone: string;
  status: RegistrationStatus;
  waitlistPosition: number | null;
  createdAt: string;
}

export type BackendMode = "supabase" | "local-demo";
