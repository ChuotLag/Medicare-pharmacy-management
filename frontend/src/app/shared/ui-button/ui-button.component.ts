import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-ui-button',
  standalone: true,
  template: `
    <button [class]="variant" [type]="type" [disabled]="disabled">
      @if (icon) {
        <span class="material-symbols-outlined">{{ icon }}</span>
      }
      <ng-content />
    </button>
  `,
  styleUrl: './ui-button.component.css'
})
export class UiButtonComponent {
  @Input() disabled = false;
  @Input() icon = '';
  @Input() type: 'button' | 'submit' = 'button';
  @Input() variant: 'primary' | 'secondary' | 'ghost' | 'danger' = 'primary';
}
