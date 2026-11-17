import '../styles/tailwind.css';
import '../styles/stitch-scan.css';
import { findBooking } from '../services/bookings.js';
import { saveReceipt } from '../lib/store.js';
import { navigate } from '../lib/navigation.js';

const main = document.querySelector('main');
const frame = main.querySelector('[class~="w-[252px]"]');
const sheet = main.querySelector(':scope > div.hidden');
const code = sheet?.querySelector('input');
const verify = sheet?.querySelector('button.w-full');
const instruction = [...main.querySelectorAll('p')].find((p) => p.textContent.includes('check in'));
if (instruction)
  instruction.textContent = 'Align the QR code within the frame to open your booking.';

const video = document.createElement('video');
video.className = 'stitch-scan-video';
video.autoplay = true;
video.muted = true;
video.playsInline = true;
video.setAttribute('aria-label', 'Camera preview');
frame?.prepend(video);

const phone = document.createElement('input');
phone.type = 'tel';
phone.inputMode = 'numeric';
phone.autocomplete = 'tel-national';
phone.maxLength = 10;
phone.required = true;
phone.placeholder = '10-digit mobile number';
phone.setAttribute('aria-label', 'Mobile number used for booking');
phone.className = 'stitch-scan-phone';
code?.after(phone);
code?.removeAttribute('maxlength');
code?.setAttribute('aria-label', 'Full booking ID from your QR pass');
code?.setAttribute('placeholder', 'Full booking ID');
const sheetCopy = sheet?.querySelector('p');
if (sheetCopy)
  sheetCopy.textContent =
    'Enter the full booking ID from your QR pass and the mobile number used for booking.';
sheet?.querySelectorAll('p').forEach((p) => {
  if (p.textContent.includes('football, padel')) p.remove();
});
if (verify) verify.textContent = 'Open Booking';
const error = document.createElement('p');
error.className = 'stitch-scan-error';
error.setAttribute('role', 'alert');
verify?.before(error);
const torchButton = main.querySelector('#torch-btn');
const helpButton = main.querySelector('#help-toggle');
const helpText = document.createElement('p');
helpText.className = 'stitch-scan-status';
helpText.hidden = true;
helpText.textContent =
  'Allow camera access to scan a QR pass. You can also enter the full booking ID and mobile number manually.';
main.append(helpText);

function bookingId(value) {
  try {
    return JSON.parse(value).bookingId || value;
  } catch {
    return value;
  }
}
function openSheet(value = '') {
  if (!sheet) return;
  code.value = bookingId(value).trim();
  sheet.classList.remove('hidden');
  code.focus();
}
main.querySelector('#manual-code-btn')?.addEventListener('click', () => openSheet());
main
  .querySelector('#close-modal-btn')
  ?.addEventListener('click', () => sheet.classList.add('hidden'));
main.querySelector('header button')?.addEventListener('click', () => {
  location.href = '/';
});
helpButton?.addEventListener('click', () => {
  helpText.hidden = !helpText.hidden;
});
main.querySelector('footer button:last-child')?.addEventListener('click', () => {
  helpText.hidden = false;
});
verify?.addEventListener('click', async () => {
  verify.disabled = true;
  error.textContent = '';
  try {
    const receipt = await findBooking(bookingId(code.value.trim()), phone.value.replace(/\D/g, ''));
    saveReceipt(receipt);
    navigate('booking-confirmed');
  } catch (cause) {
    error.textContent = cause.message;
    verify.disabled = false;
  }
});

let stream;
let detector;
torchButton?.addEventListener('click', async () => {
  const track = stream?.getVideoTracks()[0];
  if (!track?.getCapabilities?.().torch) {
    helpText.hidden = false;
    helpText.textContent = 'Flashlight control is unavailable on this device.';
    return;
  }
  const torch = !track.getSettings().torch;
  await track.applyConstraints({ advanced: [{ torch }] });
  torchButton.setAttribute('aria-pressed', String(torch));
});
const imageInput = document.createElement('input');
imageInput.type = 'file';
imageInput.accept = 'image/*';
imageInput.hidden = true;
document.body.append(imageInput);
const imageButton = [...main.querySelectorAll('button')].find((button) =>
  button.textContent.includes('photo_library'),
);
imageButton?.addEventListener('click', () => imageInput.click());
imageInput.addEventListener('change', async () => {
  if (!imageInput.files?.[0]) return;
  if (!detector) {
    helpText.hidden = false;
    helpText.textContent = 'Image scanning is unavailable here. Enter the booking ID instead.';
    return;
  }
  try {
    const bitmap = await createImageBitmap(imageInput.files[0]);
    const found = await detector.detect(bitmap);
    bitmap.close();
    if (found.length) openSheet(found[0].rawValue);
    else {
      helpText.hidden = false;
      helpText.textContent = 'No QR code was found in that image.';
    }
  } catch {
    helpText.hidden = false;
    helpText.textContent = 'That image could not be scanned. Enter the booking ID instead.';
  }
});
async function startCamera() {
  const status = document.createElement('p');
  status.className = 'stitch-scan-status';
  status.setAttribute('role', 'status');
  frame?.after(status);
  if (!window.BarcodeDetector) {
    status.textContent = 'QR scanning is unavailable here. Enter your booking ID instead.';
    return;
  }
  detector = new BarcodeDetector({ formats: ['qr_code'] });
  if (!navigator.mediaDevices?.getUserMedia) {
    status.textContent = 'Camera scanning is unavailable here. Use an image or enter your booking ID.';
    return;
  }
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'environment' },
      audio: false,
    });
    video.srcObject = stream;
    const interval = setInterval(async () => {
      if (video.readyState < 2 || !sheet?.classList.contains('hidden')) return;
      try {
        const found = await detector.detect(video);
        if (found.length) {
          clearInterval(interval);
          stream.getTracks().forEach((track) => track.stop());
          openSheet(found[0].rawValue);
        }
      } catch {
        /* Read the next frame. */
      }
    }, 350);
    window.addEventListener(
      'pagehide',
      () => {
        clearInterval(interval);
        stream?.getTracks().forEach((track) => track.stop());
      },
      { once: true },
    );
  } catch {
    status.textContent = 'Camera access was denied. Enter your booking ID instead.';
  }
}
startCamera();
