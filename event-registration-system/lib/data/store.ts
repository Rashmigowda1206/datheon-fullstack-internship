import { isSupabaseConfigured, createSupabaseServerClient } from "../supabase/server";
import {
  AppError,
  localCancelAndPromote,
  localCreateEvent,
  localGetEventById,
  localListAllRegistrations,
  localListEvents,
  localListUserRegistrations,
  localRegisterForEvent,
  localUpdateEvent
} from "./localDb";
import type { BackendMode, EventItem, RegistrationItem, SessionUser } from "./types";

export function getBackendMode(): BackendMode {
  return isSupabaseConfigured() ? "supabase" : "local-demo";
}

function mapSupabaseEvent(row: Record<string, unknown>, confirmedCount: number, waitlistCount: number): EventItem {
  const capacity = Number(row.capacity);
  return {
    id: String(row.id),
    title: String(row.title),
    description: String(row.description),
    category: String(row.category),
    eventDate: String(row.event_date),
    venue: String(row.venue),
    capacity,
    featured: Boolean(row.featured),
    createdAt: String(row.created_at),
    confirmedCount,
    waitlistCount,
    availableSeats: Math.max(capacity - confirmedCount, 0),
    isFull: confirmedCount >= capacity
  };
}

export async function listEvents(category?: string): Promise<EventItem[]> {
  if (!isSupabaseConfigured()) {
    return localListEvents(category);
  }

  const supabase = await createSupabaseServerClient();
  let query = supabase.from("events").select("*").order("event_date", { ascending: true });
  if (category && category !== "All") {
    query = query.eq("category", category);
  }
  const { data: events, error } = await query;
  if (error) throw new AppError(500, error.message, "DB_ERROR");

  // Note: for accurate public seat counts without exposing PII, use an aggregate query or RPC in production.
  const { data: counts } = await supabase
    .from("registrations")
    .select("event_id, status")
    .in("status", ["confirmed", "waitlisted"]);

  const confirmedMap = new Map<string, number>();
  const waitlistMap = new Map<string, number>();
  for (const r of counts || []) {
    const eid = String(r.event_id);
    if (r.status === "confirmed") confirmedMap.set(eid, (confirmedMap.get(eid) || 0) + 1);
    if (r.status === "waitlisted") waitlistMap.set(eid, (waitlistMap.get(eid) || 0) + 1);
  }

  return (events || []).map((e) =>
    mapSupabaseEvent(e, confirmedMap.get(String(e.id)) || 0, waitlistMap.get(String(e.id)) || 0)
  );
}

export async function getEventById(id: string): Promise<EventItem | null> {
  if (!isSupabaseConfigured()) {
    return localGetEventById(id);
  }
  const events = await listEvents();
  return events.find((e) => e.id === id) || null;
}

export async function registerForEvent(input: {
  eventId: string;
  userId: string | null;
  fullName: string;
  email: string;
  phone: string;
}): Promise<{ registration: RegistrationItem; event: EventItem }> {
  if (!isSupabaseConfigured()) {
    return localRegisterForEvent(input);
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("register_for_event", {
    p_event_id: input.eventId,
    p_full_name: input.fullName,
    p_email: input.email,
    p_phone: input.phone,
    p_user_id: input.userId
  });

  if (error) {
    if (error.code === "23505" || /DUPLICATE_REGISTRATION/i.test(error.message)) {
      throw new AppError(
        409,
        "This email is already registered for this event.",
        "DUPLICATE_REGISTRATION"
      );
    }
    if (error.code === "P0002" || /EVENT_NOT_FOUND/i.test(error.message)) {
      throw new AppError(404, "Selected event does not exist.", "EVENT_NOT_FOUND");
    }
    throw new AppError(500, error.message, "DB_ERROR");
  }

  const r = data.registration;
  const event = await getEventById(input.eventId);
  return {
    registration: {
      id: r.id,
      eventId: r.event_id,
      userId: r.user_id,
      fullName: r.full_name,
      email: r.email,
      phone: r.phone,
      status: r.status,
      waitlistPosition: r.waitlist_position,
      createdAt: r.created_at
    },
    event: event!
  };
}

export async function listUserRegistrations(user: SessionUser): Promise<RegistrationItem[]> {
  if (!isSupabaseConfigured()) {
    return localListUserRegistrations(user);
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("registrations")
    .select("*, events(title, event_date, venue)")
    .eq("user_id", user.id)
    .neq("status", "cancelled")
    .order("created_at", { ascending: false });

  if (error) throw new AppError(500, error.message, "DB_ERROR");
  return (data || []).map((row) => ({
    id: row.id,
    eventId: row.event_id,
    eventTitle: row.events?.title,
    eventDate: row.events?.event_date,
    venue: row.events?.venue,
    userId: row.user_id,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
    status: row.status,
    waitlistPosition: row.waitlist_position,
    createdAt: row.created_at
  }));
}

export async function listAllRegistrations(search?: string): Promise<RegistrationItem[]> {
  if (!isSupabaseConfigured()) {
    return localListAllRegistrations(search);
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("registrations")
    .select("*, events(title, event_date, venue)")
    .order("created_at", { ascending: true });

  if (error) throw new AppError(500, error.message, "DB_ERROR");
  const q = search?.trim().toLowerCase() || "";
  return (data || [])
    .map((row) => ({
      id: row.id,
      eventId: row.event_id,
      eventTitle: row.events?.title,
      eventDate: row.events?.event_date,
      venue: row.events?.venue,
      userId: row.user_id,
      fullName: row.full_name,
      email: row.email,
      phone: row.phone,
      status: row.status,
      waitlistPosition: row.waitlist_position,
      createdAt: row.created_at
    }))
    .filter((r) =>
      q
        ? r.fullName.toLowerCase().includes(q) ||
          r.email.toLowerCase().includes(q) ||
          (r.eventTitle || "").toLowerCase().includes(q)
        : true
    );
}

export async function createEvent(input: {
  title: string;
  description: string;
  category: string;
  eventDate: string;
  venue: string;
  capacity: number;
  featured: boolean;
}): Promise<EventItem> {
  if (!isSupabaseConfigured()) {
    return localCreateEvent(input);
  }
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("events")
    .insert({
      title: input.title,
      description: input.description,
      category: input.category,
      event_date: new Date(input.eventDate).toISOString(),
      venue: input.venue,
      capacity: input.capacity,
      featured: input.featured
    })
    .select()
    .single();
  if (error) throw new AppError(500, error.message, "DB_ERROR");
  return mapSupabaseEvent(data, 0, 0);
}

export async function updateEvent(
  id: string,
  input: {
    title: string;
    description: string;
    category: string;
    eventDate: string;
    venue: string;
    capacity: number;
    featured: boolean;
  }
): Promise<EventItem> {
  if (!isSupabaseConfigured()) {
    return localUpdateEvent(id, input);
  }
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("events")
    .update({
      title: input.title,
      description: input.description,
      category: input.category,
      event_date: new Date(input.eventDate).toISOString(),
      venue: input.venue,
      capacity: input.capacity,
      featured: input.featured
    })
    .eq("id", id)
    .select()
    .single();
  if (error) throw new AppError(500, error.message, "DB_ERROR");
  return (await getEventById(data.id))!;
}

export async function cancelRegistration(registrationId: string, actor: SessionUser) {
  if (!isSupabaseConfigured()) {
    return localCancelAndPromote(registrationId, actor);
  }
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("cancel_registration_and_promote", {
    p_registration_id: registrationId
  });
  if (error) {
    if (error.code === "42501") throw new AppError(403, "Forbidden.", "FORBIDDEN");
    if (error.code === "P0002") throw new AppError(404, "Registration not found.", "NOT_FOUND");
    throw new AppError(500, error.message, "DB_ERROR");
  }
  return data;
}
