import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { InertiaLink, useForm } from '../../inertia';
import { AuthLayout } from '../../layouts/auth-layout.component';
import { Field } from '../../components/field.component';
import { ROLE_LABELS, type Role } from '../../auth';

@Component({
  imports: [AuthLayout, Field, InertiaLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <auth-layout title="Log in to your account" description="Enter your email and password below.">
      <form class="m-stack" (submit)="$event.preventDefault(); submit()" novalidate>
        <ui-field [form]="form" name="email" label="Email" type="email" icon="i-mail" autocomplete="email" placeholder="you@example.com" [autofocus]="true" />
        <ui-field [form]="form" name="password" label="Password" type="password" icon="i-lock" autocomplete="current-password">
          <a hint inertiaLink="/forgot-password" class="field-hint">Forgot password?</a>
        </ui-field>
        <button class="m-btn m-btn-primary m-btn-block" [class.is-loading]="form.processing()" [disabled]="form.processing()">
          Log in
        </button>
      </form>
      <p class="auth-switch">Don't have an account? <a inertiaLink="/register">Sign up</a></p>

      <div below class="m-card demo">
        <p class="m-sidebar-label">Demo accounts · password <code>password</code></p>
        <div class="demo-list">
          @for (d of demoUsers(); track d.email) {
            <button type="button" class="demo-user" (click)="fill(d.email)">
              <span class="m-badge" [class.m-badge-brand]="d.role === 'admin'" [class.m-badge-success]="d.role === 'editor'">{{ roleLabels[d.role] }}</span>
              <span class="m-mono">{{ d.email }}</span>
            </button>
          }
        </div>
      </div>
    </auth-layout>
  `,
})
export default class Login {
  readonly demoUsers = input<{ email: string; role: Role }[]>([]);
  protected readonly roleLabels = ROLE_LABELS;
  protected readonly form = useForm({ email: '', password: '' });

  protected fill(email: string) {
    this.form.set('email', email);
    this.form.set('password', 'password');
  }

  submit() {
    this.form.post('/login', { onFinish: () => this.form.reset('password') });
  }
}
