import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { Order, OrderDetail, OrderQueryRequest } from '../models/order.model';
import { PagedResult } from '../models/paged-result.model';
import { OrderService } from './order.service';

@Injectable({ providedIn: 'root' })
export class StorePrescriptionService {
  private readonly orderService = inject(OrderService);

  getPrescriptions(query: OrderQueryRequest = {}): Observable<PagedResult<Order>> {
    return this.orderService.getOrders(query);
  }

  getPrescriptionOrder(id: string): Observable<OrderDetail> {
    return this.orderService.getOrder(id);
  }
}
