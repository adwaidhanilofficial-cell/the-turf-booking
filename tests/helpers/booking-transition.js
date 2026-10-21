// Record the short-lived success state in the page itself. Multiple browser
// round trips can otherwise outlast the animation on a busy test machine.
export async function captureBookingSuccess(page) {
  await page.addInitScript(() => {
    const observer = new MutationObserver(() => {
      const layer = document.querySelector('.booking-success');
      if (!layer) return;
      const box = layer.getBoundingClientRect();
      sessionStorage.setItem(
        'test.booking-success',
        JSON.stringify({
          title: layer.querySelector('h1').textContent,
          stepsComplete: [...document.querySelectorAll('.booking-step')].every((step) =>
            step.classList.contains('is-complete'),
          ),
          noProgressbar: !document.querySelector('[role="progressbar"], .checking-meter'),
          position: getComputedStyle(layer).position,
          fullViewport: box.width === innerWidth && box.height === innerHeight,
        }),
      );
      observer.disconnect();
    });
    observer.observe(document, { childList: true, subtree: true });
  });
}

export const bookingSuccess = (page) =>
  page.evaluate(() => JSON.parse(sessionStorage.getItem('test.booking-success')));
