export type FormState = {
  error?: string;
  ok?: string;
  fields?: Record<string, string>;
  values?: Record<string, string>;
  unverified?: boolean;
} | undefined;
