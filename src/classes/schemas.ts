import { z } from 'zod';

export const DEFAULT_SERVICE = 'default';

// Letters, digits, "-" and "_", starting with a letter: the service is reused as config key and templates dir name
const identifier = z
  .string()
  .trim()
  .max(64)
  .regex(
    /^[A-Za-z][\w-]*$/,
    "Must start with a letter and contain only letters, digits, '-' and '_'",
  );

export const serviceSchema = identifier;

// Absolute urls (http, deeplinks like myapp://...) or root-relative paths; script-capable schemes are rejected
const BLOCKED_PROTOCOLS = ['javascript:', 'data:', 'vbscript:', 'file:'];
export const linkSchema = z
  .string()
  .trim()
  .min(1)
  .max(2048)
  .refine((link) => {
    if (link.startsWith('/')) return !link.startsWith('//');
    try {
      return !BLOCKED_PROTOCOLS.includes(new URL(link).protocol);
    } catch {
      return false;
    }
  }, 'Invalid or unsafe link');

// A single link valid for every target, or one link per target (e.g. {browser: '...', app: '...'})
export const linksSchema = z.union([linkSchema, z.record(identifier, linkSchema)]);
export type Links = z.output<typeof linksSchema>;
