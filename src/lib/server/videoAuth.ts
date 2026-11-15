// Server-side authorization for the Video Studio.
//
// The rule the whole feature rests on: **being signed in is not being an
// administrator**, and a hidden client route is not a control. Every protected
// handler resolves an actor from a verified bearer token and then checks a
// capability; the SPA's own gating is only a convenience layered on top.
//
// Order of checks (each failure is a distinct status, never a redirect):
//   1. bearer token present                     -> else 401
//   2. token verified by Supabase (`getUser`)   -> else 401
//   3. an active role exists for that user id   -> else 403
//   4. the role holds the capability            -> else 403
//
// The development owner session mirrors the existing `DEV_PREMIUM` precedent:
// it requires BOTH `NODE_ENV === 'development'` AND `DEV_VIDEO_STUDIO === 'true'`
// (exact lowercase literal), and refuses to arm in production serving mode. It
// exists so the flow can be built and reviewed without a real administrator
// account; it is not a deployment feature.

import type express from 'express';
import { isDevelopmentEnvironment, isProductionServingMode } from '../../../serverEnv';
import type { AppRole, AppRoleRecord, VideoCatalogState } from '../video/types';

export type VideoCapability = 'read' | 'import' | 'review' | 'select' | 'publish' | 'register';

const ROLE_CAPABILITIES: Record<AppRole, readonly VideoCapability[]> = {
  admin: ['read', 'import', 'review', 'select', 'publish', 'register'],
  editor: ['read', 'import', 'review', 'select', 'register'],
  viewer: ['read'],
};

export interface VideoActor {
  userId: string;
  role: AppRole;
  source: 'supabase' | 'development';
}

export type TokenVerifier = (token: string) => Promise<{ userId: string } | null>;

let tokenVerifier: TokenVerifier | null = null;

/**
 * Production verifier seam. `server.ts` installs the Supabase `getUser` check;
 * tests install a fixture verifier. With no verifier every request is 401.
 */
export function setVideoTokenVerifier(verifier: TokenVerifier | null) {
  tokenVerifier = verifier;
}

export class AuthorizedError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

const DEV_OWNER_TOKEN = 'dev-owner';
const DEV_VIEWER_TOKEN = 'dev-viewer';

export function isDevelopmentStudioEnabled(
  nodeEnv: string | undefined,
  flag: string | undefined,
): boolean {
  if (!isDevelopmentEnvironment(nodeEnv) || flag !== 'true') return false;
  if (isProductionServingMode(nodeEnv)) return false;
  return true;
}

export function developmentStudioArmed(): boolean {
  return isDevelopmentStudioEnabled(process.env.NODE_ENV, process.env.DEV_VIDEO_STUDIO);
}

const bearer = (header: string | undefined): string => {
  const [scheme, token] = (header ?? '').split(' ');
  return scheme?.toLowerCase() === 'bearer' ? token ?? '' : '';
};

function activeRole(state: VideoCatalogState, userId: string): AppRoleRecord | null {
  const rows = state.roles.filter((row) => row.userId === userId && row.revokedAt === null);
  return rows.length > 0 ? rows[rows.length - 1] : null;
}

/**
 * Resolves the actor for a request. Returns `null` with the status the caller
 * must send; the reason string is safe to log and safe to return (it never
 * echoes the token).
 */
export async function resolveVideoActor(
  req: express.Request,
  state: VideoCatalogState,
): Promise<{ actor: VideoActor | null; status: 200 | 401 | 403 | 503; reason: string }> {
  const token = bearer(req.headers.authorization);
  if (!token) return { actor: null, status: 401, reason: 'missing bearer token' };

  const devArmed = developmentStudioArmed();
  if (devArmed && (token === DEV_OWNER_TOKEN || token === DEV_VIEWER_TOKEN)) {
    const role: AppRole = token === DEV_OWNER_TOKEN ? 'admin' : 'viewer';
    return { actor: { userId: `development-${role}`, role, source: 'development' }, status: 200, reason: 'development session' };
  }

  if (!tokenVerifier) return { actor: null, status: 503, reason: 'server authentication is not configured' };

  const verified = await tokenVerifier(token).catch(() => null);
  if (!verified) return { actor: null, status: 401, reason: 'invalid or expired token' };

  const role = activeRole(state, verified.userId);
  if (!role) return { actor: null, status: 403, reason: 'no Studio role is granted to this account' };

  return { actor: { userId: verified.userId, role: role.role, source: 'supabase' }, status: 200, reason: 'ok' };
}

export function roleHasCapability(role: AppRole, capability: VideoCapability): boolean {
  return ROLE_CAPABILITIES[role].includes(capability);
}

/** The capability a route requires, checked after the actor is resolved. */
export function assertCapability(actor: VideoActor, capability: VideoCapability): void {
  if (!roleHasCapability(actor.role, capability)) {
    throw new AuthorizedError(`this account’s role (${actor.role}) cannot ${capability}`, 403);
  }
}

export const DEV_TOKENS = { owner: DEV_OWNER_TOKEN, viewer: DEV_VIEWER_TOKEN } as const;
