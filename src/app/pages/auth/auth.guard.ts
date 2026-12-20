import { inject } from '@angular/core';
import { CanActivateChildFn, CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';
import { PermissionService } from '../control-panel/services/permission.service';
import { permissionForUrl } from '../control-panel/models/permission-modules';

/**
 * Guard to restrict access to authenticated users only.
 */
export const authGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService.isAuthenticated()) {
    return true;
  }

  return router.parseUrl('/login');
};

/**
 * Guard to prevent authenticated users from visiting login/signup pages.
 */
export const publicGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (!authService.isAuthenticated()) {
    return true;
  }

  return router.parseUrl('/dashboard');
};


/**
 * Har page ke liye check: owner ne is employee ko ye sub-module diya hai ya nahi.
 * Nahi diya to seedha URL type karne par bhi dashboard par wapas bhej deta hai.
 */
export const permissionGuard: CanActivateChildFn = (route, state) => {
  const authService = inject(AuthService);
  const permissionService = inject(PermissionService);
  const router = inject(Router);

  const path = state.url.split('?')[0].replace(/^\/+|\/+$/g, '');

  // Permission screen sirf owner ke liye
  if (path === 'permissions') {
    return authService.currentUserValue?.isOwner ? true : router.parseUrl('/dashboard');
  }

  const required = permissionForUrl(state.url);
  if (!required || permissionService.has(required)) {
    return true;
  }

  return router.parseUrl('/dashboard');
};
