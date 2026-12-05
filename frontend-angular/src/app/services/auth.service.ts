import { Injectable, inject, signal } from '@angular/core';
import { AuthConfig, OAuthService } from 'angular-oauth2-oidc';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private oauth = inject(OAuthService);

  userName = signal('');
  roles = signal<string[]>([]);

  async init(): Promise<void> {
    const config: AuthConfig = {
      issuer: environment.keycloakIssuer,
      clientId: environment.keycloakClientId,
      redirectUri: window.location.origin + '/',
      responseType: 'code',
      scope: 'openid profile email',
      requireHttps: false,
      showDebugInformation: false
    };
    this.oauth.configure(config);
    await this.oauth.loadDiscoveryDocumentAndLogin();
    this.oauth.setupAutomaticSilentRefresh();
    this.readUser();
  }

  get accessToken(): string {
    return this.oauth.getAccessToken();
  }

  get isAdmin(): boolean {
    return this.roles().includes('ADMIN');
  }

  logout(): void {
    this.oauth.logOut();
  }

  private readUser(): void {
    const claims = this.oauth.getIdentityClaims() as Record<string, string> | null;
    this.userName.set(claims?.['preferred_username'] ?? '');
    const payload = this.accessToken.split('.')[1];
    if (payload) {
      const json = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')));
      this.roles.set(json.realm_access?.roles ?? []);
    }
  }
}
