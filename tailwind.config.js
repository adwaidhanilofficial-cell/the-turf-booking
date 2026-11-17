import forms from '@tailwindcss/forms';
import containerQueries from '@tailwindcss/container-queries';
export default {
  content: ['./design/original-pages/{02,03,04}-*.html', './design/stitch/*.html', './design/stitch-export/stitch_turf_booking_app_ui/{turf_customer_qr_scanner_check_in,turf_admin_media_gallery_pending_uploads,turf_admin_approved_media_refined,turf_admin_rejected_media_refined,turf_admin_review_media_refined,turf_admin_reject_media_refined_sheet,turf_admin_media_approved_sparse_reference,turf_admin_homepage_hero_updated_sparse_reference,turf_admin_approved_media_details_refined,turf_admin_manage_approved_media_adjusted_sheet,turf_admin_set_placement_exact_geometry}/code.html', './src/**/*.js'],
  theme: {
    extend: {
      fontFamily: { sans: ['"Plus Jakarta Sans"', 'sans-serif'] },
      colors: {
        brand: {
          DEFAULT: '#054734',
          dark: '#031c15',
          forest: '#054734',
          accent: '#00DFA2',
          pill: '#E6F4EA',
          pillText: '#065F46',
        },
        turf: { mint: '#00E676', bgDark: '#04140e', panelDark: '#081612' },
      },
    },
  },
  plugins: [forms, containerQueries],
};
