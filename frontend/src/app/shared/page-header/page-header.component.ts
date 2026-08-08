import { Component, Input } from '@angular/core';
import { UiButtonComponent } from '../ui-button/ui-button.component';

@Component({
  selector: 'app-page-header',
  standalone: true,
  imports: [UiButtonComponent],
  template: `
    <header class="page-header">
      <div>
        <h1>{{ title }}</h1>
        <p class="description">{{ description }}</p>
      </div>
      @if (actionLabel) {
        <app-ui-button [icon]="actionIcon">{{ actionLabel }}</app-ui-button>
      }
    </header>
  `,
  styleUrl: './page-header.component.css'
})
export class PageHeaderComponent {
  @Input() eyebrow = 'MediCare Pharmacy';
  @Input() title = '';
  @Input() description = '';
  @Input() actionLabel = '';
  @Input() actionIcon = 'add';
}
