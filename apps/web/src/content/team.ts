import type { Organisation } from "@/lib/session";

export type Role = Organisation["role"];

export const roles: Record<Role, { label: string; description: string }> = {
  owner: { label: "Owner", description: "Full control, including billing and other owners." },
  hr_admin: { label: "HR admin", description: "Runs hiring and manages the team." },
  recruiter: { label: "Recruiter", description: "Creates jobs and looks after candidates." },
  hiring_manager: { label: "Hiring manager", description: "Reviews candidates and makes decisions." },
  interviewer: { label: "Interviewer", description: "Interviews and shares feedback." },
};

export const invitableRoles: Role[] = ["recruiter", "hiring_manager", "interviewer", "hr_admin"];
