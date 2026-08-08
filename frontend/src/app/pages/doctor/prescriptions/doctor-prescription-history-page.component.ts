import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { LanguageService } from '../../../core/services/language.service';
import { PageHeaderComponent } from '../../../shared/page-header/page-header.component';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';
import { UiButtonComponent } from '../../../shared/ui-button/ui-button.component';
import { UiCardComponent } from '../../../shared/ui-card/ui-card.component';

@Component({
  selector: 'app-doctor-prescription-history-page',
  standalone: true,
  imports: [RouterLink, PageHeaderComponent, TranslatePipe, UiButtonComponent, UiCardComponent],
  templateUrl: './doctor-prescription-history-page.component.html',
  styleUrl: './doctor-prescriptions-page.component.css'
})
export class DoctorPrescriptionHistoryPageComponent {
  readonly languageService = inject(LanguageService);
}
