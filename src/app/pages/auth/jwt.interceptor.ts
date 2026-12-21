import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { AuthService } from './auth.service';

export const jwtInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const token = authService.token;

  if (token) {
    req = req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`
      }
    });
  }

  return next(req).pipe(
    catchError((err: HttpErrorResponse) => {
      // authService.token dobara check: ek se zyada 401 aaye to baar-baar logout na ho
      if (err.status === 401 && authService.token && !req.url.includes('/auth/login')) {
        authService.logout();
      }
      return throwError(() => err);
    })
  );
};