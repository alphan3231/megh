import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { InertiaLink, router } from '../../inertia';
import { AppLayout } from '../../layouts/app-layout.component';
import { ConfirmDialog } from '../../components/confirm-dialog.component';
import { initials, useAuth } from '../../auth';

type Contact = { id: number; name: string; email: string; addedBy: string; createdAt: string };
type Stats = { total: number; domains: number; at: string };

@Component({
  imports: [AppLayout, InertiaLink, ConfirmDialog, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-layout [breadcrumbs]="[{ label: 'Contacts' }]">
      <div class="page-head">
        <div>
          <h1 class="m-page-title">Contacts</h1>
          <p class="m-page-subtitle">Stats computed at <span class="m-mono">{{ stats().at | date: 'mediumTime' }}</span></p>
        </div>
        <span class="m-spacer"></span>
        <button type="button" class="m-btn" (click)="refreshStats()">
          <svg class="m-icon"><use href="#i-refresh" /></svg> Refresh stats
        </button>
        @if (can('contacts.create')) {
          <a inertiaLink="/contacts/create" class="m-btn m-btn-primary">
            <svg class="m-icon"><use href="#i-plus" /></svg> Add contact
          </a>
        }
      </div>

      <div class="m-grid m-grid-2 stats">
        <div class="m-card m-stat">
          <span class="m-stat-icon"><svg class="m-icon"><use href="#i-users" /></svg></span>
          <div><div class="m-stat-value">{{ stats().total }}</div><div class="m-stat-label">Contacts</div></div>
        </div>
        <div class="m-card m-stat">
          <span class="m-stat-icon is-green"><svg class="m-icon"><use href="#i-layers" /></svg></span>
          <div><div class="m-stat-value">{{ stats().domains }}</div><div class="m-stat-label">Email domains</div></div>
        </div>
      </div>

      <div class="m-card">
        <div class="m-card-header">
          <form class="m-input-icon search" role="search" (submit)="$event.preventDefault(); search(q.value)">
            <svg class="m-icon"><use href="#i-search" /></svg>
            <input #q class="m-input" type="search" name="q" placeholder="Search by name or email" [value]="filters().q" aria-label="Search contacts" />
          </form>
          @if (filters().q) {
            <button type="button" class="m-btn m-btn-ghost m-btn-sm" (click)="q.value = ''; search('')">Clear</button>
          }
        </div>
        <div class="m-table-wrap">
          <table class="m-table">
            <thead>
              <tr><th>Name</th><th>Email</th><th>Added by</th><th>Added</th><th class="m-num">Actions</th></tr>
            </thead>
            <tbody>
              @for (c of contacts(); track c.id) {
                <tr>
                  <td>
                    <div class="m-cell-user">
                      <span class="m-avatar m-avatar-sm">{{ initials(c.name) }}</span>
                      <strong>{{ c.name }}</strong>
                    </div>
                  </td>
                  <td class="m-mono">{{ c.email }}</td>
                  <td class="m-muted">{{ c.addedBy }}</td>
                  <td class="m-muted nowrap">{{ c.createdAt | date: 'mediumDate' }}</td>
                  <td class="m-num actions">
                    @if (can('contacts.update')) {
                      <a class="m-btn m-btn-ghost m-btn-sm m-btn-icon" [inertiaLink]="'/contacts/' + c.id + '/edit'" [attr.aria-label]="'Edit ' + c.name" title="Edit">
                        <svg class="m-icon"><use href="#i-pencil" /></svg>
                      </a>
                    }
                    @if (can('contacts.delete')) {
                      <button type="button" class="m-btn m-btn-ghost m-btn-sm m-btn-icon is-danger" (click)="deleting.set(c)" [attr.aria-label]="'Delete ' + c.name" title="Delete">
                        <svg class="m-icon"><use href="#i-trash" /></svg>
                      </button>
                    }
                    @if (!can('contacts.update') && !can('contacts.delete')) {
                      <span class="m-badge">Read only</span>
                    }
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="5" class="m-muted">{{ filters().q ? 'No contacts match "' + filters().q + '".' : 'No contacts yet.' }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>

      <ui-confirm
        [open]="!!deleting()"
        title="Delete this contact?"
        [message]="deleteMessage()"
        [busy]="busy()"
        (confirm)="destroy()"
        (cancel)="deleting.set(null)"
      />
    </app-layout>
  `,
})
export default class ContactsIndex {
  readonly contacts = input.required<Contact[]>();
  readonly stats = input.required<Stats>();
  readonly filters = input<{ q: string }>({ q: '' });

  protected readonly initials = initials;
  protected readonly can = useAuth().can;
  protected readonly deleting = signal<Contact | null>(null);
  protected readonly busy = signal(false);
  protected readonly deleteMessage = computed(
    () => `${this.deleting()?.name ?? ''} will be removed for everyone. This can't be undone.`,
  );

  /** A partial reload: only `stats` is requested and resolved on the server. */
  refreshStats() {
    router.reload({ only: ['stats'] });
  }

  protected search(q: string) {
    router.get('/contacts', q ? { q } : {}, { preserveState: true, replace: true });
  }

  protected destroy() {
    const contact = this.deleting();
    if (!contact) return;
    router.delete(`/contacts/${contact.id}`, {
      preserveScroll: true,
      onStart: () => this.busy.set(true),
      onFinish: () => {
        this.busy.set(false);
        this.deleting.set(null);
      },
    });
  }
}
