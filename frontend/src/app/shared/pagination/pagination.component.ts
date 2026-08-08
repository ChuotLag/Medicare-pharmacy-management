import { Component, EventEmitter, Input, Output } from '@angular/core';

import { TranslatePipe } from '../pipes/translate.pipe';
import { UiButtonComponent } from '../ui-button/ui-button.component';

@Component({
  selector: 'app-pagination',
  standalone: true,
  imports: [TranslatePipe, UiButtonComponent],
  template: `
    <footer class="pagination">
      <span>{{ 'total' | translate }}: {{ totalItems }}</span>
      <span>{{ 'page' | translate }} {{ safePage }} / {{ safeTotalPages }}</span>
      <div class="pagination-actions">
        <app-ui-button variant="ghost" icon="chevron_left" [disabled]="disabled || safePage <= 1" (click)="goTo(safePage - 1)">
          {{ 'previous' | translate }}
        </app-ui-button>
        @for (item of visiblePages; track item) {
          <button class="page-number" type="button" [class.active]="item === safePage" [disabled]="disabled" (click)="goTo(item)">
            {{ item }}
          </button>
        }
        <app-ui-button variant="ghost" icon="chevron_right" [disabled]="disabled || safePage >= safeTotalPages" (click)="goTo(safePage + 1)">
          {{ 'next' | translate }}
        </app-ui-button>
      </div>
    </footer>
  `,
  styleUrl: './pagination.component.css'
})
export class PaginationComponent {
  @Input() page = 1;
  @Input() pageSize = 25;
  @Input() totalItems = 0;
  @Input() totalPages = 1;
  @Input() disabled = false;
  @Output() pageChange = new EventEmitter<number>();

  get safePage(): number {
    return Math.max(1, this.page || 1);
  }

  get safeTotalPages(): number {
    return Math.max(1, this.totalPages || Math.ceil((this.totalItems || 0) / (this.pageSize || 25)) || 1);
  }

  get visiblePages(): number[] {
    const start = Math.max(1, this.safePage - 2);
    const end = Math.min(this.safeTotalPages, start + 4);
    return Array.from({ length: end - start + 1 }, (_, index) => start + index);
  }

  goTo(page: number): void {
    if (this.disabled || page < 1 || page > this.safeTotalPages || page === this.safePage) {
      return;
    }

    this.pageChange.emit(page);
  }
}
