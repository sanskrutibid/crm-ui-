import {
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  PLATFORM_ID,
  ViewChild,
  inject,
} from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { AuthService } from '../../auth/auth.service';
import { environment } from '../../../../environments/environment';

/**
 * Data Management > Leads  — naya HTML dashboard.
 * Dashboard `src/assets/leads-dashboard/index.html` me hai aur iframe me khulta hai.
 * Same-origin iframe hone ki wajah se postMessage safe hai:
 *   iframe  -> {type:'CRM_READY'}                 (jab ready ho)
 *   Angular -> {type:'CRM_INIT', apiUrl, token}   (login ka JWT + API url)
 *   iframe  -> {type:'NAVIGATE', path}            (e.g. "+ New Lead" => /create-leads)
 *   iframe  -> {type:'AUTH_EXPIRED'}              (401 aane par logout)
 */
@Component({
  selector: 'app-leads-dashboard',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './leads-dashboard.html',
  styleUrl: './leads-dashboard.css',
})
export class LeadsDashboard implements OnInit, OnDestroy {
  private sanitizer = inject(DomSanitizer);
  private auth = inject(AuthService);
  private router = inject(Router);
  private platformId = inject(PLATFORM_ID);

  @ViewChild('frame') frame?: ElementRef<HTMLIFrameElement>;

  src: SafeResourceUrl = this.sanitizer.bypassSecurityTrustResourceUrl('about:blank');

  // iframe se sirf in routes par jaane ki permission hai
  private readonly allowedNav = ['/create-leads'];

  private syncTheme = (ev?: Event) => {
    const dark = ev instanceof CustomEvent
      ? !!ev.detail?.dark
      : document.body.classList.contains('dark-mode');
    this.frame?.nativeElement.contentWindow?.postMessage(
      { type: 'CRM_THEME', dark },
      window.location.origin,
    );
  };

  private onMessage = (e: MessageEvent) => {
    if (e.origin !== window.location.origin) return;
    if (e.source !== this.frame?.nativeElement.contentWindow) return;
    const msg = e.data || {};

    if (msg.type === 'CRM_READY') {
      this.frame?.nativeElement.contentWindow?.postMessage(
        { type: 'CRM_INIT', apiUrl: environment.apiUrl, token: this.auth.token },
        window.location.origin,
      );
      this.syncTheme();
    } else if (msg.type === 'NAVIGATE' && this.allowedNav.includes(msg.path)) {
      this.router.navigateByUrl(msg.path);
    } else if (msg.type === 'AUTH_EXPIRED') {
      this.auth.logout();
    }
  };

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) return; // SSR me iframe/postMessage nahi
    window.addEventListener('message', this.onMessage);
    window.addEventListener('vaultstone-theme-change', this.syncTheme);
    this.src = this.sanitizer.bypassSecurityTrustResourceUrl(
      '/assets/leads-dashboard/index.html?v=' + Date.now(),
    );
  }

  ngOnDestroy(): void {
    if (isPlatformBrowser(this.platformId)) {
      window.removeEventListener('message', this.onMessage);
      window.removeEventListener('vaultstone-theme-change', this.syncTheme);
    }
  }
}
