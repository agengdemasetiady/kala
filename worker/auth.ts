import { betterAuth } from 'better-auth/minimal';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { drizzle } from 'drizzle-orm/d1';
import { hashPassword, verifyPassword } from './crypto';
import {
  buildPasswordResetHtml,
  buildVerifyEmailHtml,
  isEmailDeliveryConfigured,
  sendTransactionalEmail
} from './email';
import type { AppEnv } from './env';
import * as schema from './schema';

export function resolveRequestOrigin(requestUrl: string, env: AppEnv): string {
  if (env.BETTER_AUTH_URL && env.BETTER_AUTH_URL.trim().length > 0) {
    return env.BETTER_AUTH_URL.trim().replace(/\/+$/, '');
  }
  return new URL(requestUrl).origin;
}

export function createAuth(env: AppEnv, requestUrl: string) {
  const origin = resolveRequestOrigin(requestUrl, env);
  const reqOrigin = new URL(requestUrl).origin;
  const isSecure = origin.startsWith('https://');

  if (!env.BETTER_AUTH_SECRET || env.BETTER_AUTH_SECRET.trim().length < 16) {
    throw new Error('BETTER_AUTH_SECRET is missing or too short on the Worker environment.');
  }

  const trustedOrigins = Array.from(
    new Set([
      origin,
      reqOrigin,
      'https://kala.agengdemasetiady.workers.dev',
      'http://localhost:5179',
      'http://127.0.0.1:5179',
      'http://localhost:8787',
      'http://127.0.0.1:8787'
    ])
  );

  const db = drizzle(env.DB, { schema });

  const hasGoogleOAuth = Boolean(
    env.GOOGLE_CLIENT_ID?.trim() && env.GOOGLE_CLIENT_SECRET?.trim()
  );
  const emailReady = isEmailDeliveryConfigured(env);

  return betterAuth({
    baseURL: origin,
    basePath: '/api/auth',
    secret: env.BETTER_AUTH_SECRET.trim(),
    database: drizzleAdapter(db, {
      provider: 'sqlite',
      schema,
      transaction: false
    }),
    trustedOrigins,
    emailAndPassword: {
      enabled: true,
      // Keep sign-up friction-free (0s entry) while supporting Reset Password & optional verification
      requireEmailVerification: false,
      minPasswordLength: 6,
      maxPasswordLength: 128,
      autoSignIn: true,
      resetPasswordTokenExpiresIn: 3600,
      password: {
        hash: hashPassword,
        verify: verifyPassword
      },
      ...(emailReady
        ? {
            sendResetPassword: async ({ user, token }) => {
              const resetLink = `${origin}/?reset_token=${encodeURIComponent(token)}`;
              await sendTransactionalEmail(env, {
                to: user.email,
                subject: 'Atur Ulang Kata Sandi Kala',
                html: buildPasswordResetHtml(user.name, resetLink)
              });
            }
          }
        : {})
    },
    ...(emailReady
      ? {
          emailVerification: {
            sendOnSignUp: false,
            autoSignInAfterVerification: true,
            sendVerificationEmail: async ({ user, url }) => {
              await sendTransactionalEmail(env, {
                to: user.email,
                subject: 'Verifikasi Email Akun Kala',
                html: buildVerifyEmailHtml(user.name, url)
              });
            }
          }
        }
      : {}),
    ...(hasGoogleOAuth
      ? {
          socialProviders: {
            google: {
              clientId: env.GOOGLE_CLIENT_ID!.trim(),
              clientSecret: env.GOOGLE_CLIENT_SECRET!.trim()
            }
          }
        }
      : {}),
    session: {
      expiresIn: 60 * 60 * 24 * 30, // 30 days
      updateAge: 60 * 60 * 24
    },
    advanced: {
      useSecureCookies: isSecure,
      defaultCookieAttributes: {
        httpOnly: true,
        sameSite: 'lax',
        secure: isSecure
      }
    }
  });
}
