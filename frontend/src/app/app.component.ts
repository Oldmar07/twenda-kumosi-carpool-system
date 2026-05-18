import { Component, OnInit, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { ThemeService } from './core/services/theme.service';
import { LegacyTranslationService } from './core/services/legacy-translation.service';
import { ToastContainerComponent } from './shared/components/toast-container/toast-container.component';
import { LoadingBarComponent } from './shared/components/loading-bar/loading-bar.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, ToastContainerComponent, LoadingBarComponent],
  template: `
    <app-loading-bar />
    <router-outlet />
    <app-toast-container />
  `
})
export class AppComponent implements OnInit {
  private translate = inject(TranslateService);
  private theme = inject(ThemeService);
  private legacyTranslation = inject(LegacyTranslationService);

  ngOnInit(): void {
    // Init translations
    this.translate.addLangs(['pt', 'en']);
    this.translate.setDefaultLang('pt');
    const storedLang = this.theme.language();
    this.translate.use(storedLang);
    this.legacyTranslation.start();
  }
}
