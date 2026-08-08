import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-ui-card',
  standalone: true,
  template: `
    @if (title || subtitle || icon) {
      <div class="card-header">
        @if (icon) {
          <span class="card-icon material-symbols-outlined">{{ icon }}</span>
        }
        <div>
          @if (title) {
            <h3>{{ title }}</h3>
          }
          @if (subtitle) {
            <p>{{ subtitle }}</p>
          }
        </div>
      </div>
    }
    <ng-content />
  `,
  styleUrl: './ui-card.component.css'
})
export class UiCardComponent {
  @Input() title = '';
  @Input() subtitle = '';
  @Input() icon = '';
}
