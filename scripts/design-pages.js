import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { load } from 'cheerio';

export const designSources = {
  home: '../stitch/customer-home-selected.html',
  'scan-qr': '../stitch-export/stitch_turf_booking_app_ui/turf_customer_qr_scanner_check_in/code.html',
  'date-time': '02-date-time.html',
  'customer-details': '03-customer-details.html',
  'review-booking': '04-review-booking.html',
  'booking-checking': '05-booking-checking.html',
  'booking-confirmed': '06-booking-confirmed.html',
};
export function sourceHtml(page) {
  const html = readFileSync(resolve('design/original-pages', designSources[page]), 'utf8');
  return page === 'booking-checking' ? load(html)('iframe').attr('data-srcdoc') || html : html;
}

// Render the supplied document itself. No replacement page templates, page shells,
// icons, or layout styles are introduced here. Attributes only connect live data.
export function integratedHtml(page) {
  const $ = load(sourceHtml(page));
  $('body').attr('data-page', page);
  if (page === 'home') {
    $('script').remove();
    const empty = load(
      readFileSync(resolve('design/stitch-export/stitch_turf_booking_app_ui/turf_customer_homepage_empty_booking_shootout_refined/code.html'), 'utf8'),
    );
    const emptyBooking = empty('main section').filter((_, section) =>
      empty(section).text().includes('No Upcoming Booking'),
    ).first().html();
    if (emptyBooking) $('body').append(`<template id="stitch-empty-booking">${emptyBooking}</template>`);
    $('head').append('<style>html[data-loading] body{visibility:hidden}</style>');
    $('html').attr('data-loading', '');
    $('body').append('<script type="module" src="/src/main.js"></script>');
    return $.html();
  }
  if (page === 'scan-qr') {
    $('script').remove();
    $('meta[name="viewport"]').attr('content', 'width=device-width, initial-scale=1');
    $('body').append('<script type="module" src="/src/pages/stitch-scan.js"></script>');
    return $.html();
  }
  if (page === 'booking-checking') {
    $('meta[http-equiv]').remove();
    const content = $('#turf-booking-preview').clone();
    const styles = $('style').clone();
    const icons = $('script')
      .filter((i, el) => $(el).text().includes('@license lucide'))
      .clone();
    $('body').empty().append(content).append(icons);
    $('head')
      .empty()
      .append(
        '<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Checking your booking</title>',
      )
      .append(styles);
  }
  $('meta[name="viewport"]').attr('content', 'width=device-width, initial-scale=1.0');
  $('link[href*="fonts.googleapis.com"],link[href*="fonts.gstatic.com"]').remove();
  const scripts = $('script').toArray();
  scripts.forEach((script, index) => {
    // Preserve the exact bundled Leaflet, Lucide, QR, and journey-animation code.
    if (page === 'booking-confirmed' && index < 4) return;
    if (page === 'booking-checking' && $(script).text().includes('@license lucide')) return;
    $(script).remove();
  });
  if (page === 'date-time') {
    $('img').attr('src', '/assets/images/venue-original.png');
    $('[data-purpose="sticky-checkout-drawer"]').removeClass('sm:absolute').attr('hidden', '');
    $('[data-purpose="sticky-checkout-drawer"] .text-right > div')
      .first()
      .attr('data-bind', 'amount');
  }
  if (page === 'customer-details') {
    $('[aria-label="Call turf management"]').attr('href', '#contact');
    const card = $('[data-purpose="booking-summary-card"]');
    card.find('button').attr('data-route', 'date-time');
    card.find('h2').attr('data-bind', 'date');
    card.find('h2').next().attr('data-bind', 'time');
    card.find('h2').next().next().attr('data-bind', 'slot-summary');
    const chips = card.find('h2').parent().next();
    chips.attr('data-slot-chips', '').addClass('flex-wrap');
    $('[aria-label="Go back"]').removeAttr('onclick').attr('data-route', 'date-time');
    $('#fullName').attr({ autocomplete: 'name', maxlength: '100' });
    $('#mobileNumber').attr({
      autocomplete: 'tel-national',
      inputmode: 'numeric',
      maxlength: '20',
    });
    $('#email').attr({ autocomplete: 'email', maxlength: '254' });
    const field = $('#fullName').parent().parent().clone();
    field
      .find('label')
      .attr('for', 'customerLocation')
      .html('Location / Area <span class="text-emerald-700">*</span>');
    field
      .find('input')
      .attr({
        id: 'customerLocation',
        name: 'location',
        placeholder: 'Search your area in Kerala',
        autocomplete: 'off',
        maxlength: '250',
      });
    const originalReview = load(sourceHtml('review-booking'));
    field
      .find('svg')
      .replaceWith(
        originalReview('[data-purpose="booking-review-card"]').children().eq(3).find('svg').first(),
      );
    $('#email').parent().parent().before(field);
    const pinField = field.clone();
    pinField.find('label').attr('for', 'customerPin').html('PIN Code <span class="text-emerald-700">*</span>');
    pinField.find('input').attr({ id: 'customerPin', name: 'pincode', placeholder: '6-digit PIN code', inputmode: 'numeric', autocomplete: 'postal-code', maxlength: '6', pattern: '[0-9]{6}' });
    $('#email').parent().parent().before(pinField);
    $('#booking-form').attr('novalidate', '');
    $('#confirm-booking-btn span').first().text('Review booking');
    $('#confirm-booking-btn').attr({ type: 'submit', form: 'booking-form' });
    const footer = $('[data-purpose="sticky-booking-bar"]');
    footer.find('.font-bold.text-white').attr('data-bind', 'duration');
    footer.find('.text-right > div').first().attr('data-bind', 'amount');
    footer.find('.text-right > div').last().attr('data-bind', 'price-breakdown');
  }
  if (page === 'review-booking') {
    $('[aria-label="Go back"]').attr('data-route', 'customer-details');
    const card = $('[data-purpose="booking-review-card"]');
    card.children().eq(0).find('h2').attr('data-bind', 'date');
    card.children().eq(0).find('button').attr('data-route', 'date-time');
    const tiles = card.children().eq(1).children();
    tiles.eq(0).find('span').eq(0).attr('data-bind', 'hours');
    tiles.eq(0).find('span').eq(1).attr('data-bind', 'slots');
    tiles.eq(1).find('span').eq(0).attr('data-bind', 'period');
    tiles.eq(1).find('span').eq(1).attr('data-bind', 'short-time');
    tiles.eq(2).find('span').eq(1).attr('data-bind', 'amount');
    card.children().eq(2).attr('data-review-slots', '');
    card.find('button').last().attr('id', 'confirm-booking');
    card.children().eq(3).attr({ role: 'link', tabindex: '0', 'data-venue-action': '' });
    card.children().eq(4).attr({ role: 'button', tabindex: '0', 'data-payment-action': '' });
    card.children().last().attr('data-purpose', 'review-booking-footer');
    const original = load(sourceHtml('customer-details'));
    const modal = original('#modal-card').parent().clone();
    modal
      .attr('id', 'review-modal')
      .removeClass('opacity-0 pointer-events-none')
      .addClass('hidden');
    modal.find('#modal-card').attr('id', 'review-modal-card').empty();
    $('body').append(modal);
    // Keep the supplied notice and its styling; correct claims about services that
    // are not configured. Runtime also identifies browser-only demo reservations.
    card.find('ul li').eq(0).attr('data-booking-notice', '');
    card.find('ul li').eq(1).text('View your booking from My Booking on the home page.');
    card.find('ul li').eq(2).text('For changes or weather delays, contact the turf manager.');
  }
  if (page === 'booking-confirmed') {
    $('.tc-confirm-heading h2').attr('data-confirmation-title', '');
  }
  // An inline entry prevents sample customer/date flashes while the controller loads.
  $('head').append('<style>html[data-loading] body{visibility:hidden}</style>');
  $('html').attr('data-loading', '');
  $('body').append('<script type="module" src="/src/main.js"></script>');
  return $.html();
}

export function originalDesignPages() {
  return {
    name: 'original-design-pages',
    configureServer(server) {
      server.watcher.add(resolve('design/original-pages'));
    },
    handleHotUpdate({ file, server }) {
      if (file.replaceAll('\\', '/').includes('/design/original-pages/')) {
        server.ws.send({ type: 'full-reload' });
      }
    },
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        const page = html.match(/<!-- original-design: ([a-z-]+) -->/)?.[1];
        return page ? integratedHtml(page) : html;
      },
    },
    resolveId(id) {
      if (id.startsWith('virtual:design-script/')) return '\0' + id;
    },
    load(id) {
      if (!id.startsWith('\0virtual:design-script/')) return;
      const page = id.split('/').at(-1);
      const $ = load(sourceHtml(page));
      const script = $('script').last().text();
      return `export default function initializeOriginalPage(){\n${script}\n${page === 'home' ? 'window.TurfHomeUI={open,paragraph};' : ''}\n}`;
    },
  };
}
