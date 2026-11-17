import * as liveServices from '../services/supabase.js';
let { db, rows, result, save, remove, upload, imageUrl } = liveServices;
import { currentAccess, can, layout } from './context.js';
import {
  area,
  btn,
  card,
  empty,
  esc,
  field,
  icon,
  indiaToday,
  link,
  message,
  modal,
  money,
  pill,
  select,
  enhance,
} from './ui.js';
import { mountVenueMap } from './venue-map.js';
import { hourLabel } from '../lib/booking.js';
import { exportPage } from './exports.js';
import { uploadOfficialMedia, galleryPlacements } from '../services/gallery.js';
function act(name, fn) {
  document
    .querySelector(`[data-action="${name}"]`)
    ?.addEventListener('click', () => Promise.resolve(fn()).catch((e) => message(e.message, true)));
}
function fields(obj, names) {
  return names
    .map(([label, key, type = 'text']) => field(label, key, obj[key] ?? '', type))
    .join('');
}
function reload() {
  location.reload();
}
async function venue() {
  const [v] = await rows('venues'),
    hours = await rows('venue_hours'),
    gallery = await rows('venue_gallery', (q) => q.order('position'));
  const images = await Promise.all(gallery.map((g) => imageUrl('venue-gallery', g.storage_path)));
  layout(
    'Venue Details',
    'View and manage your venue information.',
    card(
      '',
      `<img class="a-photo" src="${images[gallery.findIndex(g=>g.media_type!=='video')] || '/assets/images/admin-venue.jpg'}"><div class="a-section-title"><div><h2>${esc(v.name)}</h2><small>${esc(v.address)}</small></div>${btn('✎ Edit', 'edit-venue', 'soft')}</div><div class="a-grid"><div class="a-venue-contact"><span class="a-icon">${icon('phone')}</span><div><span>Phone</span>${esc(v.phone || 'Not supplied')}</div></div><div class="a-venue-contact"><span class="a-icon">${icon('mail')}</span><div><span>Email</span>${esc(v.email || 'Not supplied')}</div></div></div><div class="a-venue-address"><span class="a-icon">${icon('map-pin')}</span><div>Address<p class="muted">${esc(v.address)}</p></div></div>`,
    ) +
      card(
        'Operating Hours',
        `<div class="a-hours">${[1, 2, 3, 4, 5, 6, 0]
          .map((d) => {
            const h = hours.find((h) => h.day_of_week === d);
            return `<div><b>${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d]}</b><span>${h.enabled ? hourLabel(Number(h.open_time.slice(0, 2)) + Number(h.open_time.slice(3, 5)) / 60) + '<br>–<br>' + hourLabel(Number(h.close_time.slice(0, 2)) + Number(h.close_time.slice(3, 5)) / 60) : 'Closed'}</span></div>`;
          })
          .join('')}</div>`,
        btn('✎ Edit', 'hours', 'soft'),
      ) +
      card(
        'Turf Features',
        `<div class="a-grid three">${v.features.map((f, i) => `<span class="a-feature">${icon(['lightbulb', 'car', 'droplet', 'shirt', 'users', 'circle-dot'][i % 6])}${esc(f)}</span>`).join('') || empty('Add your venue facilities.')}</div>`,
        btn('✎ Edit', 'features', 'soft'),
      ) +
      card(
        'Location',
        `<div class="a-map"><div id="venue-map" aria-label="Venue location map"></div><a class="a-btn soft" href="${esc(v.maps_url)}" target="_blank" rel="noopener">Open in Maps ↗</a></div>`,
      ) +
      card(
        'Gallery',
        `<p><a href="/admin/gallery">Review customer uploads →</a></p><div class="a-gallery">${gallery.map((g, i) => `<div>${g.media_type==='video'?`<video src="${esc(images[i])}" controls preload="metadata" aria-label="${esc(g.alt_text||'Venue video')}"></video>`:`<img src="${esc(images[i])}" alt="${esc(g.alt_text||'Venue photograph')}">`}<p>${esc(g.caption||'Venue media')} · ${g.is_published===false?'Draft':'Published'}${g.placements?.length?' · '+g.placements.map(p=>esc(galleryPlacements[p]||p)).join(', '):''}</p><button class="a-btn" data-edit-photo="${g.id}">Edit details</button><button class="a-btn" data-delete-photo="${g.id}">Delete</button></div>`).join('') || empty('No venue media uploaded.')}</div><input id="venue-upload" type="file" accept="image/jpeg,image/png,image/webp,video/mp4" hidden>`,
        btn(icon('settings') + 'Manage', 'manage-gallery', 'soft') +
          btn('＋ Add Media', 'upload', 'primary'),
      ),
    'more',
  );
  document.querySelector('.a-gallery').closest('.a-card').id = 'gallery';
  if (location.hash === '#gallery') document.querySelector('#gallery').scrollIntoView();
  mountVenueMap(v);
  act('manage-gallery', () => document.querySelector('.a-gallery').classList.toggle('managing'));
  act('edit-venue', () =>
    modal(
      'Venue information',
      fields(v, [
        ['Name', 'name'],
        ['Phone', 'phone', 'tel'],
        ['Email', 'email', 'email'],
        ['Address', 'address'],
        ['Latitude', 'latitude', 'number'],
        ['Longitude', 'longitude', 'number'],
        ['Google Maps URL', 'maps_url', 'url'],
      ]),
      async (data) => {
        await save('venues', {
          ...v,
          ...data,
          latitude: Number(data.latitude),
          longitude: Number(data.longitude),
        });
        reload();
      },
    ),
  );
  act('hours', () => (location.href = '/admin/pricing'+(currentAccess.preview?'?preview=1':'')));
  act('features', () =>
    modal(
      'Turf features',
      area('One feature per line', 'features', v.features.join('\n')),
      async (d) => {
        await save('venues', {
          ...v,
          features: d.features
            .split('\n')
            .map((x) => x.trim())
            .filter(Boolean),
        });
        reload();
      },
    ),
  );
  act('upload', () => document.querySelector('#venue-upload').click());
  document.querySelector('#venue-upload').onchange = async (e) => {
    try {
      await uploadOfficialMedia({file:e.target.files[0],venueId:v.id,position:gallery.length});
      reload();
    } catch (e) {
      message(e.message, true);
    }
  };
  document.querySelectorAll('[data-edit-photo]').forEach(button=>button.onclick=()=>{
    const g=gallery.find(photo=>photo.id===button.dataset.editPhoto);
    modal('Venue media',field('Caption','caption',g.caption||'','text','maxlength="200"')+field('Image description','alt_text',g.alt_text||'Venue media','text','required maxlength="200"')+field('Tags (comma separated)','tags',(g.tags||[]).join(', '))+field('Display position','position',g.position,'number','required min="0" max="1000"')+`<label><input type="checkbox" name="published" ${g.is_published!==false?'checked':''}> Publish in customer gallery</label>${Object.entries(galleryPlacements).map(([key,label])=>`<label><input type="checkbox" name="placement_${key}" ${g.placements?.includes(key)?'checked':''}> ${label}</label>`).join('')}<p>Hero placement is available only for published media. Unpublishing clears all hero placements.</p>`,async values=>{
      const published=!!values.published;
      await save('venue_gallery',{...g,caption:values.caption.trim(),alt_text:values.alt_text.trim(),tags:values.tags.split(',').map(t=>t.trim()).filter(Boolean),position:Number(values.position),is_published:published,placements:published?Object.keys(galleryPlacements).filter(key=>values['placement_'+key]):[]});reload();
    });
  });
  document.querySelectorAll('[data-delete-photo]').forEach(
    (b) =>
      (b.onclick = () =>
        modal('Delete venue photo?', '<p>This removes the selected photo.</p>', async () => {
          const g = gallery.find((g) => g.id === b.dataset.deletePhoto);
          await result(db.storage.from('venue-gallery').remove([g.storage_path]));
          await remove('venue_gallery', g.id);
          reload();
        })),
  );
}
async function pricing() {
  const [s] = await rows('venue_booking_settings'),
    rules = await rows('pricing_rules', (q) => q.order('start_time')),
    hours = await rows('venue_hours');
  layout(
    'Pricing & Slots',
    'Manage rates, slot duration and availability.',
    `<form id="pricing-form">${card('Pricing Overview', '<p class="muted">Set base hourly rates for different time periods.</p><div class="a-grid three">' + rules.map((r, i) => `<div class="a-card a-rate"><span class="a-icon">${icon(['sun', 'sunset', 'moon'][i % 3])}</span><div><b>${esc(r.name)}</b><small class="a-rate-time">${r.start_time.slice(0, 5)} – ${r.end_time.slice(0, 5)}</small>${field('₹ per hour', 'rate_' + r.id, r.price_per_hour, 'number', 'min="1" required')}<small>per hour</small></div></div>`).join('') + '</div>')}${card('Slot Duration', '<div class="a-duration-options">' + [30, 60, 90, 120].map((n) => '<label><input type="radio" name="slot_duration_minutes" value="' + n + '" ' + (s.slot_duration_minutes === n ? 'checked' : '') + '><span>' + n + ' min</span></label>').join('') + '</div>')}${card('Weekend Surcharge', `<label><input type="checkbox" name="weekend_enabled" ${s.weekend_enabled ? 'checked' : ''}> Add extra charge for weekends (Sat & Sun)</label>${field('Extra amount per hour', 'weekend_surcharge', s.weekend_surcharge, 'number', 'min="0"')}`)}${card('Peak Hours Pricing', `<label><input type="checkbox" name="peak_enabled" ${s.peak_enabled ? 'checked' : ''}> Set custom pricing for peak hours.</label><div class="a-grid three">${field('Start', 'peak_start', s.peak_start, 'time')}${field('End', 'peak_end', s.peak_end, 'time')}${field('₹ per hour', 'peak_price', s.peak_price, 'number', 'min="1"')}</div>`)}${card('Advance Booking Limit', field('Days', 'advance_booking_days', s.advance_booking_days, 'number', 'min="1" max="365" required'))}${card(
      'Weekly Slot Timings',
      hours
        .sort((a, b) => ((a.day_of_week + 6) % 7) - ((b.day_of_week + 6) % 7))
        .map(
          (h) =>
            `<div class="a-week-row"><b>${['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][h.day_of_week]}</b><input aria-label="${h.day_of_week} enabled" name="day_${h.day_of_week}" type="checkbox" ${h.enabled ? 'checked' : ''}>${field('Opening', 'open_' + h.day_of_week, h.open_time, 'time', 'required')}${field('Closing', 'close_' + h.day_of_week, h.close_time, 'time', 'required')}</div>`,
        )
        .join(''),
      btn('Apply to All', 'all', 'soft'),
    )}<button class="a-btn primary" type="submit" style="width:100%">Save Changes</button></form>`,
    'more',
  );
  const sections = document.querySelectorAll('#pricing-form > .a-card');
  sections[0].classList.add('a-pricing-overview');
  sections[1].classList.add('a-duration-card');
  sections[1]
    .querySelector('.a-section-title')
    .insertAdjacentHTML(
      'afterend',
      '<p class="muted">Set the available booking slot durations.</p>',
    );
  sections[2].classList.add('a-price-option');
  sections[3].classList.add('a-price-option');
  sections[4].classList.add('a-advance');
  document.querySelectorAll('.a-rate label').forEach((l) => {
    l.querySelector('input').setAttribute(
      'aria-label',
      l.closest('.a-rate').querySelector('b').textContent + ' hourly price',
    );
    l.childNodes[0].textContent = '';
  });
  act('all', () => {
    const f = document.querySelector('#pricing-form');
    for (let d = 0; d < 7; d++) {
      f.elements['open_' + d].value = f.elements.open_1.value;
      f.elements['close_' + d].value = f.elements.close_1.value;
      f.elements['day_' + d].checked = f.elements.day_1.checked;
    }
  });
  document.querySelector('#pricing-form').onsubmit = async (e) => {
    e.preventDefault();
    try {
      const v = Object.fromEntries(new FormData(e.target));
      const settings = {
        ...s,
        slot_duration_minutes: Number(v.slot_duration_minutes),
        advance_booking_days: Number(v.advance_booking_days),
        weekend_enabled: !!v.weekend_enabled,
        weekend_surcharge: Number(v.weekend_surcharge),
        peak_enabled: !!v.peak_enabled,
        peak_start: v.peak_start,
        peak_end: v.peak_end,
        peak_price: Number(v.peak_price),
      };
      await result(
        db.rpc('save_pricing', {
          p_settings: settings,
          p_rules: rules.map((r) => ({ ...r, price_per_hour: Number(v['rate_' + r.id]) })),
          p_hours: hours.map((h) => ({
            ...h,
            enabled: !!v['day_' + h.day_of_week],
            open_time: v['open_' + h.day_of_week],
            close_time: v['close_' + h.day_of_week],
          })),
        }),
      );
      message('Pricing and availability saved.');
    } catch (err) {
      message(err.message, true);
    }
  };
}
async function maintenance() {
  const blocks = await rows('maintenance_blocks', (q) => q.order('start_at'));
  layout(
    'Blocked Times',
    'Manage unavailable slots and maintenance periods.',
    btn('＋ Create block', 'add', 'primary') +
      card(
        'Upcoming Blocks',
        blocks
          .filter((b) => b.is_recurring || new Date(b.end_at) > new Date())
          .map(
            (b) =>
              `<div class="a-row"><div><b>${esc(b.reason)}</b><p>${new Date(b.start_at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} – ${new Date(b.end_at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}</p><p>${esc(b.notes || '')}</p>${pill(b.is_recurring ? 'Weekly' : new Date(b.end_at) > new Date() ? 'Upcoming' : 'Completed')}</div>${btn('Edit', 'edit:' + b.id)}${btn('Delete', 'delete:' + b.id, 'danger')}</div>`,
          )
          .join('') || empty(),
      ),
    'more',
  );
  const edit = (b = {}) =>
    modal(
      'Maintenance block',
      field(
        'Date',
        'date',
        b.start_at
          ? new Date(b.start_at).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
          : indiaToday(),
        'date',
        'required',
      ) +
        field(
          'Start',
          'start',
          b.start_at
            ? new Date(b.start_at).toLocaleTimeString('en-GB', {
                timeZone: 'Asia/Kolkata',
                hour: '2-digit',
                minute: '2-digit',
              })
            : '06:00',
          'time',
          'required',
        ) +
        field(
          'End',
          'end',
          b.end_at
            ? new Date(b.end_at).toLocaleTimeString('en-GB', {
                timeZone: 'Asia/Kolkata',
                hour: '2-digit',
                minute: '2-digit',
              })
            : '07:00',
          'time',
          'required',
        ) +
        select('Reason', 'reason', b.reason || 'Turf Maintenance', [
          'Turf Maintenance',
          'Deep Cleaning',
          'Net Replacement',
          'Lighting Maintenance',
          'Private Event',
          'Other',
        ]) +
        area('Notes', 'notes', b.notes) +
        `<label><input name="recurring" type="checkbox" ${b.is_recurring ? 'checked' : ''}> Recurring weekly</label>`,
      async (d) => {
        await save('maintenance_blocks', {
          ...(b.id ? { id: b.id } : {}),
          venue_id: 'the-turf',
          start_at: d.date + 'T' + d.start + ':00+05:30',
          end_at: d.date + 'T' + d.end + ':00+05:30',
          reason: d.reason,
          notes: d.notes,
          is_recurring: !!d.recurring,
        });
        reload();
      },
    );
  act('add', () => edit());
  const selectedBlock=blocks.find(b=>b.id===new URLSearchParams(location.search).get('record'));if(selectedBlock)edit(selectedBlock);
  blocks.forEach((b) => {
    act('edit:' + b.id, () => edit(b));
    act('delete:' + b.id, () =>
      modal('Delete block?', '<p>The slots will become bookable again.</p>', async () => {
        await remove('maintenance_blocks', b.id);
        reload();
      }),
    );
  });
}
async function customers() {
  const customers = await rows('profiles', (q) => q.eq('role', 'customer')),
    bookings = await rows('bookings');
  layout(
    'Customers',
    'View and manage your customers.',
    '<input class="a-search" placeholder="Search name or phone" aria-label="Search customers"><div class="a-tabs">' +
      ['all', 'recent', 'frequent', 'unpaid'].map((f) => btn(f, 'filter:' + f)).join('') +
      '</div><div id="customers-list"></div>',
    'more',
  );
  let filter = 'all';
  function render(q = '') {
    document.querySelector('#customers-list').innerHTML =
      customers
        .filter((c) => (c.full_name + c.phone).toLowerCase().includes(q.toLowerCase()))
        .filter((c) => {
          const b = bookings.filter((b) => b.user_id === c.id);
          return (
            filter === 'all' ||
            (filter === 'recent' &&
              new Date(c.created_at) > new Date(Date.now() - 30 * 86400000)) ||
            (filter === 'frequent' && b.length >= 3) ||
            (filter === 'unpaid' &&
              b.some((b) => b.payment_status === 'not_paid' && b.status !== 'cancelled'))
          );
        })
        .map((c) => {
          const b = bookings.filter((b) => b.user_id === c.id);
          return `<a class="a-row a-card" href="/admin/customers/${c.id}"><span class="a-avatar">${esc((c.full_name || '?')[0])}</span><div><b>${esc(c.full_name || c.email || 'Customer')}</b><p>${esc(c.phone)} · ${b.length} bookings</p><p>Last: ${
            b
              .map((b) => b.booking_date)
              .sort()
              .at(-1) || 'No bookings'
          }</p></div><span class="error">${money(b.filter((b) => b.payment_status === 'not_paid' && b.status !== 'cancelled').reduce((s, b) => s + b.total_amount, 0))}</span>›</a>`;
        })
        .join('') || empty();
  }
  render();
  document.querySelector('input').oninput = (e) => render(e.target.value);
  document.querySelectorAll('[data-action^="filter:"]').forEach(
    (b) =>
      (b.onclick = () => {
        filter = b.dataset.action.split(':')[1];
        render(document.querySelector('input').value);
      }),
  );
}
async function staff() {
  const profiles = await rows('profiles', (q) => q.neq('role', 'customer')),
    invites = await rows('staff_invites'),
    permissions = await rows('staff_permissions');
  layout(
    'Staff & Access',
    'Manage your team and permissions.',
    `<div class="a-grid">${card('Total Staff', String(profiles.length))}${card('Pending Invites', String(invites.filter((i) => i.status === 'pending').length))}</div>${btn('Invite Staff', 'invite', 'primary')}${card(
      'Team Members',
      profiles
        .map(
          (p) =>
            `<div class="a-row"><span class="a-avatar">${esc((p.full_name || p.email)[0])}</span><div><b>${esc(p.full_name || p.email)}</b><p>${esc(p.email || p.phone || '')}</p><p>${esc(p.role)} · ${p.is_blocked ? 'Blocked' : 'Active'}</p><small>${permissions
              .filter((x) => x.user_id === p.id)
              .map((x) => x.permission)
              .join(', ')}</small></div>${btn('Edit', 'edit:' + p.id)}</div>`,
        )
        .join(''),
    )}${card(
      'Pending Invitations',
      invites
        .filter((i) => i.status === 'pending')
        .map(
          (i) =>
            `<div class="a-row"><div>${esc(i.email)}<p>${i.role}</p></div>${btn('Revoke', 'revoke:' + i.id)}</div>`,
        )
        .join('') || empty(),
    )}`,
    'more',
  );
  const names = [
    'bookings',
    'scanner',
    'reports',
    'pricing',
    'customers',
    'maintenance',
    'venue',
    'staff_management',
  ];
  const checks = (selected) =>
    '<div class="a-checks">' +
    names
      .map(
        (n) =>
          `<label><input type="checkbox" name="${n}" ${selected.includes(n) ? 'checked' : ''}> ${n.replace('_', ' ')}</label>`,
      )
      .join('') +
    '</div>';
  act('invite', () =>
    modal(
      'Invite staff',
      field('Email', 'email', '', 'email', 'required') +
        select('Role', 'role', 'staff', ['staff', 'manager', 'scanner_operator']) +
        checks([]),
      async (d) => {
        await result(
          db.functions.invoke('invite-staff', {
            body: {
              email: d.email,
              role: d.role,
              permissions: names.filter((n) => d[n]),
              redirectTo: location.origin + '/admin/login?reset=1',
            },
          }),
        );
        message('Invitation sent');
      },
    ),
  );
  profiles.forEach((p) =>
    act('edit:' + p.id, () =>
      modal(
        'Staff access',
        select('Role', 'role', p.role, [
          'customer',
          'staff',
          'manager',
          'admin',
          'scanner_operator',
        ]) + checks(permissions.filter((x) => x.user_id === p.id).map((x) => x.permission)),
        async (d) => {
          await result(db.rpc('configure_staff_access', { p_id: p.id, p_role: d.role, p_permissions: names.filter(n=>d[n]) }));
          reload();
        },
      ),
    ),
  );
  invites.forEach((i) =>
    act('revoke:' + i.id, () => result(db.rpc('revoke_staff_invite', { p_id: i.id })).then(reload)),
  );
}
async function reviews() {
  const data = await rows('reviews', (q) => q.order('created_at', { ascending: false }));
  const customers = await rows('profiles', (q) => q.eq('role', 'customer'));
  layout(
    'Feedback & Reviews',
    'See what your players say.',
    card(
      'Rating overview',
      `<strong>${data.length ? (data.reduce((s, r) => s + r.rating, 0) / data.length).toFixed(1) : '—'} / 5</strong><p class="muted">${data.length} reviews</p>`,
    ) +
      select('Rating', 'rating', 'All', ['All', 5, 4, 3, 2, 1]) +
      '<div id="reviews"></div>',
    'more',
  );
  const render = (rating) => {
    document.querySelector('#reviews').innerHTML =
      data
        .filter((r) => rating === 'All' || r.rating === Number(rating))
        .map((r) =>
          card(
            esc(customers.find((c) => c.id === r.customer_id)?.full_name || 'Customer') +
              ' · ' +
              '★'.repeat(r.rating),
            `<p>${esc(r.review_text)}</p><small>${new Date(r.created_at).toLocaleDateString()} · ${r.booking_id}</small><p>${esc(r.admin_reply || '')}</p>`,
            btn('Reply', 'reply:' + r.id),
          ),
        )
        .join('') || empty();
    data.forEach((r) =>
      act('reply:' + r.id, () =>
        modal('Reply to review', area('Reply', 'reply', r.admin_reply), async (d) => {
          await result(db.from('reviews').update({ admin_reply: d.reply }).eq('id', r.id));
          reload();
        }),
      ),
    );
  };
  render('All');
  document.querySelector('select').onchange = (e) => render(e.target.value);
}
async function announcements() {
  const data = await rows('announcements', (q) => q.order('created_at', { ascending: false })),
    customers = await rows('profiles', (q) => q.eq('role', 'customer'));
  layout(
    'Announcements',
    'Send updates to your players.',
    btn('Create announcement', 'add', 'primary') +
      data
        .map((a) =>
          card(
            esc(a.title),
            `<p>${esc(a.message)}</p><small>${esc(a.audience_type.replaceAll('_', ' '))} · ${a.published_at ? 'Published ' + new Date(a.published_at).toLocaleString() : 'Draft'} · Created ${new Date(a.created_at).toLocaleDateString()}</small>`,
            btn('Edit', 'edit:' + a.id) + btn('Delete', 'delete:' + a.id, 'danger'),
          ),
        )
        .join(''),
    'more',
  );
  data.forEach((a) => {
    act('edit:' + a.id, () =>
      modal(
        'Edit announcement',
        field('Title', 'title', a.title, 'text', 'required') +
          area('Message', 'message', a.message),
        async (d) => {
          if (!d.message.trim()) throw new Error('Enter a message.');
          await result(
            db.from('announcements').update({ title: d.title, message: d.message }).eq('id', a.id),
          );
          reload();
        },
      ),
    );
    act('delete:' + a.id, () =>
      modal(
        'Delete announcement?',
        '<p>This removes the announcement. Previously delivered notifications remain in customer history.</p>',
        async () => {
          await remove('announcements', a.id);
          reload();
        },
      ),
    );
  });
  act('add', () =>
    modal(
      'Publish announcement',
      field('Title', 'title', '', 'text', 'required') +
        area('Message', 'message') +
        select('Audience', 'audience', 'all_customers', [
          'all_customers',
          'upcoming_customers',
          'selected_customers',
        ]) +
        '<div class="a-checks">' +
        customers
          .map(
            (c) =>
              `<label><input type="checkbox" name="customer_${c.id}"> ${esc(c.full_name || c.email)}</label>`,
          )
          .join('') +
        '</div>',
      async (d) => {
        if (!d.message.trim()) throw new Error('Enter an announcement message.');
        if (d.audience === 'selected_customers' && !customers.some((c) => d['customer_' + c.id]))
          throw new Error('Select at least one customer.');
        const [a] = await save('announcements', {
          title: d.title,
          message: d.message,
          audience_type: d.audience,
        });
        await result(
          db.rpc('publish_announcement', {
            p_id: a.id,
            p_recipients: customers.filter((c) => d['customer_' + c.id]).map((c) => c.id),
          }),
        );
        reload();
      },
    ),
  );
}
async function notifications() {
  if(can('bookings'))await result(db.rpc('refresh_operational_notifications')).catch(()=>{});
  const data = await rows('notifications', (q) => q.order('created_at', { ascending: false }));
  layout(
    'Notifications',
    'Bookings, payments and venue updates.',
    btn('Mark all read', 'read-all', 'soft') +
      select('Category', 'category', 'all', [
        'all',
        'booking',
        'cancellation',
        'payment',
        'maintenance',
        'system',
        'announcement',
      ]) +
      '<div id="notification-list">' +
      (data
        .map((n) =>
          card(
            esc(n.title),
            `<p data-notification-type="${esc(n.type)}">${esc(n.message)}</p>${n.data?.payment_id?`<a class="a-btn" href="/admin/payments/${esc(n.data.payment_id)}">View Payment →</a>`:n.data?.booking_id?`<a class="a-btn" href="/admin/bookings/${esc(n.data.booking_id)}">View Booking →</a>`:n.data?.maintenance_id?`<a class="a-btn" href="/admin/maintenance?record=${esc(n.data.maintenance_id)}">View Block →</a>`:''}<small>${esc(n.type)} · ${new Date(n.created_at).toLocaleString()}</small>`,
            n.read_at ? pill('Read') : btn('Mark read', 'read:' + n.id),
          ),
        )
        .join('') || empty()) +
      '</div>',
    'more',
  );
  act('read-all', () =>
    result(
      db
        .from('notifications')
        .update({ read_at: new Date().toISOString() })
        .eq('user_id', currentAccess.profile.id)
        .is('read_at', null),
    ).then(reload),
  );
  document.querySelector('[name="category"]').onchange = (e) =>
    document
      .querySelectorAll('[data-notification-type]')
      .forEach(
        (p) =>
          (p.closest('.a-card').hidden =
            e.target.value !== 'all' && p.dataset.notificationType !== e.target.value),
      );
  data.forEach((n) =>
    act('read:' + n.id, () =>
      result(
        db.from('notifications').update({ read_at: new Date().toISOString() }).eq('id', n.id),
      ).then(reload),
    ),
  );
}
async function support() {
  const [s] = await rows('support_settings');
  layout(
    'Help & Support',
    'Current support details for your customers.',
    card(
      'Contact details',
      `<p>Phone: ${esc(s.support_phone || 'Not supplied')}</p><p>Email: ${esc(s.support_email || 'Not supplied')}</p><p>WhatsApp: ${esc(s.whatsapp_number || 'Not supplied')}</p><p>${esc(s.help_message)}</p>`,
      btn('Edit', 'edit', 'soft'),
    ) +
      card(
        'Frequently asked questions',
        '<details><summary>How are bookings confirmed?</summary><p>Slots are reserved only when availability checks and database creation succeed.</p></details><details><summary>How do payments work?</summary><p>Customers pay at the venue. Staff record payment against the booking.</p></details>',
      ) +
      (s.support_email
        ? `<a class="a-btn" href="mailto:${esc(s.support_email)}?subject=Turf%20support">Report a problem</a>`
        : ''),
    'more',
  );
  act('edit', () =>
    modal(
      'Support settings',
      fields(s, [
        ['Support phone', 'support_phone', 'tel'],
        ['Support email', 'support_email', 'email'],
        ['WhatsApp', 'whatsapp_number', 'tel'],
      ]) + area('Help message', 'help_message', s.help_message),
      async (d) => {
        await save('support_settings', {
          ...s,
          ...d,
          updated_by: currentAccess.profile.id,
          updated_at: new Date().toISOString(),
        });
        reload();
      },
    ),
  );
}
async function policies() {
  const documents = await rows('policy_documents');
  const selected = new URLSearchParams(location.search).get('slug')?.split(',');
  const data = selected ? documents.filter((p) => selected.includes(p.slug)) : documents;
  layout(
    'Terms & Policies',
    'Manage the documents customers can read.',
    data
      .map((p) =>
        card(
          esc(p.title),
          `<p>${p.is_published ? 'Published' : 'Draft'} · Version ${p.version}</p><a href="/policies/?slug=${p.slug}" target="_blank">Customer view ↗</a>`,
          btn('Edit', 'edit:' + p.slug),
        ),
      )
      .join(''),
    'more',
  );
  data.forEach((p) =>
    act('edit:' + p.slug, () =>
      modal(
        p.title,
        field('Title', 'title', p.title) +
          area('Content', 'content', p.content) +
          `<label><input name="published" type="checkbox" ${p.is_published ? 'checked' : ''}> Publish for customers</label>`,
        async (d) => {
          await save('policy_documents', {
            ...p,
            title: d.title,
            content: d.content,
            is_published: !!d.published,
            version: p.version + 1,
            updated_by: currentAccess.profile.id,
            updated_at: new Date().toISOString(),
            published_at: d.published ? new Date().toISOString() : null,
          });
          reload();
        },
      ),
    ),
  );
}
async function account() {
  const p = currentAccess.profile;
  const avatar = await imageUrl('avatars', p.avatar_url);
  layout(
    'My Profile',
    'Your account details.',
    card(
      esc(p.full_name),
      `${avatar ? `<img class="a-avatar" src="${avatar}" alt="Your avatar">` : ''}<p>${esc(p.email)}</p><p>${esc(p.phone)}</p>${pill(p.role)}`,
      btn('Edit', 'edit'),
    ) + '<input id="avatar" type="file" accept="image/jpeg,image/png,image/webp">',
    'more',
  );
  act('edit', () =>
    modal(
      'Edit profile',
      fields(p, [
        ['Name', 'full_name'],
        ['Phone', 'phone', 'tel'],
      ]),
      async (d) => {
        await result(db.from('profiles').update(d).eq('id', p.id));
        reload();
      },
    ),
  );
  document.querySelector('#avatar').onchange = async (e) => {
    try {
      const path = await upload('avatars', e.target.files[0], p.id);
      await result(db.from('profiles').update({ avatar_url: path }).eq('id', p.id));
      reload();
    } catch (e) {
      message(e.message, true);
    }
  };
}
async function security() {
  const factors = await result(db.auth.mfa.listFactors());
  layout(
    'Security',
    'Manage your Supabase account security.',
    card('Account identity', '<p>Changes require verification through your configured authentication provider.</p>'+btn('Change email','email')+btn('Change phone','phone'))+
    card('Password', btn('Change password', 'password')) +
      card(
        'Two-factor authentication',
        factors.totp
          ?.filter((f) => f.status === 'verified')
          .map((f) => `<p>Authenticator active ${btn('Remove', 'remove:' + f.id)}</p>`)
          .join('') || btn('Set up authenticator', 'mfa'),
      ) +
      card(
        'Sessions',
        '<p>Sign out other devices using Supabase session revocation.</p>' +
          btn('Sign out other devices', 'others') +
          btn('Sign out all devices', 'all'),
      ),
    'more',
  );
  act('password', () =>
    modal(
      'Change password',
      field('New password', 'password', '', 'password', 'required minlength="8"'),
      async (d) => {
        await result(db.auth.updateUser({ password: d.password }));
        message('Password changed');
      },
    ),
  );
  act('email',()=>modal('Change registered email',field('New email','email','','email','required')+'<p>Follow the confirmation links sent by Supabase. Your registered email changes only after verification.</p>',async d=>{await result(db.auth.updateUser({email:d.email},{emailRedirectTo:location.origin+'/admin/account'}));message('Check your email for the required confirmation links.');}));
  act('phone',()=>modal('Change registered phone',field('New phone (international format)','phone','','tel','required pattern="[+][1-9][0-9]{7,14}"')+'<p>SMS delivery requires a configured SMS provider.</p>',async d=>{await result(db.auth.updateUser({phone:d.phone}));setTimeout(()=>modal('Verify new phone',field('Verification code','code','','text','required pattern="[0-9]{6,8}"'),async v=>{await result(db.auth.verifyOtp({phone:d.phone,token:v.code,type:'phone_change'}));message('Phone verified.');}),0);}));
  act('others', () =>
    result(db.auth.signOut({ scope: 'others' })).then(() => message('Other sessions signed out')),
  );
  act('all', () =>
    modal('Sign out all devices?', '<p>You will need to sign in again.</p>', async () => {
      await result(db.auth.signOut({ scope: 'global' }));
      location.href = '/admin/login';
    }),
  );
  act('mfa', async () => {
    const d = await result(db.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'The Turf' }));
    modal(
      'Authenticator setup',
      `<img src="${d.totp.qr_code}" alt="Authenticator QR">` +
        field('6-digit code', 'code', '', 'text', 'required pattern="[0-9]{6}"'),
      async (v) => {
        await result(db.auth.mfa.challengeAndVerify({ factorId: d.id, code: v.code }));
        reload();
      },
    );
  });
  factors.totp?.forEach((f) =>
    act('remove:' + f.id, () =>
      db.auth.mfa.unenroll({ factorId: f.id }).then(({ error }) => {
        if (error) throw error;
        reload();
      }),
    ),
  );
}
async function scanner() {
  let cameraTimer=null;
  layout(
    'Scan booking',
    'Verify a booking QR or reference.',
    card(
      'Booking scanner',
      '<video id="scanner-video" playsinline muted hidden></video>' +
        btn('Start camera', 'camera') +
        field('Booking reference or QR text', 'reference') +
        btn('Verify booking', 'verify', 'primary'),
    ),
    'scanner',
  );
  const verify = async (text) => {
    try {
      let reference=text.trim();
      try{const payload=JSON.parse(reference);if(payload.demo)throw Error('Sample QR codes cannot check in live bookings');reference=payload.bookingId||reference;}catch(error){if(error.message.includes('Sample QR'))throw error;}
      const d=await result(db.rpc('lookup_booking_reference',{p_reference:reference}));
      const dialog=modal(d.status==='cancelled'?'Cancelled booking':'Booking found',`<h3>${esc(d.customer_name)}</h3><p>${d.booking_date} · ${esc(d.status)}</p><p>${d.hours.map(hourLabel).join(', ')} · ${d.players} players</p><p>${money(d.total_amount)} · ${esc(d.payment_status)}</p>${d.checked_in_at?'<p>Already checked in.</p>':d.status==='confirmed'?'<button type="button" data-check-in class="a-btn primary">Check In</button>':''}${can('bookings')?'<a class="a-btn" href="/admin/bookings/'+d.id+'">Booking Details</a>':''}`);
      dialog.querySelector('[data-check-in]')?.addEventListener('click',()=>modal('Confirm arrival?',`<p>Check in ${esc(d.customer_name)}?</p>`,async()=>{await result(db.rpc('check_in_reservation',{p_id:d.id}));message('Check-in confirmed');}));
    } catch (e) {
      message(e.message, true);
    }
  };
  act('verify', () => verify(document.querySelector('[name="reference"]').value));
  act('camera', async () => {
    if (!('BarcodeDetector' in window))
      throw new Error(
        'Camera QR scanning is unavailable in this browser. Enter the booking UUID instead.',
      );
    const video = document.querySelector('video');
    clearInterval(cameraTimer);
    video.srcObject?.getTracks().forEach(t=>t.stop());
    video.srcObject = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'environment' },
    });
    video.hidden = false;
    await video.play();
    const detector = new BarcodeDetector({ formats: ['qr_code'] });
    cameraTimer = setInterval(async () => {
      try {
      const codes = await detector.detect(video);
      if (codes[0]) {
        clearInterval(cameraTimer);
        video.srcObject.getTracks().forEach((t) => t.stop());
        verify(codes[0].rawValue);
      }
      } catch(error) {clearInterval(cameraTimer);video.srcObject?.getTracks().forEach(t=>t.stop());message('Camera could not read the code. Enter the booking reference instead.',true);}
    }, 600);
    window.addEventListener(
      'pagehide',
      () => {
        clearInterval(cameraTimer);
        video.srcObject?.getTracks().forEach((t) => t.stop());
      },
      { once: true },
    );
  });
}
export async function management(page, {source=liveServices}={}) {
  ({db,rows,result,save,remove,upload,imageUrl}=source);
  const screens = {
    venue,
    pricing,
    maintenance,
    staff,
    customers,
    reviews,
    announcements,
    notifications,
    support,
    policies,
    account,
    security,
    scanner,
    exports: exportPage,
  };
  if (screens[page]) await screens[page]();
  else layout('Page not found', 'Choose a page from More.', link('Back to More', 'more'), 'more');
  const headings = {
    'Operating Hours': ['clock', 'Set your venue’s working hours.'],
    'Turf Features': ['star', 'Facilities and amenities available at your venue.'],
    Location: ['map-pin', 'View venue location on map.'],
    Gallery: ['images', 'Manage venue photos.'],
    'Weekend Surcharge': ['calendar-days', 'Add extra charge per hour for weekends (Sat & Sun).'],
    'Peak Hours Pricing': ['chart-no-axes-column', 'Set custom pricing for peak hours.'],
    'Advance Booking Limit': ['calendar-days', 'Set how many days in advance customers can book.'],
    'Weekly Slot Timings': ['clock', 'Set opening and closing times for each day.'],
    'Upcoming Blocks': ['wrench', 'Scheduled maintenance and reserved time.'],
    'Team Members': ['users', 'Manage roles and permitted modules.'],
    'Contact details': ['headphones', 'Help for your customers and team.'],
    'Generate export': ['download', 'Choose records and a download format.'],
  };
  document.querySelectorAll('.a-section-title h2').forEach((h) => {
    const config = headings[h.textContent];
    if (!config) return;
    h.innerHTML = `<span class="a-section-heading"><span class="a-icon">${icon(config[0])}</span><span>${esc(h.textContent)}<p>${esc(config[1])}</p></span></span>`;
  });
  enhance();
}
