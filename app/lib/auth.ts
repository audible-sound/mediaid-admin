export interface AuthUser {
  accessToken: string;
  email: string;
  name: string;
  lastActivityAt: string;
}

const AUTH_COOKIE_KEY = "mediaid_auth";
const COOKIE_MAX_AGE_DAYS = 180; 

function getCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  
  const nameEQ = name + "=";
  const cookies = document.cookie.split(";");
  
  for (let i = 0; i < cookies.length; i++) {
    let cookie = cookies[i];
    while (cookie.charAt(0) === " ") {
      cookie = cookie.substring(1, cookie.length);
    }
    if (cookie.indexOf(nameEQ) === 0) {
      return decodeURIComponent(cookie.substring(nameEQ.length, cookie.length));
    }
  }
  return null;
}

function setCookie(name: string, value: string, days: number): void {
  if (typeof document === "undefined") return;
  
  const expires = new Date();
  expires.setTime(expires.getTime() + days * 24 * 60 * 60 * 1000);
  
  const secure = window.location.protocol === "https:" ? "Secure;" : "";
  document.cookie = `${name}=${encodeURIComponent(value)};expires=${expires.toUTCString()};path=/;SameSite=Strict;${secure}`;
}

function deleteCookie(name: string): void {
  if (typeof document === "undefined") return;
  
  document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 UTC;path=/;`;
}

function getCookieFromRequest(request: Request, name: string): string | null {
  const cookieHeader = request.headers.get("Cookie");
  if (!cookieHeader) return null;
  
  const nameEQ = name + "=";
  const cookies = cookieHeader.split(";");
  
  for (let i = 0; i < cookies.length; i++) {
    let cookie = cookies[i].trim();
    if (cookie.indexOf(nameEQ) === 0) {
      return decodeURIComponent(cookie.substring(nameEQ.length));
    }
  }
  return null;
}

export function getAuthUser(): AuthUser | null {
  if (typeof window === "undefined") return null;
  
  try {
    const stored = getCookie(AUTH_COOKIE_KEY);
    if (!stored) return null;
    return JSON.parse(stored) as AuthUser;
  } catch {
    return null;
  }
}

export function getAuthUserFromRequest(request: Request): AuthUser | null {
  try {
    const stored = getCookieFromRequest(request, AUTH_COOKIE_KEY);
    if (!stored) return null;
    return JSON.parse(stored) as AuthUser;
  } catch {
    return null;
  }
}

export function setAuthUser(user: AuthUser): void {
  if (typeof window === "undefined") return;
  
  try {
    setCookie(AUTH_COOKIE_KEY, JSON.stringify(user), COOKIE_MAX_AGE_DAYS);
  } catch (error) {
    console.error("Failed to save auth user:", error);
  }
}

export function clearAuthUser(): void {
  if (typeof window === "undefined") return;
  
  try {
    deleteCookie(AUTH_COOKIE_KEY);
  } catch (error) {
    console.error("Failed to clear auth user:", error);
  }
}

export function getAccessToken(): string | null {
  const user = getAuthUser();
  return user?.accessToken ?? null;
}

