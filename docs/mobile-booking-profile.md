# Mobile booking and customer flow

Updated 17 October 2026. The two latest pasted briefs govern this change. The second brief takes precedence for Customer Profile: black surfaces, individual white cards, and **Overview / Bookings / Payments / Notes**. The six-panel booking/payment composite remains the visual reference for the other states. No new dashboard sections or desktop layout were added.

## Implemented

- Mobile booking list, unpaid/paid details, Mark Payment dialog, confirmation, and shared customer profile. Detail and customer screens use focused back navigation; the booking list keeps the elevated scanner navigation and Money label.
- The sample reservation is consistently Akhil, TRF1235, 7–8 AM, ₹500. Its initial payment history is empty. A full sample payment changes list counts from 4 paid / 2 unpaid to 5 paid / 1 unpaid.
- Receipt form supports UPI, Cash, partial amounts, notes, and optional receiver/reference/verification details. It waits for a returned payment record. Failed saves stay in the form. A stable request ID supports safe retries, and the submit button is disabled in flight.
- Confirmation returns to the originating booking list or customer Bookings tab. View Booking Details opens the same updated reservation. Filters and saved scroll positions are carried in navigation state.
- Customer identity uses `bookings.user_id`, never a name match. The profile separates booking status from payment status. Upcoming reservations default to nearest-first order and expand the nearest reservation. Notes, tags, edit, cancellation and block/unblock use the existing data adapter.
- Time progress uses India-time booking timestamps, clamps to 0–100%, and refreshes every 30 seconds. Paying changes its colour, not elapsed time. Historical sample reservations correctly show **Ended** when opened after their date.
- Existing Inter typography and brand tokens `--a-green` / `--td-green` are reused. The profile background is `#030808`; white content cards remain separate. No directions, maps, fake phone status bars or decorative profile gradients were added.

## Preview and data boundaries

Preview URLs contain `preview=1`. Changes are isolated in browser session storage and survive reloads in that tab. They are explicitly labelled **Simulation** and do not write to Supabase. The new sample state uses version 2 keys so older demonstration transactions do not change its starting state.

Live routes use the existing Supabase authentication, RLS and RPC adapters. The required migration is `supabase/migrations/20261010194535_connected_admin_operations.sql`. It implements the ledger, verification, booking operations and customer helpers. It has been exercised against an isolated PGlite database. It was **not applied to the hosted database in this continuation**: both the migration-list and read-only capability check timed out on 17 October. No real customer payments or bookings were changed for testing.

The separately described original profile screenshots/generated dark mockup were not supplied with the latest two text attachments. Profile fidelity was checked against their explicit layout specification and the available earlier references; exact pixel equivalence to unavailable images is not claimed.

## Interaction inventory

| Surface        | Controls                                          | Result / persistence                                         | Failure handling                                 |
| -------------- | ------------------------------------------------- | ------------------------------------------------------------ | ------------------------------------------------ |
| Booking list   | Search, dates, List/Calendar/Day, payment filters | Existing shared booking controller; selection remains in URL | Existing loading/empty/error states              |
| Booking list   | Booking body or chevron                           | Same booking detail by ID                                    | Missing/unauthorized record state                |
| Booking list   | Add / Block                                       | Existing validated reservation and maintenance forms         | Server conflict/permission errors                |
| Details        | Back, Edit, overflow                              | Return context; existing editor; secondary actions           | Permission checks and confirmations              |
| Details        | Name/avatar, Call, WhatsApp                       | Customer ID profile; explicit external contact link          | Missing phone omits contact action               |
| Details        | Add Payment                                       | Shared receipt dialog                                        | Missing migration or no-balance state            |
| Details        | Cancel                                            | Reason and confirmation; reservation RPC                     | No release before successful save                |
| Details        | Payment history record                            | Payment detail and authorized audit actions                  | Server/RLS errors remain visible                 |
| Payment dialog | UPI/Cash, amount, notes, extra receipt fields     | One idempotent ledger operation                              | Validation, disabled submission, returned errors |
| Payment dialog | Close/Escape                                      | Dismiss without saving                                       | Close also works with invalid empty amount       |
| Confirmation   | View Booking Details / Done                       | Updated detail / originating list or customer tab            | No success state without a saved receipt         |
| Profile        | Four tabs and keyboard arrows                     | Distinct tab content, URL context                            | No duplicated full history in Overview           |
| Profile        | Booking filters, expand, Details, Payment, Cancel | Only this customer's bookings; same shared workflows         | Empty filters and server errors                  |
| Profile        | Edit, Call, WhatsApp, Message, More               | Profile RPC and explicit contact links; management menu      | No fabricated communications                     |
| Notes          | Add, edit/delete overflow, tags                   | Customer notes and tags                                      | Validation and destructive confirmation          |
| Notes          | Block/Unblock                                     | Customer access rule; prior bookings retained                | Confirmation, server authorization               |

## Verification evidence

- `docs/verification/mobile-unit-tests.log`: unit/model and isolated database results.
- `docs/verification/mobile-flow-e2e.log`: focused desktop/mobile workflow checks.
- `docs/verification/mobile-regression.log`: broader admin/customer/exports regression checks.
- `docs/verification/mobile-build.log`: production build result.
- `docs/verification/mobile-flow/`: real browser captures for six booking/payment states and all four profile tabs. Screenshots use a fixed test clock at 29 September 2026, 7:32 AM India time to verify the reference's elapsed-time state; the running app uses its actual clock.

Tests cover 360, 375, 390, 393, 414, 430 and 900px viewports, including the centred narrow layout on wider screens. Live provider authentication, SMS/email verification and hosted mutation tests remain unverified while Supabase is unreachable.
