import { icon, esc, modal } from './ui.js';
import { pageShell, adminLink, bindAdminLinks } from './admin-shell.js';

const groups = [
  [
    'Venue & Booking Setup',
    'Manage your venue details, pricing and booking rules',
    [
      ['Venue Details', 'Address, map, images, contact info', 'venue', 'store', 'green'],
      ['Pricing & Slots', 'Set prices, time slots and advance days', 'pricing', 'tags', 'purple'],
      [
        'Blocked Times',
        'Manage unavailable slots and special blocks',
        'maintenance',
        'calendar-days',
        'blue',
      ],
    ],
  ],
  [
    'People & Access',
    'Manage your team and customers',
    [
      ['Staff & Access', 'Manage staff, roles and permissions', 'staff', 'users-round', 'pink'],
      ['Customer Profiles', 'View and manage all customers', 'customers', 'users-round', 'green'],
    ],
  ],
  [
    'Content & Communication',
    'Manage the information shown to customers',
    [
      [
        'Announcements & Ads',
        'Publish notices and partner promotions',
        'announcements',
        'megaphone',
        'orange',
      ],
      ['Reviews', 'View and manage customer reviews', 'reviews', 'star', 'pink'],
      ['Gallery', 'Review customer uploads and placements', 'gallery', 'images', 'cyan'],
    ],
  ],
  [
    'Reports & Data',
    'View reports and export your data',
    [
      [
        'Reports',
        'Revenue, bookings, players and insights',
        'reports',
        'chart-no-axes-column',
        'blue',
      ],
      ['Export Data', 'Download detailed reports (PDF / Excel)', 'exports', 'download', 'purple'],
    ],
  ],
  [
    'Support & Policies',
    'Manage legal information and customer support',
    [
      [
        'Terms & Conditions',
        'Edit terms and conditions',
        'policies?slug=terms-and-conditions',
        'file-text',
        'orange',
      ],
      [
        'Privacy Policy',
        'Edit privacy policy',
        'policies?slug=privacy-policy',
        'shield-half',
        'blue',
      ],
      [
        'Cancellation & Refund',
        'Set cancellation and refund policy',
        'policies?slug=cancellation-policy,refund-policy',
        'info',
        'green',
      ],
      ['FAQs', 'Edit frequently asked questions', 'faqs', 'circle-help', 'purple'],
    ],
  ],
  [
    'App Settings',
    'Manage your account and app preferences',
    [
      ['System Settings', 'App preferences and configuration', 'settings', 'settings', 'gray'],
      ['Your Profile', 'View and edit your account', 'account', 'user-round', 'blue'],
      ['Security', 'Password, 2FA and active sessions', 'security', 'lock-keyhole', 'pink'],
    ],
  ],
];
const tile = (title, subtitle, path, ic, color) =>
  adminLink(
    path,
    `<span class="mp-icon ${color}">${icon(ic)}</span>${icon('chevron-right')}<strong>${title}</strong><small>${subtitle}</small>`,
    'mp-tile',
  );
function rows(items) {
  return items
    .map(([title, subtitle, path, ic, color]) =>
      adminLink(
        path,
        `<span class="mp-icon ${color}">${icon(ic)}</span><span><strong>${title}</strong><small>${subtitle}</small></span>${icon('chevron-right')}`,
        'mp-row',
      ),
    )
    .join('');
}
export async function more({ preview = false } = {}) {
  let venue = {
    name: 'Panchayath Ground',
    address: 'Kannambra-I, Kerala 678686',
    phone: '',
    maps_url: '',
    latitude: null,
    longitude: null,
  };
  let name = 'Admin';
  if (!preview) {
    const [{ rows }, { currentAccess }] = await Promise.all([
      import('../services/supabase.js'),
      import('./context.js'),
    ]);
    const venues = await rows('venues');
    venue = venues[0] || venue;
    name = currentAccess.profile.full_name || 'Admin';
  }
  const content = `<section class="mp-venue"><img src="/assets/images/admin-venue.jpg" alt="Floodlit football turf"><div><h2>${esc(venue.name)}</h2><p>${esc(venue.address)}</p></div><div class="mp-venue-actions"><button data-more-action="call">${icon('phone')}Call</button><button data-more-action="location">${icon('map-pin')}Location</button>${adminLink('venue', icon('pencil') + 'Edit')}</div></section><section class="mp-operations"><div class="mp-section-heading"><h2>Daily Operations</h2><p>Quick access to common tasks</p></div><div class="mp-tiles">${tile('Today’s Schedule', 'View and manage today’s bookings', 'bookings?view=day', 'calendar-days', 'green')}${tile('Add Booking', 'Create a new booking (walk-in)', 'bookings?action=add', 'plus', 'green')}${tile('Scan Booking', 'Scan QR or enter reference', 'scanner', 'scan-qr-code', 'blue')}${tile('Block Time', 'Block unavailable time slots', 'bookings?action=block', 'ban', 'red')}</div><div class="mp-section-heading management"><h2>Management</h2><p>Manage customers, payments and content</p></div><div class="mp-tiles">${tile('Customers', 'View and manage customer profiles', 'customers', 'users-round', 'purple')}${tile('Payments', 'Collect payments, view dues and history', 'payments', 'indian-rupee', 'orange')}</div></section>${groups.map(([title, subtitle, items]) => `<section class="mp-group"><div class="mp-section-heading"><h2>${title}</h2><p>${subtitle}</p></div><div class="mp-group-card">${rows(items)}</div></section>`).join('')}<button class="mp-logout" data-more-action="logout">${icon('log-out')}Log Out</button>`;
  const app = pageShell('more', 'More', 'Manage your turf, team and settings.', content, {
    preview,
    name,
  });
  app
    .querySelectorAll('[data-admin-link="removed-menu"]')
    .forEach(
      (el) =>
        (el.onclick = (e) => {
          e.preventDefault();
          const dialog = modal(
            el.dataset.adminLink === 'settings' ? 'System Settings' : 'Payments',
            el.dataset.adminLink === 'settings'
              ? '<p>Manage preferences in the existing admin settings.</p>' +
                  adminLink('pricing', 'Pricing & Slots', 'a-btn') +
                  adminLink('notifications', 'Notifications', 'a-btn') +
                  adminLink('security', 'Security', 'a-btn')
              : '<p>Review revenue and collect unpaid bookings.</p>' +
                  adminLink('bookings?payment=unpaid', 'Unpaid bookings', 'a-btn') +
                  adminLink('reports', 'Payment reports', 'a-btn'),
          );
          bindAdminLinks(dialog, preview);
        }),
    );
  app.querySelectorAll('[data-more-action]').forEach(
    (el) =>
      (el.onclick = async () => {
        const action = el.dataset.moreAction;
        if (action === 'call') {
          if (venue.phone) location.href = 'tel:' + venue.phone.replace(/[^+\d]/g, '');
          else modal('Venue phone', '<p>The venue has not supplied a phone number.</p>');
        } else if (action === 'location') {
          let url = venue.maps_url;
          if (!url && venue.latitude != null && venue.longitude != null)
            url = `https://www.google.com/maps?q=${venue.latitude},${venue.longitude}`;
          if (url && /^https:\/\//.test(url)) window.open(url, '_blank', 'noopener');
          else modal('Venue location', `<p>${esc(venue.address)}</p>`);
        } else if (action === 'logout') {
          if (preview)
            modal(
              'Design preview',
              '<p>No admin account is signed in to this preview.</p><a class="a-btn primary" href="/admin/login">Open admin login</a>',
            );
          else
            modal('Log Out?', '<p>Sign out of this device?</p>', async () => {
              const { db, result } = await import('../services/supabase.js');
              await result(db.auth.signOut({ scope: 'local' }));
              location.href = '/admin/login';
            });
        }
      }),
  );
}
