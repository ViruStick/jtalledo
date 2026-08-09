import { neon } from "@neondatabase/serverless";

export class NeonNotConfiguredError extends Error {
  constructor() {
    super("DATABASE_URL no está configurada");
    this.name = "NeonNotConfiguredError";
  }
}

export function getNeonSql() {
  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    throw new NeonNotConfiguredError();
  }

  return neon(connectionString);
}
