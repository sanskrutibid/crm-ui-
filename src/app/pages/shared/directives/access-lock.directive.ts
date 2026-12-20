// [NEW] shared/directives/access-lock.directive.ts
// Tab dikhte rahenge, par jin ka access role ko nahi mila wo DISABLE (click nahi hoga).
import { Directive, ElementRef, Input, OnDestroy, inject } from '@angular/core';
import { PermissionService } from '../../pages/control-panel/services/permission.service';
import { permissionForUrl } from '../../pages/control-panel/models/permission-modules';

/** Click ko capture phase mein hi rok deta hai (andar ke links / label / checkbox sab). */
function blockClicks(el: HTMLElement, isBlocked: () => boolean): () => void {
  const handler = (e: Event) => {
    if (!isBlocked()) return;
    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();
  };
  el.addEventListener('click', handler, true);
  return () => el.removeEventListener('click', handler, true);
}

/**
 * Container / dropdown / button ke liye:
 *   <div class="submenu-wrapper" [appNavLock]="!permissionService.has('data.leads')">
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
  private off = blockClicks(inject(ElementRef).nativeElement, () => this.locked);
  ngOnDestroy() { this.off(); }
}

/**
 * Har [routerLink] par apne aap lagta hai (is directive ko component ke imports mein daalo).
 * Link ka route ROUTE_ACCESS se dekhta hai aur role ke paas access na ho to disable kar deta hai.
 * Dashboard ki cards / quick buttons ka UI waisa hi rehta hai - bas unauthorised wale disabled.
 */
@Directive({
  selector: '[routerLink]',
  standalone: true,
  host: {
    '[class.nav-disabled]': 'blocked',
    '[attr.aria-disabled]': 'blocked ? "true" : null'
  }
})
export class RouteAccessDirective implements OnDestroy {
  private permissionService = inject(PermissionService);
  private off = blockClicks(inject(ElementRef).nativeElement, () => this.blocked);

  private url = '';
  @Input() set routerLink(value: any) {
    this.url = Array.isArray(value) ? value.join('/') : String(value ?? '');
  }

  get blocked(): boolean {
    // Admin Access screen sirf owner ke liye
    if (/^\/?permissions(\/|$)/.test(this.url)) return !this.permissionService.isOwner;
    const need = permissionForUrl(this.url);
    return !!need && !this.permissionService.hasAny(...need);
  }
  ngOnDestroy() { this.off(); }
}

export const ACCESS_DIRECTIVES = [NavLockDirective, RouteAccessDirective];