import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';
import { Customer } from '../models/customer.model';

interface CustomerPage {
  _embedded?: { customers: Customer[] };
}

@Injectable({ providedIn: 'root' })
export class CustomerService {
  private http = inject(HttpClient);
  private url = `${environment.apiUrl}/customers`;

  list(): Observable<Customer[]> {
    return this.http
      .get<CustomerPage>(`${this.url}?size=500`)
      .pipe(map(page => page._embedded?.customers ?? []));
  }

  create(customer: Customer): Observable<Customer> {
    return this.http.post<Customer>(this.url, customer);
  }
}
