import { createHash, timingSafeEqual } from 'node:crypto';
import { getConfig, type ServiceConfig } from '@/utils/config';

/**
 * Try to authenticate a given M2M token. Returns false if the token is not found or the service identifier.
 * @param token
 */
export function authenticateService(token: string): false | string {
  if (!token) return false;

  const services = getConfig<Record<string, ServiceConfig | null>>('services', {});
  return (
    Object.keys(services).find((service) => {
      const serviceToken = services[service]?.['m2m-token'];
      return !!serviceToken && safeEqual(serviceToken, token);
    }) ?? false
  );
}

// Hashing first gives equal-length buffers, as required by timingSafeEqual, without leaking the token length.
function safeEqual(a: string, b: string): boolean {
  const hash = (s: string) => createHash('sha256').update(s).digest();
  return timingSafeEqual(hash(a), hash(b));
}
