import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { RegisterStateService } from '../services/register-state.service';

export const registerStepGuard: CanActivateFn = (route, state) => {
  const registerState = inject(RegisterStateService);
  const router = inject(Router);

  // Determine which step is being navigated to
  const url = state.url;
  const form = registerState.registerForm;

  // Function to check validity of a specific set of fields
  const areFieldsValid = (fields: string[]) => {
    return fields.every(field => {
      const control = form.get(field);
      return control && control.valid;
    });
  };

  const step1Fields = ['username', 'email', 'password', 'firstName', 'lastName', 'phoneNumber'];
  const step2Fields = ['propertyName', 'propertyType', 'city', 'address'];

  if (url.includes('step-2')) {
    if (!areFieldsValid(step1Fields)) {
      // Step 1 is not fully valid yet, so we block Step 2 and send them to Step 1
      return router.createUrlTree(['/auth/register/host/step-1']);
    }
  }

  if (url.includes('step-3') || url.includes('step-4')) {
    if (!areFieldsValid(step1Fields)) {
      return router.createUrlTree(['/auth/register/host/step-1']);
    }
    if (!areFieldsValid(step2Fields) && registerState.accountType() === 'AGENT') {
      return router.createUrlTree(['/auth/register/host/step-2']);
    }
  }

  return true;
};
