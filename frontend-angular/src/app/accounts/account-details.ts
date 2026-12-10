import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Account } from '../models/account.model';
import { AccountService } from '../services/account.service';

@Component({
  selector: 'app-account-details',
  imports: [RouterLink, CurrencyPipe, DatePipe],
  template: `
    <a class="btn btn-link ps-0" routerLink="/accounts"><i class="bi bi-arrow-left"></i> Back</a>
    @if (error()) {
      <div class="alert alert-danger">{{ error() }}</div>
    }
    @if (account(); as a) {
      <div class="card">
        <div class="card-header">Account {{ a.accountId }}</div>
        <ul class="list-group list-group-flush">
          <li class="list-group-item"><strong>Type:</strong> {{ a.type }}</li>
          <li class="list-group-item"><strong>Balance:</strong> {{ a.balance | currency: a.currency }}</li>
          <li class="list-group-item"><strong>Created:</strong> {{ a.createdAt | date }}</li>
          <li class="list-group-item"><strong>Customer:</strong> {{ a.customer?.firstName }} {{ a.customer?.lastName }} ({{ a.customer?.email }})</li>
        </ul>
      </div>
    }
  `
})
export class AccountDetails {
  private service = inject(AccountService);

  id = input.required<string>();
  account = signal<Account | null>(null);
  error = signal('');

  ngOnInit() {
    this.service.get(this.id()).subscribe({
      next: a => this.account.set(a),
      error: () => this.error.set('Account not found.')
    });
  }
}
