import approvedHtml from '../../design/stitch-export/stitch_turf_booking_app_ui/turf_admin_media_approved_sparse_reference/code.html?raw';
import placedHtml from '../../design/stitch-export/stitch_turf_booking_app_ui/turf_admin_homepage_hero_updated_sparse_reference/code.html?raw';

export function renderStitchGallerySuccess({ app, action, where }) {
  const doc = new DOMParser().parseFromString(
    action === 'approved' ? approvedHtml : placedHtml,
    'text/html',
  );
  const frame = doc.body.firstElementChild;
  frame.classList.add('tg-stitch-frame');
  if (action === 'approved') {
    const copy = frame.querySelector('p');
    if (copy)
      copy.textContent =
        'This upload is in the approved collection. Public display still requires customer sharing permission.';
    const [arrow, view, back] = frame.querySelectorAll('a');
    if (arrow) arrow.href = '/admin/gallery?tab=pending';
    if (view) view.href = '/admin/gallery?tab=approved';
    if (back) back.href = '/admin/gallery?tab=pending';
  } else {
    const booking = where === 'booking';
    const heading = frame.querySelector('h1');
    if (heading && booking) heading.textContent = 'Booking Hero Updated!';
    const copy = frame.querySelector('p');
    if (copy && booking)
      copy.textContent = 'This approved media is now set as the booking flow hero.';
    const buttons = [...frame.querySelectorAll('button')];
    if (buttons[0]) {
      buttons[0].textContent = booking ? 'View Booking Page ›' : 'View on Homepage ›';
      buttons[0].addEventListener('click', () => {
        location.href = booking ? '/date-time/' : '/';
      });
    }
    buttons[1]?.addEventListener('click', () => {
      location.href = '/admin/gallery?tab=approved';
    });
  }
  app.className = 'tg-app tg-stitch-app';
  app.replaceChildren(frame);
}
