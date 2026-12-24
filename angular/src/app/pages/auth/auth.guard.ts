// [REPLACE] pages/auth/auth.guard.ts
import { inject } from '@angular/core';
import { CanActivateChildFn, CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';
import { PermissionService } from '../control-panel/services/permission.service';
import { permissionForUrl } from '../control-panel/models/permission-modules';

/** Sirf logged-in users. */
export const authGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  return authService.isAuthenticated() ? true : router.parseUrl('/login');
};

/** Logged-in user ko login/signup page nahi dikhna chahiye. */
export const publicGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  return !authService.isAuthenticated() ? true : router.parseUrl('/dashboard');
};

/**
 * Har page ke liye check: owner ne employee ke ROLE ko ye feature diya hai ya nahi.
 * Nahi diya to seedha URL type karne par bhi dashboard par wapas bhej deta hai.
 * Format: 'data.leads.leads' ya 'data.leads.leads#create'.
 */
export const permissionGuard: CanActivateChildFn = (route, state) => {
  const authService = inject(AuthService);
  const permissionService = inject(PermissionService);
  const router = inject(Router);

  const path = state.url.split('?')[0].replace(/^\/+|\/+$/g, '');

  // Admin Access screen sirf owner ke liye
  if (path === 'permissions') {
    return authService.currentUserValue?.isOwner ? true : router.parseUrl('/dashboard');
  }

  const required = permissionForUrl(state.url);
  if (!required || permissionService.hasAny(...required)) {
    return true;
  }
  return router.parseUrl('/dashboard');
};
