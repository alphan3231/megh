import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { InertiaLink } from '../inertia';
import { useAuth } from '../auth';
import { nextTheme, theme, THEMES } from '../theme';
import logoUrl from '../megh-logo.svg';

const FEATURES = [
  { icon: 'i-lock', title: 'Sessions and login', text: 'Log in, sign up, password resets and throttled attempts, on Megh sessions.' },
  { icon: 'i-shield', title: 'Roles and permissions', text: 'Routes check permissions with @Authorized; the sidebar hides what you cannot open.' },
  { icon: 'i-layers', title: 'Inertia + Angular', text: 'Server routes return pages; Angular renders them without full reloads.' },
];

/** The public landing page. */
@Component({
  imports: [InertiaLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'welcome' },
  template: `
    <header class="m-app-header">
      <a inertiaLink="/" class="m-header-box m-brand">
        <img [src]="logoUrl" alt="MeghJs" />
        <span class="m-brand-divider"></span>
        <span class="m-brand-name">Contacts</span>
      </a>
      <span class="m-header-spacer"></span>
      <button type="button" class="m-btn m-btn-ghost m-btn-icon" (click)="nextTheme()" [attr.aria-label]="'Theme: ' + themeLabel()">
        <svg class="m-icon"><use [attr.href]="'#' + themeIcon()" /></svg>
      </button>
      @if (user()) {
        <a inertiaLink="/dashboard" class="m-btn m-btn-primary">Dashboard</a>
      } @else {
        <a inertiaLink="/login" class="m-btn m-btn-ghost">Log in</a>
        <a inertiaLink="/register" class="m-btn m-btn-primary">Sign up</a>
      }
    </header>

    <main class="hero">
      <span class="m-badge m-badge-brand">{{ framework() }} · {{ version() }}</span>
      <h1>A starter app with accounts,<br />roles and permissions.</h1>
      <p class="m-muted">
        A Megh backend and an Angular frontend joined by Inertia: log in as an admin, an editor or a viewer
        and see what each one can do.
      </p>
      <div class="m-row hero-actions">
        @if (user()) {
          <a inertiaLink="/dashboard" class="m-btn m-btn-primary m-btn-lg">
            Go to the dashboard <svg class="m-icon"><use href="#i-arrow-right" /></svg>
          </a>
        } @else {
          <a inertiaLink="/login" class="m-btn m-btn-primary m-btn-lg">
            Log in <svg class="m-icon"><use href="#i-arrow-right" /></svg>
          </a>
          <a inertiaLink="/register" class="m-btn m-btn-lg">Create an account</a>
        }
      </div>

      <div class="m-grid m-grid-3 features">
        @for (f of features; track f.title) {
          <div class="m-card m-card-body">
            <span class="m-stat-icon"><svg class="m-icon"><use [attr.href]="'#' + f.icon" /></svg></span>
            <h3>{{ f.title }}</h3>
            <p class="m-muted">{{ f.text }}</p>
          </div>
        }
      </div>
    </main>
  `,
})
export default class Welcome {
  readonly framework = input.required<string>();
  readonly version = input.required<string>();

  protected readonly logoUrl = logoUrl;
  protected readonly features = FEATURES;
  protected readonly user = useAuth().user;
  protected readonly themeLabel = computed(() => THEMES.find((t) => t.value === theme())!.label);
  protected readonly themeIcon = computed(() => THEMES.find((t) => t.value === theme())!.icon);
  protected readonly nextTheme = nextTheme;
}
