import { customerHeader, customerContent } from './customer-profile-view.js';
import { recordPayment } from './payment-workflow.js';
import { refreshProgress } from './slot-progress.js';
import { operationsSource } from './operations-source.js';
import { actionForm } from './operations-ui.js';
import { esc, field, area, modal, enhance, message, icon } from './ui.js';
import { adminUrl, backLink, openBooking } from './navigation.js';
import { bookingStatus } from './bookings.js';
import { db, rows, result, save, remove, imageUrl } from '../services/supabase.js';
import './mobile-flow.css';
import './customer-profile.css';

export async function mountCustomerProfile(id, { preview = false } = {}) {
  const source = await operationsSource(preview),
    data = await source.load(),
    route = (p) => adminUrl(p, preview);
  let person = data.profiles.find((p) => p.id === id);
  if (preview && person)
    person = {
      ...person,
      ...JSON.parse(sessionStorage.getItem('turf.preview-customer.' + id) || '{}'),
    };
  if (!person) {
    document.querySelector('#admin-app').innerHTML =
      '<main class="a-content"><h1>Customer unavailable</h1><a href="' +
      route('customers') +
      '">Back to Customers</a></main>';
    return;
  }
  const bookings = data.bookings.filter((b) => b.user_id === id),
    payments = data.payments.filter((p) => p.customer_id === id);
  const returnTo = backLink(route('customers')),
    query = new URLSearchParams(location.search),
    tabs = ['Bookings', 'Payments', 'Notes', 'Photos'];
  let tab = tabs.includes(query.get('tab')) ? query.get('tab') : 'Bookings',
    filter = query.get('filter') || 'all',
    search = query.get('search') || '',
    sort = query.get('sort') === 'oldest' ? 'oldest' : 'latest',
    limit = 20,
    notes = [],
    photos = [],
    photoUrls = new Map(),
    communications = [],
    notesError = '',
    communicationError = '',
    avatar = '',
    expanded = bookings
      .filter((b) => bookingStatus(b) === 'upcoming')
      .sort(
        (a, b) => a.booking_date.localeCompare(b.booking_date) || a.hours[0] - b.hours[0],
      )[0]?.id;
  const persistPerson = () =>
    sessionStorage.setItem('turf.preview-customer.' + id, JSON.stringify(person));
  async function loadExtras() {
    if (preview) {
      notes = JSON.parse(sessionStorage.getItem('turf.preview-notes.' + id) || '[]');
      return;
    }
    const loaded = await Promise.allSettled([
      rows('admin_customer_notes', (q) =>
        q.eq('customer_id', id).order('created_at', { ascending: false }),
      ),
      rows('gameplay_photos', (q) => q.eq('customer_id', id)),
      result(db.rpc('customer_communications', { p_id: id })),
      person.avatar_url ? imageUrl('avatars', person.avatar_url) : Promise.resolve(''),
    ]);
    if (loaded[0].status === 'fulfilled') notes = loaded[0].value;
    else notesError = 'Notes could not be loaded. Refresh to retry.';
    if (loaded[1].status === 'fulfilled') {
      photos = loaded[1].value;
      const urls = await Promise.allSettled(
        photos.map((photo) => imageUrl('gameplay-photos', photo.storage_path)),
      );
      photoUrls = new Map(
        photos.flatMap((photo, index) =>
          urls[index].status === 'fulfilled' ? [[photo.id, urls[index].value]] : [],
        ),
      );
    }
    if (loaded[2].status === 'fulfilled' && Array.isArray(loaded[2].value))
      communications = loaded[2].value;
    else
      communicationError =
        'Communication history requires the connected database update or additional access.';
    if (loaded[3].status === 'fulfilled') avatar = loaded[3].value;
  }
  await loadExtras();
  const content = () =>
    customerContent({
      person,
      bookings,
      payments,
      data,
      source,
      route,
      id,
      tab,
      filter,
      search,
      sort,
      limit,
      notes,
      notesError,
      communications,
      communicationError,
      photos,
      photoUrls,
    });
  function render() {
    const app = document.querySelector('#admin-app');
    document.body.classList.add('turf-dashboard-body', 'mobile-admin-flow');
    app.className = 'td-app cp-app';
    app.innerHTML =
      customerHeader({ person, avatar, returnTo, bookings, payments, tab, tabs }) +
      `<main class="a-content cp-content" id="cp-panel" role="tabpanel" aria-labelledby="cp-tab-${tab}">${content()}
        ${tab === 'Notes' && source.can('customers') ? `<section class="cp-admin-actions" aria-label="Admin actions"><h2>Admin Actions</h2><div><button type="button" data-block class="${person.is_blocked ? '' : 'danger'}">${icon(person.is_blocked ? 'shield-check' : 'ban')}${person.is_blocked ? 'Unblock Customer' : 'Block Customer'}</button></div></section>` : ''}
        ${preview ? '<p class="flow-preview">Simulation · Local sample customer</p>' : ''}</main>`;
    if (preview)
      app
        .querySelectorAll('[data-dash-route]')
        .forEach((a) => (a.href = route(a.dataset.dashRoute)));
    enhance();
    const u = new URL(location.href);
    u.searchParams.set('tab', tab);
    u.searchParams.set('filter', filter);
    u.searchParams.set('sort', sort);
    if (search) u.searchParams.set('search', search);
    else u.searchParams.delete('search');
    history.replaceState({}, '', u);
    app.querySelectorAll('[data-tab]').forEach(
      (el) =>
        (el.onclick = () => {
          tab = el.dataset.tab;
          limit = 20;
          render();
        }),
    );
    app.querySelector('.cp-tabs').onkeydown = (e) => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
      e.preventDefault();
      const index = tabs.indexOf(tab);
      tab =
        tabs[
          e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? 3
              : (index + (e.key === 'ArrowRight' ? 1 : 3)) % 4
        ];
      render();
      app.querySelector('#cp-tab-' + tab).focus();
    };
    app.querySelectorAll('[data-filter]').forEach(
      (el) =>
        (el.onclick = () => {
          filter = el.dataset.filter;
          limit = 20;
          render();
        }),
    );
    app.querySelector('[data-sort]')?.addEventListener('change', (event) => {
      sort = event.target.value === 'oldest' ? 'oldest' : 'latest';
      render();
    });
    app.querySelector('[type="search"]')?.addEventListener('input', (e) => {
      search = e.target.value;
      render();
      const input = app.querySelector('[type="search"]');
      input.focus();
      input.setSelectionRange(search.length, search.length);
    });
    app
      .querySelectorAll('[data-open]')
      .forEach((el) => (el.onclick = () => openBooking(el.dataset.open)));
    app.querySelector('[data-more]')?.addEventListener('click', () => {
      limit += 20;
      render();
    });
    app.querySelector('[data-menu]').onclick = () => {
      const d = modal(
        'Customer actions',
        `<button type="button" class="a-btn" data-edit-menu>Edit Profile</button><button type="button" class="a-btn" data-more-menu>Notes & Customer Management</button><button type="button" class="a-btn" data-gallery-menu>Gameplay Photos</button>${source.can('customers') ? `<button type="button" class="a-btn ${person.is_blocked ? '' : 'danger'}" data-block-menu>${person.is_blocked ? 'Unblock Customer' : 'Block Customer'}</button>` : ''}`,
      );
      d.querySelector('[data-gallery-menu]').onclick = () => {
        d.close();
        tab = 'Photos';
        render();
      };
      d.querySelector('[data-edit-menu]').onclick = edit;
      d.querySelector('[data-more-menu]').onclick = () => {
        d.close();
        tab = 'Notes';
        render();
      };
      d.querySelector('[data-block-menu]')?.addEventListener('click', () => {
        d.close();
        toggleBlock();
      });
    };
    app.querySelector('[data-more-menu]')?.addEventListener(
      'click',
      app.querySelector('[data-menu]').onclick,
    );
    app.querySelectorAll('[data-expand]').forEach(
      (el) =>
        (el.onclick = () => {
          expanded = expanded === el.dataset.expand ? null : el.dataset.expand;
          render();
        }),
    );
    app.querySelectorAll('[data-pay]').forEach(
      (el) =>
        (el.onclick = () =>
          recordPayment(
            source,
            data,
            bookings.find((b) => b.id === el.dataset.pay),
          )),
    );
    app.querySelectorAll('[data-cancel]').forEach(
      (el) =>
        (el.onclick = () =>
          actionForm(
            'Cancel Booking?',
            field('Cancellation reason', 'reason', '', 'text', 'required minlength="3"'),
            'Confirm cancellation',
            async (v) => {
              await source.cancel(el.dataset.cancel, v.reason);
              bookings.find((b) => b.id === el.dataset.cancel).status = 'cancelled';
              render();
            },
          )),
    );
    app.querySelectorAll('[data-note-menu]').forEach(
      (el) =>
        (el.onclick = () => {
          const note = notes.find((n) => n.id === el.dataset.noteMenu),
            d = modal(
              'Note actions',
              '<button type="button" class="a-btn" data-edit-note>Edit Note</button><button type="button" class="a-btn danger" data-delete-note>Delete Note</button>',
            );
          d.querySelector('[data-edit-note]').onclick = () => editNote(note);
          d.querySelector('[data-delete-note]').onclick = () =>
            actionForm(
              'Delete internal note?',
              '<p>Remove this note?</p>',
              'Delete note',
              async () => {
                if (preview) {
                  notes = notes.filter((n) => n.id !== note.id);
                  storeNotes();
                } else await remove('admin_customer_notes', note.id);
                await loadExtras();
                render();
              },
            );
        }),
    );
    app.querySelector('[data-add-note]')?.addEventListener('click', () => editNote());
    app
      .querySelectorAll('[data-edit-note]')
      .forEach(
        (el) => (el.onclick = () => editNote(notes.find((n) => n.id === el.dataset.editNote))),
      );
    app.querySelectorAll('[data-delete-note]').forEach(
      (el) =>
        (el.onclick = () =>
          actionForm(
            'Delete internal note?',
            '<p>This removes the selected note.</p>',
            'Delete note',
            async () => {
              if (preview) {
                notes = notes.filter((n) => n.id !== el.dataset.deleteNote);
                storeNotes();
              } else await remove('admin_customer_notes', el.dataset.deleteNote);
              await loadExtras();
              render();
            },
          )),
    );
    app.querySelector('[data-tags]')?.addEventListener('click', () =>
      actionForm(
        'Customer Tags',
        field(
          'Tags (comma separated)',
          'tags',
          (person.tags || []).join(', '),
          'text',
          'maxlength="300"',
        ),
        'Save tags',
        async (v) => {
          const tags = [
            ...new Set(
              v.tags
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean),
            ),
          ];
          if (tags.length > 10 || tags.some((s) => s.length > 30))
            throw Error('Use up to 10 tags, each at most 30 characters');
          if (!preview) await result(db.rpc('set_customer_tags', { p_id: id, p_tags: tags }));
          person.tags = tags;
          if (preview) persistPerson();
          render();
        },
      ),
    );
    app.querySelector('[data-block]')?.addEventListener('click', toggleBlock);
    app
      .querySelector('[data-communication]')
      ?.addEventListener('click', () =>
        modal(
          'Communication History',
          communicationError
            ? `<p>${communicationError}</p>`
            : communications
                .map(
                  (n) =>
                    `<article class="cp-note"><strong>${esc(n.title)}</strong><p>${esc(n.message)}</p><small>${new Date(n.created_at).toLocaleString('en-IN')}</small></article>`,
                )
                .join('') ||
                '<p>No recorded venue notifications. Calls, WhatsApp and SMS sent outside this app are not tracked.</p>',
        ),
      );
    const showPhotos = async () => {
      try {
        const urls = await Promise.all(
          photos.map((p) => imageUrl('gameplay-photos', p.storage_path)),
        );
        const d = modal(
          'Gameplay Photos',
          photos
            .map(
              (p, i) =>
                `<button type="button" data-photo="${p.id}"><img width="100" src="${esc(urls[i])}" alt="Gameplay photo"></button>`,
            )
            .join('') || '<div class="a-gallery">No gameplay photos yet.</div>',
        );
        d.querySelectorAll('[data-photo]').forEach(
          (el) =>
            (el.onclick = () => {
              const p = photos.find((p) => p.id === el.dataset.photo);
              actionForm(
                'Delete photo',
                '<p>Remove this customer photo?</p>',
                'Delete photo',
                async () => {
                  await result(db.storage.from('gameplay-photos').remove([p.storage_path]));
                  await remove('gameplay_photos', p.id);
                  await loadExtras();
                  render();
                },
              );
            }),
        );
      } catch (e) {
        message(e.message, true);
      }
    };
  }
  function toggleBlock() {
    actionForm(
      person.is_blocked ? 'Unblock Customer?' : 'Block Customer?',
      '<p>Existing bookings and payments are preserved.</p>',
      person.is_blocked ? 'Unblock' : 'Block',
      async () => {
        if (!preview)
          await result(db.rpc('manage_profile', { p_id: id, p_blocked: !person.is_blocked }));
        person.is_blocked = !person.is_blocked;
        if (preview) persistPerson();
        render();
      },
    );
  }
  function edit() {
    actionForm(
      'Edit Customer Profile',
      field(
        'Full name',
        'full_name',
        person.full_name,
        'text',
        'required minlength="2" maxlength="100"',
      ) +
        field('Contact email', 'email', person.email || '', 'email') +
        area('Location / area', 'address', person.address || '') +
        field('PIN', 'pin_code', person.pin_code || '', 'text', 'pattern="[1-9][0-9]{5}"') +
        '<p class="op-note">Mobile identity is protected. Changes to the login phone or email require the verified account flow.</p>',
      'Save Profile',
      async (v) => {
        if (!preview)
          await result(
            db.rpc('update_customer_details', {
              p_id: id,
              p_name: v.full_name,
              p_email: v.email,
              p_address: v.address,
              p_pin: v.pin_code,
            }),
          );
        person = { ...person, ...v };
        if (preview) persistPerson();
        render();
      },
    );
  }
  const storeNotes = () =>
    sessionStorage.setItem('turf.preview-notes.' + id, JSON.stringify(notes));
  function editNote(note) {
    actionForm(
      note ? 'Edit Note' : 'Add Note',
      area('Internal note', 'note', note?.note || ''),
      'Save Note',
      async (v) => {
        if (v.note.trim().length < 1 || v.note.length > 4000)
          throw Error('Enter a note of 1–4000 characters');
        if (preview) {
          const next = {
            id: note?.id || crypto.randomUUID(),
            author_id: note?.author_id || 'preview-admin',
            updated_at: new Date().toISOString(),
            created_at: note?.created_at || new Date().toISOString(),
            note: v.note,
          };
          notes = note ? notes.map((n) => (n.id === note.id ? next : n)) : [next, ...notes];
          storeNotes();
        } else
          await save('admin_customer_notes', {
            ...(note ? { id: note.id } : {}),
            customer_id: id,
            note: v.note,
            updated_at: new Date().toISOString(),
          });
        await loadExtras();
        render();
      },
    );
  }
  render();
  refreshProgress(document.querySelector('#admin-app'), bookings);
}
