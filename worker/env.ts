export interface AppEnv {
  DB: D1Database;
  ASSETS: Fetcher;
  /** Optional R2 bucket binding (active automatically once R2 is enabled on the Cloudflare account). */
  FILES_BUCKET?: R2Bucket;
  /** Public Turnstile sitekey exposed dynamically via GET /api/config. */
  TURNSTILE_SITE_KEY?: string;
  /** Legacy/fallback Vite env var name if bound on Worker. */
  VITE_TURNSTILE_SITE_KEY?: string;
  /** Secret Turnstile key (Worker secret only, never committed). */
  TURNSTILE_SECRET?: string;
  /** Comma-separated expected hostnames for Turnstile siteverify (e.g. kala.agengdemasetiady.workers.dev). */
  TURNSTILE_HOSTNAMES?: string;
  /** Required Better Auth signing secret (Worker secret only, never committed). */
  BETTER_AUTH_SECRET?: string;
  /** Optional explicit public base URL override. */
  BETTER_AUTH_URL?: string;
  /** Optional Google OAuth credentials for SSO login. */
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  /** Optional Resend API key & sender address for Reset Password & Email Verification. */
  RESEND_API_KEY?: string;
  RESEND_FROM_EMAIL?: string;
}
