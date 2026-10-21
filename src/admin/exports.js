import { received } from './finance.js';
import { db, rows, result, save } from '../services/supabase.js';
import { currentAccess, layout } from './context.js';
import { btn, card, empty, esc, field, indiaToday, message, select } from './ui.js';
import { addDays } from '../lib/booking.js';
export async function exportPage() {
  const history = await rows('exports', (q) => q.order('created_at', { ascending: false }));
  layout(
    'Export Data',
    'Download your business records.',
    `<form id="export-form">${card('Generate export', select('Data', 'type', 'bookings', ['bookings', 'revenue', 'customers', 'staff_logs', 'qr_scans']) + select('Format', 'format', 'csv', ['csv', 'xlsx', 'pdf']) + field('From', 'from', new URLSearchParams(location.search).get('from')||addDays(indiaToday(), -30), 'date', 'required') + field('To', 'to', new URLSearchParams(location.search).get('to')||indiaToday(), 'date', 'required') + '<label><input type="checkbox" name="summary" checked> Include summary</label><br><label><input type="checkbox" name="raw" checked> Include raw data</label><button class="a-btn primary" type="submit">Generate file</button>')}</form>${card('Export history', history.map((h) => `<div class="a-row"><div><b>${esc(h.export_type)} · ${h.format.toUpperCase()}</b><p>${h.from_date} – ${h.to_date} · ${h.status}</p></div>${h.storage_path ? btn('Download', 'download:' + h.id) : ''}</div>`).join('') || empty())}`,
    'more',
  );
  const download = (blob, name) => {
    const url = URL.createObjectURL(blob),
      a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  };
  history.forEach((h) =>
    document
      .querySelector(`[data-action="download:${h.id}"]`)
      ?.addEventListener('click', async () => {
        try {
          download(
            await result(db.storage.from('exports').download(h.storage_path)),
            h.storage_path.split('/').at(-1),
          );
        } catch (e) {
          message(e.message, true);
        }
      }),
  );
  document.querySelector('#export-form').onsubmit = async (e) => {
    e.preventDefault();
    const button = e.submitter;
    button.disabled = true;
    let record;
    try {
      const v = Object.fromEntries(new FormData(e.target));
      if (v.from > v.to) throw new Error('Choose a valid date range');
      if (!v.summary && !v.raw) throw new Error('Select summary or raw data');
      const table = {
        bookings: 'bookings',
        revenue: 'payments',
        customers: 'profiles',
        staff_logs: 'staff_logs',
        qr_scans: 'qr_scans',
      }[v.type];
      let data = await rows(table, (q) =>
        q
          .gte(table === 'bookings' ? 'booking_date' : table==='payments'?'paid_at':'created_at', v.from+(table==='bookings'?'':'T00:00:00+05:30'))
          .lte(
            table === 'bookings' ? 'booking_date' : table==='payments'?'paid_at':'created_at',
            v.to + (table === 'bookings' ? '' : 'T23:59:59.999+05:30'),
          ),
      );
      if (v.type === 'customers') data = data.filter((p) => p.role === 'customer');
      const selected = data.map((r) =>
        Object.fromEntries(
          Object.entries(r)
            .filter(([k]) => !['user_id', 'created_by', 'avatar_url'].includes(k))
            .map(([k, val]) => [k, typeof val === 'object' ? JSON.stringify(val) : (val ?? '')]),
        ),
      );
      const summary = [
        { metric: 'Records', value: selected.length },
        { metric: 'Period', value: v.from + ' to ' + v.to },
      ];
      if (v.type === 'revenue')
        summary.push({
          metric: 'Amount',
          value: received(data),
        });
      [record] = await save('exports', {
        export_type: v.type,
        format: v.format,
        from_date: v.from,
        to_date: v.to,
      });
      const safe = (x) => {
        const t = String(x ?? '');
        return /^[=+\-@\t\r]/.test(t) ? "'" + t : t;
      };
      let blob;
      if (v.format === 'csv') {
        const csv = (rows) =>
          [Object.keys(rows[0] || {}), ...rows.map(Object.values)]
            .map((row) => row.map((x) => '"' + safe(x).replaceAll('"', '""') + '"').join(','))
            .join('\r\n');
        blob = new Blob(
          ['\ufeff', v.summary ? csv(summary) + '\r\n\r\n' : '', v.raw ? csv(selected) : ''],
          { type: 'text/csv' },
        );
      }
      if (v.format === 'xlsx') {
        const ExcelJS = (await import('exceljs')).default;
        const workbook = new ExcelJS.Workbook();
        for (const [name, records] of [
          ['Summary', v.summary ? summary : null],
          ['Data', v.raw ? selected : null],
        ])
          if (records) {
            const sheet = workbook.addWorksheet(name);
            sheet.columns = Object.keys(records[0] || {}).map((key) => ({
              header: key,
              key,
              width: 24,
            }));
            records.forEach((r) => sheet.addRow(r));
            sheet.getRow(1).font = { bold: true };
          }
        blob = new Blob([await workbook.xlsx.writeBuffer()], {
          type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        });
      }
      if (v.format === 'pdf') {
        const { jsPDF } = await import('jspdf');
        const pdf = new jsPDF();
        let y = 18;
        pdf.setFontSize(16);
        pdf.text('The Turf - ' + v.type, 14, y);
        y += 12;
        pdf.setFontSize(9);
        for (const line of [
          ...(v.summary ? summary.map((s) => s.metric + ': ' + s.value) : []),
          ...(v.raw
            ? selected.map((r) =>
                Object.entries(r)
                  .map(([k, v]) => k + ': ' + v)
                  .join(' | '),
              )
            : []),
        ]) {
          for (const text of pdf.splitTextToSize(String(line).replaceAll('₹', 'INR '), 180)) {
            if (y > 280) {
              pdf.addPage();
              y = 15;
            }
            pdf.text(text, 14, y);
            y += 5;
          }
          y += 3;
        }
        blob = pdf.output('blob');
      }
      const name = 'turf-' + v.type + '-' + record.id + '.' + v.format,
        path = currentAccess.profile.id + '/' + name;
      await result(db.storage.from('exports').upload(path, blob, { contentType: blob.type }));
      await save('exports', { ...record, status: 'completed', storage_path: path });
      download(blob, name);
      message('Export generated and saved.');
    } catch (err) {
      if (record) await save('exports', { ...record, status: 'failed' });
      message(err.message, true);
    } finally {
      button.disabled = false;
    }
  };
}
