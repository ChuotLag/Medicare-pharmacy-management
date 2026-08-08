import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  template: '<span class="badge" [class]="tone">{{ label }}</span>',
  styleUrl: './status-badge.component.css'
})
export class StatusBadgeComponent {
  @Input({ required: true }) label = '';
  @Input() tone: 'success' | 'info' | 'warning' | 'danger' | 'neutral' = 'neutral';
}
