import { indiaToday, addDays } from '../../src/lib/booking.js';
export const admin = '00000000-0000-4000-8000-000000000001',
  customer = '00000000-0000-4000-8000-000000000002';
const today = indiaToday();
const profiles = [
  {
    id: admin,
    full_name: 'Admin',
    email: 'admin@example.test',
    phone: '9876543210',
    role: 'admin',
    is_blocked: false,
    created_at: '2025-01-12',
    address: '',
  },
  {
    id: customer,
    full_name: 'Test Customer',
    email: 'customer@example.test',
    phone: '9876543210',
    role: 'customer',
    address: 'Kerala 678682',
    pin_code: '678682',
    created_at: '2025-01-12',
    is_blocked: false,
  },
];
export const tables = {
  profiles,
  bookings: [
    {
      id: '10000000-0000-4000-8000-000000000001',
      user_id: customer,
      customer_name: 'Test Customer',
      phone: '9876543210',
      booking_date: today,
      hours: [20],
      duration_minutes: 60,
      slot_duration_minutes: 60,
      players: 10,
      total_amount: 500,
      status: 'confirmed',
      payment_status: 'not_paid',
      customer_location: '678682',
      notes: '',
      updated_at: '2026-09-25T10:00:00Z',
      created_at: today,
    },
  ],
  venues: [
    {
      id: 'the-turf',
      name: 'The Turf',
      address: 'Panchayath Ground, Kerala',
      phone: '',
      email: '',
      latitude: 10.61,
      longitude: 76.46,
      maps_url: 'https://maps.app.goo.gl/TvWZdLjMohdovqy58',
      features: [
        'Flood Lights',
        'Parking',
        'Drinking Water',
        'Changing Area',
        'Washroom',
        '5v5 / 7v7',
      ],
    },
  ],
  venue_hours: Array.from({ length: 7 }, (_, d) => ({
    venue_id: 'the-turf',
    day_of_week: d,
    enabled: true,
    open_time: '06:00:00',
    close_time: '23:00:00',
  })),
  venue_booking_settings: [
    {
      venue_id: 'the-turf',
      slot_duration_minutes: 60,
      advance_booking_days: 60,
      weekend_enabled: false,
      weekend_surcharge: 0,
      peak_enabled: false,
      peak_start: '18:00',
      peak_end: '22:00',
      peak_price: 500,
    },
  ],
  pricing_rules: ['Morning', 'Evening', 'Night'].map((name, i) => ({
    id: 'rate' + i,
    venue_id: 'the-turf',
    name,
    start_time: [6, 12, 18][i] + ':00',
    end_time: [12, 18, 23][i] + ':00',
    price_per_hour: 500,
  })),
  support_settings: [
    { id: true, support_phone: '', support_email: '', whatsapp_number: '', help_message: '' },
  ],
  policy_documents: [
    {
      slug: 'terms-and-conditions',
      title: 'Terms & Conditions',
      content: 'Published test terms.',
      version: 1,
      is_published: true,
    },
  ],
  venue_gallery: [],
  gameplay_photos: [],
  payments: [],
  admin_customer_notes: [],
  staff_invites: [],
  staff_permissions: [],
  notifications: [],
  reviews: [],
  maintenance_blocks: [],
  announcements: [],
  exports: [],
};
export async function mock(page, role = 'admin', { seedSession = true } = {}) {
  const user = profiles[role === 'admin' ? 0 : 1];
  const token =
    Buffer.from(JSON.stringify({ alg: 'HS256' })).toString('base64url') +
    '.' +
    Buffer.from(
      JSON.stringify({
        sub: user.id,
        exp: Math.floor(Date.now() / 1000) + 3600,
        role: 'authenticated',
      }),
    ).toString('base64url') +
    '.test';
  if (seedSession) await page.addInitScript(
    ({ user, token }) =>
      localStorage.setItem(
        'sb-srdvbbnmkcymfejbnlzp-auth-token',
        JSON.stringify({
          access_token: token,
          refresh_token: 'test',
          expires_at: Math.floor(Date.now() / 1000) + 3600,
          token_type: 'bearer',
          user,
        }),
      ),
    { user, token },
  );
  await page.route('https://srdvbbnmkcymfejbnlzp.supabase.co/**', async (route) => {
    const url = new URL(route.request().url()),
      path = url.pathname;
    let data;
    if (path === '/auth/v1/user') data = user;
    else if (path.includes('/auth/v1/factors')) data = { all: [], totp: [] };
    else if (path.endsWith('/rpc/my_access')) data = { profile: user, permissions: [] };
    else if (path.endsWith('/rpc/get_available_slots'))
      data = [{ start_hour: 20, available: true, price: 500, duration_minutes: 60 }];
    else if (path.includes('/rpc/')) data = {};
    else {
      const table = path.split('/').at(-1);
      data = [...(tables[table] || [])];
      for (const [k, v] of url.searchParams)
        if (v.startsWith('eq.')) data = data.filter((r) => String(r[k]) === v.slice(3));
      if (route.request().headers().accept?.includes('vnd.pgrst.object')) data = data[0] || null;
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(data),
    });
  });
}
