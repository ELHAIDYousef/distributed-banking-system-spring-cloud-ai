import { Routes } from '@angular/router';
import { AccountDetails } from './accounts/account-details';
import { Accounts } from './accounts/accounts';
import { Customers } from './customers/customers';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'customers' },
  { path: 'customers', component: Customers },
  { path: 'accounts', component: Accounts },
  { path: 'accounts/:id', component: AccountDetails }
];
