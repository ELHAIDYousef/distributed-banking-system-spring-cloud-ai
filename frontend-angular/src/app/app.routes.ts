import { Routes } from '@angular/router';
import { Customers } from './customers/customers';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'customers' },
  { path: 'customers', component: Customers }
];
