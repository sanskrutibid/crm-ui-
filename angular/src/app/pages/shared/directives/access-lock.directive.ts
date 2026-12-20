
// src/app/shared/directives/access-lock.directive.ts

import {
  Directive,
  ElementRef,
  Input,
  OnDestroy,
  inject
} from '@angular/core';

import { PermissionService } from '../../pages/control-panel/services/permission.service';
import { permissionForUrl } from '../../pages/control-panel/models/permission-modules';

/**
 * Click ko capture phase mein rokta hai.
 * Unauthorized element par click nahi hoga.
 */
function blockClicks(
  el: HTMLElement,
  isBlocked: () => boolean
): () => void {

  const handler = (e: Event) => {
    if (!isBlocked()) return;

    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();
  };

  el.addEventListener('click', handler, true);

  return () => {
    el.removeEventListener('click', handler, true);
  };
}

/**
 * Container / dropdown / button ko manually lock karne ke liye.
 *
 * Example:
 * <div [appNavLock]="true">
 */
@Directive({
  selector: '[appNavLock]',
  standalone: true,
  host: {
    '[class.nav-disabled]': 'locked',
    '[attr.aria-disabled]': 'locked ? "true" : null'
  }
})
export class NavLockDirective implements OnDestroy {

  @Input('appNavLock') locked = false;

  private element = inject(ElementRef<HTMLElement>);

  private off = blockClicks(
    this.element.nativeElement,
    () => this.locked
  );

  ngOnDestroy(): void {
    this.off();
  }
}

/**
 * Route ke permission ke according element disable karta hai.
 *
 * Example:
 * <div routerLink="/all-contacts"
 *      [appRouteAccess]="'/all-contacts'">
 *
 * Existing routerLink functionality same rahegi.
 */
@Directive({
  selector: '[appRouteAccess]',
  standalone: true,
  host: {
    '[class.nav-disabled]': 'blocked',
    '[attr.aria-disabled]': 'blocked ? "true" : null'
  }
})
export class RouteAccessDirective implements OnDestroy {

  private permissionService = inject(PermissionService);

  private element = inject(ElementRef<HTMLElement>);

  @Input('appRouteAccess') url = '';

  private off = blockClicks(
    this.element.nativeElement,
    () => this.blocked
  );

  get blocked(): boolean {

    const need = permissionForUrl(this.url);

    return !!need &&
      !this.permissionService.hasAny(...need);
  }

  ngOnDestroy(): void {
    this.off();
  }
}

/**
 * Component imports mein use karein.
 */
export const ACCESS_DIRECTIVES = [
  NavLockDirective,
  RouteAccessDirective
];
