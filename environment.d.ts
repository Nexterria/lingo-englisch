// This file is needed to support autocomplete for process.env
export {};

declare global {
  namespace NodeJS {
    interface ProcessEnv {
      // local PostgreSQL connection string
      DATABASE_URL: string;

      // optional: name shown for the local learner
      LOCAL_USER_NAME?: string;
    }
  }
}
