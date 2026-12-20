// [NEW] layout/footer/footer.ts
import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../pages/auth/auth.service';

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './footer.html',
  styleUrl: './footer.css'
})
export class Footer {
  private authService = inject(AuthService);
  currentUser$ = this.authService.currentUser$;
  year = new Date().getFullYear();
}
