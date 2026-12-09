import {createHash, timingSafeEqual} from "node:crypto";
import {getConfig} from "@/utils/config";

/**
 * Try to authenticate a given M2M token. Returns false if the token is not found or the service identifier.
 * @param token
 */
export function authenticateService(token: string): false|string{
    const m2mTokens: Record<string, string>|undefined = getConfig('m2m-tokens')
    if(!m2mTokens || !token){
        return false
    }

    return Object.keys(m2mTokens).find(service => !!m2mTokens[service] && safeEqual(m2mTokens[service], token)) ?? false;
}

// Hashing first gives equal-length buffers, as required by timingSafeEqual, without leaking the token length.
function safeEqual(a: string, b: string): boolean {
    const hash = (s: string) => createHash('sha256').update(s).digest()
    return timingSafeEqual(hash(a), hash(b))
}
