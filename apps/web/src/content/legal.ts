/**
 * Privacy policy and terms of use.
 *
 * These are a STARTING DRAFT written from what the software does. They are not legal advice.
 * Fill in `operator`, have a lawyer review the text, then set `reviewed` to true to remove
 * the draft notice. Update them whenever you add a provider, a cookie or a kind of data.
 */
import { brand } from "@/lib/brand";

export const reviewed = false;

export const operator = {
  name: "[Your registered company name]",
  email: "[privacy contact email]",
  address: "[registered address]",
  governingLaw: "[country or state whose law applies]",
  updated: "14 December 2026",
};

export const draftNotice = "Draft. This page has not been reviewed by a lawyer and is not yet in force.";

export type LegalPage = { title: string; intro: string; sections: { title: string; paragraphs: string[] }[] };

const { name } = brand;

export const privacy: LegalPage = {
  title: "Privacy policy",
  intro: `${name} is recruitment software run by ${operator.name}. This explains what it stores, why, and what you can ask for.`,
  sections: [
    {
      title: "Who is responsible",
      paragraphs: [
        `If you applied for a job, the company you applied to decides why and how your details are used. ${operator.name} holds them for that company and follows its instructions.`,
        `If you have a ${name} account, ${operator.name} is responsible for your account details.`,
      ],
    },
    {
      title: "What is stored about people who apply",
      paragraphs: [
        "Your name, email address and, if you give them, phone number, a link and a message. Your CV file. The exact consent wording you agreed to, and when.",
        "What the hiring team adds: the stage you are at, private notes, messages sent to you, interview times and scorecards, and any offer with your answer to it.",
      ],
    },
    {
      title: "What is stored about account holders",
      paragraphs: [
        "Your name, email address and password. The password is stored only in a scrambled form that cannot be read back.",
        "When you sign in: your browser type and internet address, kept with your session.",
      ],
    },
    {
      title: "How it is used",
      paragraphs: [
        "To run the hiring process for the role you applied to, to send the emails that process needs, and to keep the service secure.",
        "The software can show which lines of a CV mention what a job asks for. It matches words. It does not score, rank or reject anyone: people make every decision.",
        "Your details are not sold, and are not used for advertising.",
      ],
    },
    {
      title: "Who can see it",
      paragraphs: [
        "Members of the hiring company, limited by their role. Interviewers see only the people they are interviewing.",
        "Providers that host the service and deliver its email, only to do that work. [List your hosting and email providers, and the countries they store data in.]",
        "Anyone who has your private application link can see your progress, withdraw your application and answer an offer, so do not forward it.",
      ],
    },
    {
      title: "Cookies",
      paragraphs: [
        "Two, both needed for the service to work: one keeps you signed in for up to 30 days, and one remembers which company you were working in. There are no advertising or analytics cookies. People who only apply for jobs are given none.",
      ],
    },
    {
      title: "How long it is kept",
      paragraphs: [
        "Applications are kept until the hiring company deletes them. They are not yet deleted automatically after a set time.",
        `To close an account, write to ${operator.email}.`,
      ],
    },
    {
      title: "Your rights",
      paragraphs: [
        "Depending on where you live, including under the Nigeria Data Protection Act 2023 and the GDPR, you can ask to see what is held about you, have it corrected or deleted, or object to how it is used. You can also complain to your data protection authority.",
        `If you applied for a job, ask the company you applied to. You can also write to ${operator.email}, ${operator.address}.`,
      ],
    },
  ],
};

export const terms: LegalPage = {
  title: "Terms of use",
  intro: `These terms apply when you use ${name}, run by ${operator.name}. By creating an account you agree to them.`,
  sections: [
    {
      title: "Your account",
      paragraphs: [
        "Give accurate details, keep your password to yourself, and tell us if you think someone else has used your account. You are responsible for what is done with it.",
        "Company owners decide who joins their workspace and what each person may do.",
      ],
    },
    {
      title: "If you hire with the service",
      paragraphs: [
        "You are responsible for your job adverts and your decisions. Follow the employment, equality and data protection laws that apply to you.",
        "Use candidates' details only to consider them for work, answer their requests about that data, and delete it when you no longer need it.",
      ],
    },
    {
      title: "What is not allowed",
      paragraphs: [
        "Fake or misleading jobs, charging applicants a fee, discrimination, unwanted bulk email, unlawful content, or trying to break into or overload the service.",
      ],
    },
    {
      title: "Automated help and offers",
      paragraphs: [
        "Evidence Lens matches words and Fair Review removes identifying details automatically. Both can miss things or be wrong. Read what was actually sent before deciding.",
        "Accepting an offer by typing a name records that intention. It is not a certified electronic signature or an employment contract.",
      ],
    },
    {
      title: "Plans and payment",
      paragraphs: ["[Describe fees, trials, renewals, cancellations and refunds before you charge anyone.]"],
    },
    {
      title: "Ending and changes",
      paragraphs: [
        "You may stop using the service at any time. We may suspend accounts that break these terms. We will give notice of important changes to them.",
      ],
    },
    {
      title: "Responsibility and law",
      paragraphs: [
        "The service is provided with reasonable care, but we cannot promise it will never be interrupted or lose data. Keep your own copies of anything you must not lose.",
        "[Your lawyer should set out the limits of liability here.]",
        `These terms are governed by the law of ${operator.governingLaw}. Questions: ${operator.email}.`,
      ],
    },
  ],
};
