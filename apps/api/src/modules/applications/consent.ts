/**
 * Shown beside the consent box and stored with each application.
 * Have this reviewed for the countries you operate in before launch.
 */
export const consentText = (company: string) =>
  `I agree that ${company} may store and use the details and CV I send, to consider my application. ` +
  `I can ask ${company} to delete them.`;
