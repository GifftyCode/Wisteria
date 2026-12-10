import { hash, verify } from "@node-rs/argon2";

// Argon2id with the library defaults replaced by the OWASP recommended minimum.
const options = { memoryCost: 19_456, timeCost: 2, parallelism: 1 };

export const hashPassword = (password: string) => hash(password, options);

// Checked when there is no account, so response time does not reveal which emails exist.
const decoy = hashPassword("not-a-real-password");

export async function checkPassword(password: string, passwordHash: string | null | undefined) {
  const matches = await verify(passwordHash ?? (await decoy), password);
  return matches && Boolean(passwordHash);
}
