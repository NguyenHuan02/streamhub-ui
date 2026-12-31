import { Pipe, PipeTransform, inject } from '@angular/core';
import { LanguageService } from './language.service';

@Pipe({
  name: 'translate',
  standalone: true,
  pure: false
})
export class TranslatePipe implements PipeTransform {
  private readonly langService = inject(LanguageService);

  transform(key: string, params?: Record<string, any>): string {
    if (!key) return '';
    // Read currentLang signal explicitly for Angular template reactivity
    const _lang = this.langService.currentLang();
    return this.langService.t(key, params);
  }
}
