import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-navbar',
  imports: [RouterLink, RouterLinkActive],
  template: `
    <nav class="navbar navbar-expand-md navbar-dark bg-primary">
      <div class="container">
        <a class="navbar-brand" routerLink="/"><i class="bi bi-bank2 me-2"></i>eBank</a>
        <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#menu">
          <span class="navbar-toggler-icon"></span>
        </button>
        <div class="collapse navbar-collapse" id="menu">
          <ul class="navbar-nav me-auto">
            <li class="nav-item">
              <a class="nav-link" routerLink="/customers" routerLinkActive="active">
                <i class="bi bi-people me-1"></i>Customers
              </a>
            </li>
            <li class="nav-item">
              <a class="nav-link" routerLink="/accounts" routerLinkActive="active">
                <i class="bi bi-credit-card me-1"></i>Accounts
              </a>
            </li>
            <li class="nav-item">
              <a class="nav-link" routerLink="/chat" routerLinkActive="active">
                <i class="bi bi-robot me-1"></i>AI Chat
              </a>
            </li>
          </ul>
          <span class="navbar-text text-white me-3">
            <i class="bi bi-person-circle me-1"></i>{{ auth.userName() }}
            @if (auth.isAdmin) { <span class="badge text-bg-warning ms-1">ADMIN</span> }
          </span>
          <button class="btn btn-outline-light btn-sm" type="button" (click)="auth.logout()">
            <i class="bi bi-box-arrow-right"></i> Logout
          </button>
        </div>
      </div>
    </nav>
  `
})
export class Navbar {
  auth = inject(AuthService);
}
