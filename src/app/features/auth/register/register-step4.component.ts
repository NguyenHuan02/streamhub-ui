
import { Component, inject, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { RegisterStateService } from './services/register-state.service';

@Component({
  selector: 'app-register-step4',
  standalone: true,
  imports: [CommonModule],
  styleUrl: './register.css',
  templateUrl: './register-step4.component.html'
})
export class RegisterStep4Component {
  private readonly router = inject(Router);
  readonly state = inject(RegisterStateService);

  constructor() {
    effect(() => {
      if (this.state.registrationSuccess()) {
        this.router.navigate(['/auth/register/success']);
      }
    });
  }

  goToPrevStep(): void {
    this.router.navigate(['/auth/register/host/step-3']);
  }

  toggleTerms(): void {
    this.state.termsAccepted.update(v => !v);
  }
}
