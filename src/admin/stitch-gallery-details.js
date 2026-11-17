import detailsHtml from '../../design/stitch-export/stitch_turf_booking_app_ui/turf_admin_approved_media_details_refined/code.html?raw';
import manageHtml from '../../design/stitch-export/stitch_turf_booking_app_ui/turf_admin_manage_approved_media_adjusted_sheet/code.html?raw';
import placementHtml from '../../design/stitch-export/stitch_turf_booking_app_ui/turf_admin_set_placement_exact_geometry/code.html?raw';
import {
  galleryPlacements,
  revokeGameplayMedia,
  setGameplayPlacements,
} from '../services/gallery.js';

const urlFor = (id, sheet = '', target = '') => {
  const params = new URLSearchParams({ view: 'details', id });
  if (sheet) params.set('sheet', sheet);
  if (target) params.set('target', target);
  return '/admin/gallery?' + params;
};
const valueAfter = (root, label) => {
  const key = [...root.querySelectorAll('span')].find(
    (span) => span.textContent.trim().toLowerCase() === label.toLowerCase(),
  );
  return key?.nextElementSibling;
};
function media(frame, item, url) {
  const viewer = frame.querySelector('section');
  const image = viewer?.querySelector('img');
  if (!viewer || !image) return;
  viewer.querySelectorAll('button').forEach((button) => button.remove());
  if (!url) {
    image.remove();
    const empty = document.createElement('p');
    empty.className = 'tg-stitch-viewer-empty';
    empty.textContent = 'Media unavailable';
    viewer.append(empty);
  } else if (item.media_type === 'video') {
    const video = document.createElement('video');
    video.className = image.className;
    video.src = url;
    video.controls = true;
    video.playsInline = true;
    video.preload = 'metadata';
    video.setAttribute('aria-label', item.caption || 'Customer video');
    image.replaceWith(video);
  } else {
    image.src = url;
    image.alt = item.caption || 'Customer photo';
    viewer.querySelectorAll('div').forEach((div) => {
      if (div.textContent.trim() === '0:24') div.remove();
    });
  }
}
function showError(button, cause) {
  const notice = document.createElement('p');
  notice.className = 'tg-stitch-action-error';
  notice.setAttribute('role', 'alert');
  notice.textContent = cause.message;
  button.after(notice);
  button.disabled = false;
}
function attachManage(frame, item, url) {
  const doc = new DOMParser().parseFromString(manageHtml, 'text/html');
  const panel = doc.body.firstElementChild.children[2];
  panel.classList.add('tg-stitch-bottom-sheet');
  const scrim = doc.body.firstElementChild.children[1];
  scrim.classList.add('tg-stitch-details-scrim');
  const image = panel.querySelector('img');
  if (image) {
    if (url) {
      image.src = url;
      image.alt = item.caption || 'Approved media';
    } else image.remove();
  }
  if (item.media_type !== 'video') {
    image?.parentElement?.querySelector('div.absolute')?.remove();
  }
  const info = panel.querySelector('p');
  if (info)
    info.textContent = `${item.media_type === 'video' ? 'Video' : 'Photo'} · ${new Date(item.created_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' })}`;
  const usage = [...panel.querySelectorAll('p')].find((p) =>
    p.textContent.includes('Not featured'),
  );
  if (usage)
    usage.textContent = item.placements?.length
      ? item.placements.map((p) => galleryPlacements[p] || p).join(', ')
      : 'Not Featured';
  const close = () => {
    location.href = urlFor(item.id);
  };
  scrim.addEventListener('click', close);
  panel.querySelector('[aria-label="Close sheet"]')?.addEventListener('click', close);
  const actions = [...panel.querySelectorAll('div.cursor-pointer')];
  for (const action of actions) {
    const title = action.querySelector('p')?.textContent.trim() || '';
    action.tabIndex = 0;
    action.setAttribute('role', 'button');
    if (title.startsWith('View Details')) action.onclick = close;
    else if (title.includes('Homepage Hero')) {
      if (!item.share_public) {
        action.remove();
        continue;
      }
      action.onclick = () => {
        location.href = urlFor(item.id, 'placement', 'home');
      };
    } else if (title.includes('Booking Page Hero')) {
      if (!item.share_public) {
        action.remove();
        continue;
      }
      action.onclick = () => {
        location.href = urlFor(item.id, 'placement', 'booking');
      };
    } else if (title.includes('Delete')) {
      action.querySelector('p').textContent = 'Remove Approval';
      const description = action.querySelectorAll('p')[1];
      if (description) description.textContent = 'Remove public approval and hero placements';
      action.onclick = async () => {
        if (
          !confirm(
            'Remove approval? This media will disappear from the public gallery and hero placements.',
          )
        )
          return;
        try {
          await revokeGameplayMedia(item.id);
          location.href = '/admin/gallery?tab=approved';
        } catch (cause) {
          showError(action, cause);
        }
      };
    }
    action.onkeydown = (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        action.click();
      }
    };
  }
  if (item.placements?.length) {
    const remove = document.createElement('button');
    remove.className = 'tg-stitch-remove-featured';
    remove.textContent = 'Remove from Featured';
    remove.onclick = async () => {
      if (!confirm('Remove this media from all hero placements?')) return;
      remove.disabled = true;
      try {
        await setGameplayPlacements(item.id, []);
        location.href = urlFor(item.id);
      } catch (cause) {
        showError(remove, cause);
      }
    };
    actions.at(-1)?.before(remove);
  }
  frame.append(scrim, panel);
}
function attachPlacement(frame, item, url, target) {
  const doc = new DOMParser().parseFromString(placementHtml, 'text/html');
  const panel = doc.querySelector('[data-purpose="placement-bottom-sheet"]');
  if (!panel) return;
  panel.classList.add('tg-stitch-bottom-sheet');
  const scrim = document.createElement('div');
  scrim.className = 'tg-stitch-details-scrim';
  const image = panel.querySelector('img');
  if (image) {
    if (url) {
      image.src = url;
      image.alt = item.caption || 'Approved media';
    } else image.remove();
  }
  const inputs = panel.querySelectorAll('input[type="radio"]');
  const values = ['customer_home_hero', 'booking_top_banner'];
  inputs.forEach((input, index) => {
    input.value = values[index];
    input.checked = values[index] === (target === 'booking' ? values[1] : values[0]);
  });
  const close = () => {
    location.href = urlFor(item.id, 'manage');
  };
  scrim.addEventListener('click', close);
  panel.querySelector('[aria-label="Close"]')?.addEventListener('click', close);
  [...panel.querySelectorAll('button')]
    .find((button) => button.textContent.trim() === 'Cancel')
    ?.addEventListener('click', close);
  const confirm = [...panel.querySelectorAll('button')].find((button) =>
    button.textContent.includes('Set as Hero'),
  );
  confirm?.addEventListener('click', async () => {
    const selected = panel.querySelector('input[type="radio"]:checked')?.value;
    if (!selected) return;
    confirm.disabled = true;
    try {
      await setGameplayPlacements(item.id, [...new Set([...(item.placements || []), selected])]);
      location.href = `/admin/gallery?view=success&action=placed&where=${selected === 'booking_top_banner' ? 'booking' : 'home'}`;
    } catch (cause) {
      showError(confirm, cause);
    }
  });
  frame.append(scrim, panel);
}
export function renderStitchGalleryDetails({ app, item, url, name, phone, sheet, target }) {
  const doc = new DOMParser().parseFromString(detailsHtml, 'text/html');
  const frame = doc.body.firstElementChild;
  frame.classList.add('tg-stitch-frame');
  media(frame, item, url);
  const headerButtons = frame.querySelectorAll('header button');
  headerButtons[0]?.addEventListener('click', () => {
    location.href = '/admin/gallery?tab=approved';
  });
  headerButtons[1]?.addEventListener('click', () => {
    location.href = urlFor(item.id, 'manage');
  });
  const card = frame.querySelector('main');
  const nameSpan = [...card.querySelectorAll('span')].find(
    (span) => span.textContent.trim() === 'Arjun K',
  );
  if (nameSpan) nameSpan.textContent = name;
  const initials = card.querySelector('.w-11.h-11');
  if (initials)
    initials.textContent = name
      .split(/\s+/)
      .map((part) => part[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();
  const phoneSpan = [...card.querySelectorAll('span')].find((span) =>
    span.textContent.includes('+91 98765'),
  );
  if (phoneSpan) phoneSpan.textContent = phone || 'Mobile number unavailable';
  const whatsapp = card.querySelector('a');
  if (whatsapp) {
    if (phone) {
      whatsapp.href = 'https://wa.me/' + phone.replace(/\D/g, '');
      whatsapp.target = '_blank';
      whatsapp.rel = 'noopener noreferrer';
    } else whatsapp.remove();
  }
  const caption = valueAfter(card, 'Caption');
  if (caption) caption.textContent = item.caption || 'No caption';
  const uploaded = valueAfter(card, 'Uploaded On');
  if (uploaded)
    uploaded.textContent = new Date(item.created_at).toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: 'Asia/Kolkata',
    });
  const status = valueAfter(card, 'Status');
  if (status) status.textContent = 'Approved';
  const usage = [...card.querySelectorAll('span')].find(
    (span) => span.textContent.trim() === 'Current Usage',
  );
  if (usage) {
    const section = usage.parentElement.parentElement;
    const count = usage.parentElement.querySelector('span:last-child');
    if (count) count.textContent = `${item.placements?.length || 0} Locations Active`;
    const chips = section.children[1];
    if (chips) {
      chips.replaceChildren();
      const labels = item.placements?.length
        ? item.placements.map((p) => galleryPlacements[p] || p)
        : ['Not Featured'];
      for (const label of labels) {
        const chip = doc.createElement('span');
        chip.className = 'tg-stitch-usage-chip';
        chip.textContent = label;
        chips.append(chip);
      }
    }
    section.lastElementChild?.remove();
  }
  if (sheet === 'manage') attachManage(frame, item, url);
  if (sheet === 'placement') {
    if (item.share_public) attachPlacement(frame, item, url, target);
    else {
      const notice = doc.createElement('p');
      notice.className = 'tg-stitch-consent-notice';
      notice.textContent = 'Customer sharing permission is required before hero placement.';
      card.append(notice);
    }
  }
  app.className = 'tg-app tg-stitch-app';
  app.replaceChildren(frame);
}
