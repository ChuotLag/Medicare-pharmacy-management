import { Component, computed, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

import { PageHeaderComponent } from '../../shared/page-header/page-header.component';
import { StatusBadgeComponent } from '../../shared/status-badge/status-badge.component';
import { UiCardComponent } from '../../shared/ui-card/ui-card.component';
import { UiTableColumn, UiTableComponent } from '../../shared/ui-table/ui-table.component';

interface MetricCard {
  label: string;
  value: string;
  icon: string;
  tone?: string;
}

interface FeaturePageData {
  eyebrow: string;
  title: string;
  description: string;
  actionLabel?: string;
  actionIcon?: string;
  metrics: MetricCard[];
  columns: UiTableColumn[];
  rows: Record<string, any>[];
  sideTitle: string;
  sideItems: string[];
}

@Component({
  selector: 'app-feature-page',
  standalone: true,
  imports: [PageHeaderComponent, StatusBadgeComponent, UiCardComponent, UiTableComponent],
  templateUrl: './feature-page.component.html',
  styleUrl: './feature-page.component.css'
})
export class FeaturePageComponent {
  private readonly route = inject(ActivatedRoute);
  readonly page = computed(() => this.route.snapshot.data as FeaturePageData);
}
