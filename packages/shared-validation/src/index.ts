import { z } from "zod";

export const TransactionTypeSchema = z.enum([
  "sale",
  "rent",
  "shortlet",
  "lease",
  "joint_venture",
]);

export const CurrencyCodeSchema = z.enum(["NGN", "USD", "GBP"]);

export const PropertyTypeSchema = z.enum([
  "detached_house",
  "semi_detached_house",
  "terrace_house",
  "duplex",
  "bungalow",
  "apartment",
  "flat",
  "penthouse",
  "maisonette",
  "land",
  "commercial_office",
  "commercial_retail",
  "warehouse",
  "shortlet_apartment",
  "mixed_use",
]);

export const VerificationStatusSchema = z.enum([
  "discovered",
  "advertised_online",
  "unconfirmed",
  "contacted",
  "confirmed_available",
  "inspection_pending",
  "inspection_completed",
  "under_negotiation",
  "reserved",
  "sold",
  "unavailable",
  "rejected",
  "archived",
]);

export const SearchCriteriaSchema = z.object({
  rawBrief: z.string().min(5, "Please describe the client's property requirement."),
  transactionType: TransactionTypeSchema.nullable(),
  minBudget: z.number().nonnegative().nullable(),
  maxBudget: z.number().positive().nullable(),
  currency: CurrencyCodeSchema.default("NGN"),
  propertyTypes: z.array(PropertyTypeSchema).default([]),
  excludedPropertyTypes: z.array(PropertyTypeSchema).default([]),
  bedroomsMin: z.number().int().min(0).max(50).nullable(),
  bedroomsMax: z.number().int().min(0).max(50).nullable(),
  bathroomsMin: z.number().int().min(0).max(50).nullable(),
  toiletsMin: z.number().int().min(0).max(50).nullable(),
  preferredLocations: z.array(z.string().min(1)).default([]),
  excludedLocations: z.array(z.string().min(1)).default([]),
  requiredFeatures: z.array(z.string().min(1)).default([]),
  preferredFeatures: z.array(z.string().min(1)).default([]),
  titleRequirements: z.array(z.string().min(1)).default([]),
  otherConstraints: z.array(z.string().min(1)).default([]),
  recencyMonths: z.union([z.literal(6), z.literal(12), z.literal(18), z.literal(24), z.literal(0)]).default(6),
});

export const CreateSearchRequestSchema = z.object({
  clientId: z.string().uuid().optional().nullable(),
  criteria: SearchCriteriaSchema,
});

export const CreateClientSchema = z.object({
  fullName: z.string().min(2, "Client name is required"),
  email: z.string().email().optional().or(z.literal("")),
  phone: z.string().min(6).optional().or(z.literal("")),
  requirementsSummary: z.string().min(3, "Requirements summary is required"),
  budgetMin: z.number().nonnegative().optional().nullable(),
  budgetMax: z.number().positive().optional().nullable(),
  currency: CurrencyCodeSchema.default("NGN"),
  preferredLocations: z.array(z.string()).default([]),
  notes: z.string().default(""),
  followUpDate: z.string().optional().nullable(),
});

export const CreateVerificationRecordSchema = z.object({
  newStatus: VerificationStatusSchema,
  contactPerson: z.string().optional().nullable(),
  contactMethod: z.enum(["phone", "whatsapp", "email", "in_person", "inspection", "other"]).optional().nullable(),
  contactDate: z.string().optional().nullable(),
  confirmedAskingPrice: z.number().positive().optional().nullable(),
  availabilityConfirmed: z.boolean().optional().nullable(),
  inspectionDate: z.string().optional().nullable(),
  titleInfoSupplied: z.string().optional().nullable(),
  agentResponse: z.string().optional().nullable(),
  followUpDate: z.string().optional().nullable(),
  notes: z.string().min(2, "Verification note is required"),
});

export const CreateShortlistSchema = z.object({
  clientId: z.string().min(1),
  title: z.string().min(3),
  searchRequirements: z.string().default(""),
  propertyIds: z.array(z.string().min(1)).min(1),
  includeContacts: z.boolean().default(true),
  includeSourceLinks: z.boolean().default(true),
});

export const LoginSchema = z.object({
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export const RegisterSchema = z.object({
  fullName: z.string().min(2, "Full name is required"),
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  accountType: z.enum(["independent_agent", "agency_admin"]).default("independent_agent"),
  agencyName: z.string().optional(),
});
