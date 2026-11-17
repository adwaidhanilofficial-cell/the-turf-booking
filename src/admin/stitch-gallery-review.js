import reviewHtml from '../../design/stitch-export/stitch_turf_booking_app_ui/turf_admin_review_media_refined/code.html?raw';
import rejectHtml from '../../design/stitch-export/stitch_turf_booking_app_ui/turf_admin_reject_media_refined_sheet/code.html?raw';
import { reviewGameplayMedia } from '../services/gallery.js';
import { hourLabel } from '../lib/booking.js';

function pickValue(frame, label) {
  const key = [...frame.querySelectorAll('p')].find(
    (p) => p.textContent.trim().toLowerCase() === label.toLowerCase(),
  );
  return key?.nextElementSibling;
}
function setViewer(frame, item, url) {
  const viewer = frame.querySelector('main section');
  const image = viewer?.querySelector('img');
  if (!viewer || !image) return;
  viewer.querySelectorAll('button').forEach((button) => button.remove());
  if (!url) {
    image.remove();
    const empty = document.createElement('p');
    empty.textContent = 'Media unavailable';
    empty.className = 'tg-stitch-viewer-empty';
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
      if (/0:00|0:24/.test(div.textContent) && !div.querySelector('img')) div.remove();
    });
  }
}

export function renderStitchGalleryReview({
  app,
  item,
  url,
  name,
  phone,
  booking,
  venue,
  showReject,
}) {
  const doc = new DOMParser().parseFromString(reviewHtml, 'text/html');
  const frame = doc.body.firstElementChild;
  frame.classList.add('tg-stitch-frame');
  setViewer(frame, item, url);
  const headerButtons = frame.querySelectorAll('header button');
  headerButtons[0]?.addEventListener('click', () => {
    location.href = '/admin/gallery?tab=pending';
  });
  headerButtons[1]?.remove();
  const card = frame.querySelector('section.bg-white');
  const heading = card?.querySelector('h2');
  if (heading) heading.textContent = name;
  const initials = heading?.closest('.flex.items-center.gap-3')?.querySelector('div.w-11');
  if (initials)
    initials.textContent = name
      .split(/\s+/)
      .map((part) => part[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();
  const displayedPhone = heading?.parentElement?.parentElement?.querySelector('p');
  if (displayedPhone) displayedPhone.textContent = phone || 'Mobile number unavailable';
  const whatsApp = card?.querySelector('a');
  if (whatsApp) {
    if (phone) {
      whatsApp.href = 'https://wa.me/' + phone.replace(/\D/g, '');
      whatsApp.target = '_blank';
      whatsApp.rel = 'noopener noreferrer';
    } else whatsApp.remove();
  }
  const slot = pickValue(card, 'Booking Slot');
  if (slot) {
    if (booking?.hours?.length) {
      const day = new Date(booking.booking_date + 'T12:00:00+05:30').toLocaleDateString('en-IN', {
        dateStyle: 'medium',
        timeZone: 'Asia/Kolkata',
      });
      slot.textContent = `${day}, ${hourLabel(Number(booking.hours[0]))} – ${hourLabel(Number(booking.hours.at(-1)) + Number(booking.slot_duration_minutes || 60) / 60)}`;
    } else slot.closest('.flex.items-start')?.remove();
  }
  const venueValue = pickValue(card, 'Venue');
  if (venueValue) {
    if (venue?.name) venueValue.textContent = venue.name;
    else venueValue.closest('.flex.items-start')?.remove();
  }
  const caption = pickValue(card, 'Caption');
  if (caption) caption.textContent = item.caption || 'No caption';
  const footer = frame.children[2];
  const reject = [...footer.querySelectorAll('button')].find(
    (button) => button.textContent.trim() === 'Reject',
  );
  const approve = [...footer.querySelectorAll('button')].find(
    (button) => button.textContent.trim() === 'Approve',
  );
  reject?.addEventListener('click', () => {
    location.href = `/admin/gallery?view=review&id=${encodeURIComponent(item.id)}&sheet=reject`;
  });
  approve?.addEventListener('click', async () => {
    approve.disabled = true;
    try {
      await reviewGameplayMedia(item.id, 'approved');
      location.href = '/admin/gallery?view=success&action=approved';
    } catch (error) {
      alert(error.message);
      approve.disabled = false;
    }
  });
  if (showReject) {
    const rejectDoc = new DOMParser().parseFromString(rejectHtml, 'text/html');
    const [background, scrim, sheet] = [...rejectDoc.body.children];
    background.remove();
    scrim.classList.add('tg-stitch-reject-scrim');
    sheet.classList.add('tg-stitch-reject-sheet');
    sheet.querySelectorAll('div').forEach((div) => {
      if (div.classList.contains('w-32') && div.classList.contains('h-1')) div.remove();
    });
    frame.append(scrim, sheet);
    const close = () => {
      location.href = `/admin/gallery?view=review&id=${encodeURIComponent(item.id)}`;
    };
    scrim.addEventListener('click', close);
    [...sheet.querySelectorAll('button')]
      .filter(
        (button) =>
          button.textContent.trim() === 'Cancel' ||
          button.getAttribute('aria-label')?.includes('Close'),
      )
      .forEach((button) => button.addEventListener('click', close));
    const confirm = [...sheet.querySelectorAll('button')].find(
      (button) => button.textContent.trim() === 'Reject',
    );
    confirm?.addEventListener('click', async () => {
      confirm.disabled = true;
      try {
        const choice = sheet
          .querySelector('input[name="rejection_reason"]:checked')
          ?.closest('label')
          ?.querySelector('span')
          ?.textContent.trim();
        const reason = sheet.querySelector('textarea')?.value.trim() || choice || 'Not specified';
        await reviewGameplayMedia(item.id, 'rejected', reason);
        location.href = '/admin/gallery?tab=rejected';
      } catch (error) {
        alert(error.message);
        confirm.disabled = false;
      }
    });
  }
  app.className = 'tg-app tg-stitch-app';
  app.replaceChildren(frame);
}
