import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Customer } from '../models/customer.model';
import { AuthService } from '../services/auth.service';
import { CustomerService } from '../services/customer.service';

@Component({
  selector: 'app-customers',
  imports: [FormsModule],
  template: `
    <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
      <h2 class="mb-0"><i class="bi bi-people me-2"></i>Customers</h2>
      <input class="form-control w-auto" placeholder="Search..." [ngModel]="search()" (ngModelChange)="search.set($event)">
    </div>

    @if (error()) {
      <div class="alert alert-danger">{{ error() }}</div>
    }

    @if (auth.isAdmin) {
    <div class="card mb-4">
      <div class="card-header">Add a customer</div>
      <form class="card-body row g-2" (ngSubmit)="add()">
        <div class="col-md-3"><input class="form-control" name="firstName" placeholder="First name" [(ngModel)]="form.firstName" required></div>
        <div class="col-md-3"><input class="form-control" name="lastName" placeholder="Last name" [(ngModel)]="form.lastName" required></div>
        <div class="col-md-4"><input class="form-control" type="email" name="email" placeholder="Email" [(ngModel)]="form.email" required></div>
        <div class="col-md-2 d-grid"><button class="btn btn-primary" type="submit"><i class="bi bi-plus-lg"></i> Add</button></div>
      </form>
    </div>
    }

    <div class="table-responsive">
      <table class="table table-striped align-middle">
        <thead><tr><th>ID</th><th>First name</th><th>Last name</th><th>Email</th></tr></thead>
        <tbody>
          @for (c of filtered(); track c.id) {
            <tr><td>{{ c.id }}</td><td>{{ c.firstName }}</td><td>{{ c.lastName }}</td><td>{{ c.email }}</td></tr>
          } @empty {
            <tr><td colspan="4" class="text-center text-muted">No customer</td></tr>
          }
        </tbody>
      </table>
    </div>
  `
})
export class Customers {
  private service = inject(CustomerService);
  auth = inject(AuthService);

  customers = signal<Customer[]>([]);
  search = signal('');
  error = signal('');
  form: Customer = { firstName: '', lastName: '', email: '' };

  filtered = computed(() => {
    const term = this.search().toLowerCase();
    return this.customers().filter(c =>
      `${c.firstName} ${c.lastName} ${c.email}`.toLowerCase().includes(term));
  });

  constructor() {
    this.load();
  }

  load() {
    this.service.list().subscribe({
      next: list => this.customers.set(list),
      error: () => this.error.set('Cannot load customers. Is the gateway running?')
    });
  }

  add() {
    this.service.create(this.form).subscribe({
      next: () => {
        this.form = { firstName: '', lastName: '', email: '' };
        this.error.set('');
        this.load();
      },
      error: () => this.error.set('Cannot create the customer.')
    });
  }
}
