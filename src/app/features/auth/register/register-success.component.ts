
import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { RegisterStateService } from './services/register-state.service';

@Component({
  selector: 'app-register-success',
  standalone: true,
  imports: [CommonModule, RouterLink],
  styleUrl: './register.css',
  templateUrl: './register-success.component.html'
})
export class RegisterSuccessComponent {
  readonly state = inject(RegisterStateService);
}
