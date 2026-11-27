import { CurrencyPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Account } from '../models/account.model';
import { AccountService } from '../services/account.service';

@Component({
  selector: 'app-accounts',
  imports: [RouterLink, CurrencyPipe],
  template: `
    <h2 class="mb-3"><i class="bi bi-credit-card me-2"></i>Accounts</h2>

    @if (error()) {
      <div class="alert alert-danger">{{ error() }}</div>
    }

    <div class="table-responsive">
      <table class="table table-striped align-middle">
        <thead><tr><th>Account</th><th>Customer</th><th>Type</th><th class="text-end">Balance</th><th></th></tr></thead>
        <tbody>
          @for (a of accounts(); track a.accountId) {
            <tr>
              <td class="text-truncate" style="max-width: 160px">{{ a.accountId }}</td>
              <td>{{ a.customer?.firstName }} {{ a.customer?.lastName }}</td>
              <td><span class="badge text-bg-secondary">{{ a.type }}</span></td>
              <td class="text-end">{{ a.balance | currency: a.currency }}</td>
              <td class="text-end"><a class="btn btn-sm btn-outline-primary" [routerLink]="['/accounts', a.accountId]">Details</a></td>
            </tr>
          } @empty {
            <tr><td colspan="5" class="text-center text-muted">No account</td></tr>
          }
        </tbody>
      </table>
    </div>
  `
})
export class Accounts {
  private service = inject(AccountService);

  accounts = signal<Account[]>([]);
  error = signal('');

  constructor() {
    this.service.list().subscribe({
      next: list => this.accounts.set(list),
      error: () => this.error.set('Cannot load accounts. Is the gateway running?')
    });
  }
}
