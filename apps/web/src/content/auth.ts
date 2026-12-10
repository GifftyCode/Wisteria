/** Words on the sign-up and sign-in screens. */
export const authContent = {
  signup: {
    title: "Create your account",
    subtitle: "A calmer way to hire starts here.",
    action: "Create account",
    pending: "Creating your account…",
    switchText: "Already have an account?",
    switchLink: { label: "Sign in", href: "/login" },
  },
  login: {
    title: "Welcome back",
    subtitle: "Sign in to see what needs you today.",
    action: "Sign in",
    pending: "Signing you in…",
    switchText: "New here?",
    switchLink: { label: "Create an account", href: "/signup" },
  },
  aside: {
    quote: "Every candidate deserves an answer.",
    points: ["Evidence you can read", "Reply promises that are kept", "People make every decision"],
  },
  /** Where people land after signing up or in. */
  home: "/today",
};
