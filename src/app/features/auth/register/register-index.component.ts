
import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { RegisterStateService } from './services/register-state.service';

@Component({
  selector: 'app-register-index',
  standalone: true,
  imports: [CommonModule, RouterLink],
  styleUrl: './register.css',
  templateUrl: './register-index.component.html'
})
export class RegisterIndexComponent {
  private readonly router = inject(Router);
  readonly state = inject(RegisterStateService);

  selectSegment(type: 'AGENT' | 'USER'): void {
    this.state.setAccountType(type);
    this.router.navigate(['/auth/register/host/step-1']);
  }
}
