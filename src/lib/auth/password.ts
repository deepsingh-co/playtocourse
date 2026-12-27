import bcrypt from "bcryptjs";

export const BCRYPT_ROUNDS = 12;

// A real bcrypt hash used to equalise response time when an email is unknown.
const DUMMY_HASH = "$2b$12$ajBIRY68H3vOygk415/AZuHQFVAQ1WhqDmqz4LLSgyq4q8NHoGoqS";

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  try {
    return await bcrypt.compare(password, hash);
  } catch {
    return false;
  }
}

/** Runs a bcrypt comparison against a dummy hash to keep timing consistent. */
export async function burnPasswordTime(password: string): Promise<void> {
  try {
    await bcrypt.compare(password, DUMMY_HASH);
  } catch {
    // ignore
  }
}
