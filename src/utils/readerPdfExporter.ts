import type { ReaderReport } from '../reports/readerReport.ts';
import { readerDocumentPages } from '../components/ReaderJathakamDocument.tsx';

export async function exportReaderPdf(container: HTMLElement, report: ReaderReport, progress: (page: number, total: number) => void, signal: AbortSignal) {
  const [{ jsPDF }, { default: html2canvas }, { sanitizeCloneForHtml2Canvas }] = await Promise.all([import('jspdf'), import('html2canvas'), import('./pdfBookExporter.ts')]);
  await document.fonts.ready; signal.throwIfAborted();
  const pages = Array.from(container.querySelectorAll<HTMLElement>('[data-reader-page]'));
  if (pages.length !== readerDocumentPages(report).length) throw new Error(report.lang === 'te' ? 'PDF పుటలు సిద్ధం కాలేదు. మళ్లీ ప్రయత్నించండి.' : 'The report pages are incomplete. Please retry.');
  const pdf = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
  pdf.setProperties({ title: 'Jyothishyam - Complete Horoscope', author: 'Jyothishyam' });
  for (let i = 0; i < pages.length; i++) {
    signal.throwIfAborted();
    if (!pages[i].isConnected) throw new Error('The report changed during export.');
    progress(i + 1, pages.length);
    const canvas = await html2canvas(pages[i], { backgroundColor: '#fffcf7', scale: 2, useCORS: false, logging: false, windowWidth: 1200, onclone: (doc, page) => sanitizeCloneForHtml2Canvas(doc, page, '#fffcf7') });
    signal.throwIfAborted();
    // Never shrink an unexpectedly long page into unreadably small text.
    if (canvas.height / canvas.width > 1.47) { canvas.width = 1; canvas.height = 1; throw new Error(report.lang === 'te' ? 'ఒక పుటలో విషయం ఎక్కువైంది. చదవలేని చిన్న అక్షరాలతో PDF ఇవ్వకుండా ఆపాం. తెరపై పూర్తి జాతకం చదవవచ్చు.' : 'A page is too long. Export stopped rather than shrink the text unreadably; the complete report remains on screen.'); }
    if (i) pdf.addPage('a4', 'portrait');
    const width = 198; const height = canvas.height / canvas.width * width;
    pdf.addImage(canvas.toDataURL('image/jpeg', 0.96), 'JPEG', 6, (297 - height) / 2, width, height, undefined, 'FAST');
    canvas.width = 1; canvas.height = 1;
  }
  signal.throwIfAborted();
  pdf.save(`jyothishyam-complete-${report.asOf}-${report.lang}.pdf`);
}
