import { z } from "zod";

export const registerUserSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters.")
    .max(100, "Full name is too long."),
  email: z.string().trim().toLowerCase().email("Enter a valid email address."),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(128, "Password is too long.")
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address."),
  password: z.string().min(1, "Password is required.")
});

export const eventRegistrationSchema = z.object({
  eventId: z.string().trim().min(1, "Please select an event."),
  fullName: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters.")
    .max(100),
  email: z.string().trim().toLowerCase().email("Enter a valid email address."),
  phone: z
    .string()
    .trim()
    .refine(
      (val) => {
        const digits = val.replace(/\D/g, "");
        return /^[+\d\s\-()]+$/.test(val) && digits.length >= 7 && digits.length <= 15;
      },
      { message: "Enter a valid phone number (7–15 digits)." }
    )
});

export const eventUpsertSchema = z.object({
  title: z.string().trim().min(3, "Title must be at least 3 characters.").max(120),
  description: z
    .string()
    .trim()
    .min(10, "Description must be at least 10 characters.")
    .max(1000),
  category: z.string().trim().min(2).max(40),
  eventDate: z
    .string()
    .trim()
    .refine((val) => !Number.isNaN(Date.parse(val)), {
      message: "Enter a valid date and time."
    }),
  venue: z.string().trim().min(3, "Venue is required.").max(160),
  capacity: z.coerce
    .number()
    .int()
    .min(1, "Capacity must be at least 1.")
    .max(5000, "Capacity cannot exceed 5,000."),
  featured: z.boolean().optional().default(false)
});
