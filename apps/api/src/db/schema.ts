import { sql } from "drizzle-orm";
import { bigint, boolean, date, index, integer, jsonb, pgEnum, pgTable, primaryKey, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";

const createdAt = timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

export const userStatus = pgEnum("user_status", ["active", "suspended"]);

export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: text("email").notNull(),
    name: text("name").notNull(),
    /** Null for accounts that only sign in through Google or Microsoft. */
    passwordHash: text("password_hash"),
    emailVerifiedAt: timestamp("email_verified_at", { withTimezone: true }),
    status: userStatus("status").notNull().default("active"),
    createdAt,
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  // One account per address, however it is capitalised.
  (table) => [uniqueIndex("users_email_unique").on(sql`lower(${table.email})`)],
);

export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    /** Only a hash is stored, so a leaked database cannot be used to sign in. */
    tokenHash: text("token_hash").notNull().unique(),
    userAgent: text("user_agent"),
    ipAddress: text("ip_address"),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    lastUsedAt: timestamp("last_used_at", { withTimezone: true }).notNull().defaultNow(),
    createdAt,
  },
  (table) => [index("sessions_user_id_idx").on(table.userId)],
);

export const tokenPurpose = pgEnum("token_purpose", ["verify_email", "reset_password"]);

/** Single-use links sent by email. Like sessions, only a hash of each token is stored. */
export const emailTokens = pgTable(
  "email_tokens",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    purpose: tokenPurpose("purpose").notNull(),
    tokenHash: text("token_hash").notNull().unique(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt,
  },
  (table) => [index("email_tokens_user_id_idx").on(table.userId)],
);

export const memberRole = pgEnum("member_role", ["owner", "hr_admin", "recruiter", "hiring_manager", "interviewer"]);

export const plan = pgEnum("plan", ["trial", "starter", "growth", "business", "agency", "enterprise"]);

/** A company workspace. Everything a company owns must point back to one of these. */
export const organisations = pgTable("organisations", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  /** Used in web addresses, such as the careers page. */
  slug: text("slug").notNull().unique(),
  industry: text("industry"),
  size: text("size").notNull(),
  /** ISO 3166-1 alpha-2 */
  country: text("country").notNull(),
  /** ISO 4217 */
  currency: text("currency").notNull(),
  /** IANA name, such as Africa/Lagos */
  timeZone: text("time_zone").notNull(),
  /** Days within which candidates are promised a reply. Null means no promise is made. */
  replyDays: integer("reply_days").default(7),
  /** Keeps identifying details from the team until a candidate is shortlisted or ruled out. */
  fairReview: boolean("fair_review").notNull().default(false),
  /** A "#rrggbb" colour for the careers pages, dark enough for white text. */
  brandColour: text("brand_colour"),
  /** A few words about the company, shown on its careers page. */
  about: text("about"),
  logoKey: text("logo_key"),
  plan: plan("plan").notNull().default("trial"),
  /** Only matters while the plan is "trial". */
  trialEndsAt: timestamp("trial_ends_at", { withTimezone: true })
    .notNull()
    .default(sql`now() + interval '14 days'`),
  createdAt,
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export const organisationMembers = pgTable(
  "organisation_members",
  {
    organisationId: uuid("organisation_id")
      .notNull()
      .references(() => organisations.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: memberRole("role").notNull(),
    createdAt,
  },
  (table) => [
    primaryKey({ columns: [table.organisationId, table.userId] }),
    index("organisation_members_user_id_idx").on(table.userId),
  ],
);

/** A pending invitation. The row is removed once it is accepted or cancelled. */
export const invitations = pgTable(
  "invitations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organisationId: uuid("organisation_id")
      .notNull()
      .references(() => organisations.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    role: memberRole("role").notNull(),
    invitedBy: uuid("invited_by")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull().unique(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt,
  },
  // Inviting the same address again replaces the earlier invitation.
  (table) => [uniqueIndex("invitations_organisation_email_unique").on(table.organisationId, table.email)],
);

export const jobStatus = pgEnum("job_status", ["draft", "published", "closed"]);
export const employmentType = pgEnum("employment_type", [
  "full_time",
  "part_time",
  "contract",
  "internship",
  "temporary",
  "freelance",
]);
export const workArrangement = pgEnum("work_arrangement", ["on_site", "remote", "hybrid"]);
export const experienceLevel = pgEnum("experience_level", ["entry", "mid", "senior", "lead"]);
export const salaryPeriod = pgEnum("salary_period", ["month", "year"]);

export const jobs = pgTable(
  "jobs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organisationId: uuid("organisation_id")
      .notNull()
      .references(() => organisations.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    department: text("department"),
    employmentType: employmentType("employment_type").notNull(),
    workArrangement: workArrangement("work_arrangement").notNull(),
    experienceLevel: experienceLevel("experience_level").notNull(),
    country: text("country"),
    city: text("city"),
    salaryMin: bigint("salary_min", { mode: "number" }),
    salaryMax: bigint("salary_max", { mode: "number" }),
    currency: text("currency").notNull(),
    salaryPeriod: salaryPeriod("salary_period").notNull(),
    description: text("description").notNull(),
    /** One entry per requirement, so each can later be matched against a CV. */
    requirements: text("requirements").array().notNull(),
    positions: integer("positions").notNull(),
    closesOn: date("closes_on"),
    status: jobStatus("status").notNull().default("draft"),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
    createdAt,
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [index("jobs_organisation_id_idx").on(table.organisationId, table.createdAt)],
);

export const applicationStage = pgEnum("application_stage", [
  "applied",
  "screening",
  "shortlisted",
  "assessment",
  "interview",
  "final_review",
  "offer",
  "hired",
  "rejected",
  "withdrawn",
  "on_hold",
]);

/** One person, as one company knows them. Another company has its own separate record. */
export const candidates = pgTable(
  "candidates",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organisationId: uuid("organisation_id")
      .notNull()
      .references(() => organisations.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    createdAt,
  },
  (table) => [uniqueIndex("candidates_organisation_email_unique").on(table.organisationId, table.email)],
);

export const applications = pgTable(
  "applications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organisationId: uuid("organisation_id")
      .notNull()
      .references(() => organisations.id, { onDelete: "cascade" }),
    jobId: uuid("job_id")
      .notNull()
      .references(() => jobs.id, { onDelete: "cascade" }),
    candidateId: uuid("candidate_id")
      .notNull()
      .references(() => candidates.id, { onDelete: "cascade" }),
    // What the person typed for this application, kept as submitted.
    name: text("name").notNull(),
    phone: text("phone"),
    link: text("link"),
    coverLetter: text("cover_letter"),
    cvKey: text("cv_key").notNull(),
    cvName: text("cv_name").notNull(),
    cvType: text("cv_type").notNull(),
    cvSize: integer("cv_size").notNull(),
    /** The exact words the candidate agreed to, and when. */
    consentText: text("consent_text").notNull(),
    consentedAt: timestamp("consented_at", { withTimezone: true }).notNull(),
    stage: applicationStage("stage").notNull().default("applied"),
    stageChangedAt: timestamp("stage_changed_at", { withTimezone: true }).notNull().defaultNow(),
    /** When this person is next owed a reply. Null means nothing is owed. */
    replyDueAt: timestamp("reply_due_at", { withTimezone: true }),
    lastContactedAt: timestamp("last_contacted_at", { withTimezone: true }),
    /** Set once, by the first reply, so later messages do not change how fast the team answered. */
    firstRepliedAt: timestamp("first_replied_at", { withTimezone: true }),
    /** When they were told the answer. Until then their tracker never shows one. */
    decisionSharedAt: timestamp("decision_shared_at", { withTimezone: true }),
    createdAt,
  },
  (table) => [
    uniqueIndex("applications_job_candidate_unique").on(table.jobId, table.candidateId),
    index("applications_organisation_id_idx").on(table.organisationId, table.createdAt),
    index("applications_reply_due_idx").on(table.organisationId, table.replyDueAt),
  ],
);

/** Every stage move, so decisions can be explained later. */
export const applicationStageHistory = pgTable(
  "application_stage_history",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    applicationId: uuid("application_id")
      .notNull()
      .references(() => applications.id, { onDelete: "cascade" }),
    fromStage: applicationStage("from_stage").notNull(),
    toStage: applicationStage("to_stage").notNull(),
    changedBy: uuid("changed_by").references(() => users.id, { onDelete: "set null" }),
    createdAt,
  },
  (table) => [index("application_stage_history_application_id_idx").on(table.applicationId, table.createdAt)],
);

/** Private notes from the hiring team. Candidates never see these. */
export const applicationNotes = pgTable(
  "application_notes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    applicationId: uuid("application_id")
      .notNull()
      .references(() => applications.id, { onDelete: "cascade" }),
    authorId: uuid("author_id").references(() => users.id, { onDelete: "set null" }),
    body: text("body").notNull(),
    createdAt,
  },
  (table) => [index("application_notes_application_id_idx").on(table.applicationId, table.createdAt)],
);

/** What was actually sent to a candidate, kept exactly as they received it. */
export const candidateMessages = pgTable(
  "candidate_messages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    applicationId: uuid("application_id")
      .notNull()
      .references(() => applications.id, { onDelete: "cascade" }),
    sentBy: uuid("sent_by").references(() => users.id, { onDelete: "set null" }),
    subject: text("subject").notNull(),
    body: text("body").notNull(),
    createdAt,
  },
  (table) => [index("candidate_messages_application_id_idx").on(table.applicationId, table.createdAt)],
);

export const interviewMode = pgEnum("interview_mode", ["video", "phone", "in_person"]);
export const interviewStatus = pgEnum("interview_status", ["scheduled", "cancelled"]);
export const recommendation = pgEnum("recommendation", ["strong_yes", "yes", "no", "strong_no"]);

export const interviews = pgTable(
  "interviews",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organisationId: uuid("organisation_id")
      .notNull()
      .references(() => organisations.id, { onDelete: "cascade" }),
    applicationId: uuid("application_id")
      .notNull()
      .references(() => applications.id, { onDelete: "cascade" }),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    durationMinutes: integer("duration_minutes").notNull(),
    mode: interviewMode("mode").notNull(),
    /** A meeting link, phone arrangement or address. */
    location: text("location").notNull(),
    /** The job's requirements as they stood, so everyone scores the same list. */
    criteria: text("criteria").array().notNull(),
    status: interviewStatus("status").notNull().default("scheduled"),
    createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
    createdAt,
  },
  (table) => [index("interviews_organisation_id_idx").on(table.organisationId, table.startsAt)],
);

export const interviewPanel = pgTable(
  "interview_panel",
  {
    interviewId: uuid("interview_id")
      .notNull()
      .references(() => interviews.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
  },
  (table) => [primaryKey({ columns: [table.interviewId, table.userId] })],
);

export type Rating = { criterion: string; score: number | null };

/** One interviewer's view. It cannot be changed once sent. */
export const scorecards = pgTable(
  "scorecards",
  {
    interviewId: uuid("interview_id")
      .notNull()
      .references(() => interviews.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    ratings: jsonb("ratings").$type<Rating[]>().notNull(),
    recommendation: recommendation("recommendation").notNull(),
    notes: text("notes"),
    createdAt,
  },
  (table) => [primaryKey({ columns: [table.interviewId, table.userId] })],
);

export const offerStatus = pgEnum("offer_status", [
  "draft",
  "pending_approval",
  "approved",
  "sent",
  "accepted",
  "declined",
  "withdrawn",
]);

export const offers = pgTable(
  "offers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    applicationId: uuid("application_id")
      .notNull()
      .references(() => applications.id, { onDelete: "cascade" }),
    salary: bigint("salary", { mode: "number" }).notNull(),
    currency: text("currency").notNull(),
    salaryPeriod: salaryPeriod("salary_period").notNull(),
    startDate: date("start_date"),
    /** The last day the candidate can accept, on the company's calendar. */
    expiresOn: date("expires_on").notNull(),
    /** Anything else being offered, in the team's words. */
    terms: text("terms"),
    status: offerStatus("status").notNull().default("draft"),
    createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
    approvedBy: uuid("approved_by").references(() => users.id, { onDelete: "set null" }),
    approvedAt: timestamp("approved_at", { withTimezone: true }),
    sentAt: timestamp("sent_at", { withTimezone: true }),
    respondedAt: timestamp("responded_at", { withTimezone: true }),
    /** The name the candidate typed to accept. A record of intent, not a certified signature. */
    signedName: text("signed_name"),
    declineReason: text("decline_reason"),
    createdAt,
  },
  // One offer in play per application. Answered and withdrawn ones are kept as history.
  (table) => [
    uniqueIndex("offers_open_unique")
      .on(table.applicationId)
      .where(sql`${table.status} in ('draft', 'pending_approval', 'approved', 'sent')`),
    index("offers_application_id_idx").on(table.applicationId, table.createdAt),
  ],
);
