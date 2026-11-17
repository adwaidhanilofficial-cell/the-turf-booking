import pendingHtml from '../../design/stitch-export/stitch_turf_booking_app_ui/turf_admin_media_gallery_pending_uploads/code.html?raw';
import approvedHtml from '../../design/stitch-export/stitch_turf_booking_app_ui/turf_admin_approved_media_refined/code.html?raw';
import rejectedHtml from '../../design/stitch-export/stitch_turf_booking_app_ui/turf_admin_rejected_media_refined/code.html?raw';
import './stitch-gallery-lists.css';

const sources = { pending: pendingHtml, approved: approvedHtml, rejected: rejectedHtml };
const root = '/admin/gallery';
const href = (params = {}) => root + '?' + new URLSearchParams(params);
const count = (items, status, type) =>
  items.filter((item) => item.status === status && (!type || item.media_type === type)).length;
const date = (value) =>
  new Date(value).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Kolkata',
  });

function setMedia(card, item, url) {
  const image = card.querySelector('img');
  if (!image) return;
  if (!url) {
    const unavailable = document.createElement('div');
    unavailable.className = image.className + ' tg-stitch-unavailable';
    unavailable.textContent = 'Media unavailable';
    image.replaceWith(unavailable);
  } else if (item.media_type === 'video') {
    const video = document.createElement('video');
    video.className = image.className;
    video.src = url;
    video.muted = true;
    video.playsInline = true;
    video.preload = 'metadata';
    video.setAttribute('aria-label', item.caption || 'Customer video');
    image.replaceWith(video);
  } else {
    image.src = url;
    image.alt = item.caption || 'Customer turf photo';
  }
  card.querySelectorAll('span').forEach((span) => {
    if (/^0:\d{2}$/.test(span.textContent.trim()))
      span.textContent = item.media_type === 'video' ? 'Video' : '';
  });
}

function fillCard(card, item, name, url, tab) {
  setMedia(card, item, url);
  const heading = card.querySelector('h2');
  if (heading) heading.textContent = name;
  const timestamp =
    card.querySelector('time') ||
    [...card.querySelectorAll('p')].find((p) => /\d{1,2}.*2026/.test(p.textContent));
  if (timestamp) timestamp.textContent = date(item.created_at);
  if (tab === 'pending') {
    const caption = card.querySelectorAll('p')[1];
    if (caption) caption.textContent = item.caption ? `“${item.caption}”` : 'No caption';
  }
  if (tab === 'rejected') {
    const reason = [...card.querySelectorAll('span')].find((span) =>
      span.textContent.startsWith('Reason:'),
    );
    if (reason) reason.textContent = `Reason: ${item.rejection_reason || 'Not specified'}`;
  }
  card.querySelectorAll('button').forEach((button) => {
    button.type = 'button';
    button.setAttribute('aria-label', `Open ${name}'s media`);
  });
  card.tabIndex = 0;
  card.setAttribute('role', 'link');
  card.setAttribute('aria-label', `Open media from ${name}`);
  card.dataset.href = href({ view: tab === 'pending' ? 'review' : 'details', id: item.id });
  card.dataset.search = [name, item.caption, item.rejection_reason, date(item.created_at)]
    .join(' ')
    .toLowerCase();
}

export function renderStitchGalleryList({ app, items, profiles, urls, tab, type, sort, preview }) {
  const doc = new DOMParser().parseFromString(sources[tab], 'text/html');
  const frame = doc.body.firstElementChild;
  const frameParts = [...frame.children];
  const tabBar = frameParts[1];
  const searchBar = frameParts[2];
  const list = frameParts[3];
  frame.classList.add('tg-stitch-frame');
  const tabValues =
    tab === 'pending' ? ['pending', 'approved', 'rejected'] : ['all', 'photo', 'video'];
  [...tabBar.querySelectorAll('button')].forEach((button, index) => {
    const value = tabValues[index];
    if (!value) return;
    const anchor = doc.createElement('a');
    anchor.className = button.className;
    anchor.innerHTML = button.innerHTML;
    anchor.href = tab === 'pending' ? href({ tab: value }) : href({ tab, type: value, sort });
    anchor.setAttribute(
      'aria-current',
      (tab === 'pending' ? tab : type) === value ? 'page' : 'false',
    );
    const number = anchor.querySelector('span:last-child');
    const total = count(
      items,
      tab === 'pending' ? value : tab,
      tab === 'pending' || value === 'all' ? undefined : value,
    );
    if (number) number.textContent = total;
    else anchor.textContent = `${['All', 'Photos', 'Videos'][index]} (${total})`;
    button.replaceWith(anchor);
  });
  const back = frame.querySelector('header button, header a, [aria-label="Go Back"]');
  if (back) {
    back.addEventListener('click', () => {
      location.href = '/admin/more';
    });
    back.setAttribute('aria-label', 'Back to More');
  }
  const input = searchBar.querySelector('input');
  if (input) input.placeholder = `Search ${tab} media...`;
  const filter = searchBar.querySelector('button');
  if (filter) {
    filter.setAttribute(
      'aria-label',
      sort === 'latest' ? 'Sort oldest first' : 'Sort latest first',
    );
    filter.addEventListener('click', () => {
      location.href = href({ tab, type, sort: sort === 'latest' ? 'oldest' : 'latest' });
    });
  }
  const template = list.querySelector('article') || list.firstElementChild;
  list.replaceChildren();
  const visible = items
    .filter((item) => item.status === tab && (type === 'all' || item.media_type === type))
    .sort((a, b) =>
      sort === 'oldest'
        ? Date.parse(a.created_at) - Date.parse(b.created_at)
        : Date.parse(b.created_at) - Date.parse(a.created_at),
    );
  for (const item of visible) {
    const card = template.cloneNode(true);
    const name =
      profiles.find((profile) => profile.id === item.customer_id)?.full_name || 'Customer';
    fillCard(card, item, name, urls[item.id], tab);
    list.append(card);
  }
  if (!visible.length) {
    const empty = doc.createElement('p');
    empty.className = 'tg-stitch-empty';
    empty.textContent = `No ${tab} uploads yet.`;
    list.append(empty);
  }
  if (preview) {
    const note = doc.createElement('p');
    note.className = 'tg-stitch-preview';
    note.textContent = 'Local preview · No live records';
    frame.prepend(note);
  }
  app.className = 'tg-app tg-stitch-app';
  app.replaceChildren(frame);
  app.addEventListener('click', (event) => {
    const card = event.target.closest('[data-href]');
    if (card) location.href = card.dataset.href;
  });
  app.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && event.target.matches('[data-href]'))
      location.href = event.target.dataset.href;
  });
  input?.addEventListener('input', () => {
    const term = input.value.trim().toLowerCase();
    list.querySelectorAll('[data-search]').forEach((card) => {
      card.hidden = !card.dataset.search.includes(term);
    });
  });
}
