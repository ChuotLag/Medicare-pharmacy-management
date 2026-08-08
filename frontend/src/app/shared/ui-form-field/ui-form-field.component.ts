import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-ui-form-field',
  standalone: true,
  template: `
    <label [for]="forId">{{ label }}</label>
    <div class="field">
      @if (icon) {
        <span class="material-symbols-outlined">{{ icon }}</span>
      }
      <ng-content />
    </div>
  `,
  styleUrl: './ui-form-field.component.css'
})
export class UiFormFieldComponent {
  @Input() label = '';
  @Input() forId = '';
  @Input() icon = '';
}
