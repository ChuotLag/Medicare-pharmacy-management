import { Component, Input } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { StatusBadgeComponent } from '../status-badge/status-badge.component';

export interface UiTableColumn {
  key: string;
  label: string;
  type?: 'text' | 'badge' | 'money';
}

@Component({
  selector: 'app-ui-table',
  standalone: true,
  imports: [CurrencyPipe, StatusBadgeComponent],
  template: `
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            @for (column of columns; track column.key) {
              <th>{{ column.label }}</th>
            }
            <th class="actions">Thao tác</th>
          </tr>
        </thead>
        <tbody>
          @for (row of rows; track row['id'] || row['code'] || $index) {
            <tr>
              @for (column of columns; track column.key) {
                <td>
                  @if (column.type === 'badge') {
                    <app-status-badge [label]="row[column.key]" [tone]="badgeTone(row[column.key])" />
                  } @else if (column.type === 'money') {
                    {{ row[column.key] | currency:'VND':'symbol':'1.0-0' }}
                  } @else {
                    {{ row[column.key] }}
                  }
                </td>
              }
              <td class="actions">
                <button class="icon-button" type="button"><span class="material-symbols-outlined">visibility</span></button>
                <button class="icon-button" type="button"><span class="material-symbols-outlined">edit</span></button>
              </td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
  styleUrl: './ui-table.component.css'
})
export class UiTableComponent {
  @Input() columns: UiTableColumn[] = [];
  @Input() rows: Record<string, any>[] = [];

  badgeTone(value: string): 'success' | 'info' | 'warning' | 'danger' | 'neutral' {
    if (['Completed', 'Approved', 'Hoạt động', 'Còn hàng'].includes(value)) return 'success';
    if (['Pending', 'Draft', 'PendingDoctorApproval', 'Đang xử lý'].includes(value)) return 'info';
    if (['Sắp hết hạn', 'Sắp hết hàng'].includes(value)) return 'warning';
    if (['Cancelled', 'Rejected', 'Ngừng hoạt động', 'Hết hạn'].includes(value)) return 'danger';
    return 'neutral';
  }
}
