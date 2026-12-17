import { inject } from '@angular/core';
import { CanActivateChildFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { AuthService } from '../../auth/auth.service';
import { TabAccessService } from './tab-access.service';

/** Jis tab ka access nahi hai, uska URL type karne par bhi page nahi khulega */
export const tabAccessGuard: CanActivateChildFn = (_route, state) => {
  const auth = inject(AuthService);
  const access = inject(TabAccessService);
  const router = inject(Router);

  if (!auth.token) return true; // login check authGuard karta hai

  return access
    .load()
    .pipe(map(() => access.can(state.url) || router.parseUrl('/dashboard')));
};