import type { PremiumConsultation } from '../premium/consultationEngine.ts';
import { CONSULTATION_PAGE_TITLES, CONSULTATION_PDF_PAGES } from '../components/PremiumConsultationDocument.tsx';

export async function exportPremiumConsultationPdf(
  container: HTMLElement,
  report: PremiumConsultation,
  onProgress: (page: number, total: number) => void,
  signal?: AbortSignal,
  scale: 2 | 3 = 2,
): Promise<void> {
  const [{ jsPDF }, { default: html2canvas }, { sanitizeCloneForHtml2Canvas }] = await Promise.all([
    import('jspdf'), import('html2canvas'), import('./pdfBookExporter.ts'),
  ]);
  await document.fonts.ready;
  signal?.throwIfAborted();
  const pages = Array.from(container.querySelectorAll<HTMLElement>('[data-premium-page]'));
  if (pages.length !== CONSULTATION_PDF_PAGES) throw new Error('Consultation pages are incomplete. Please regenerate the report.');
  const pdf = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
  pdf.setProperties({ title: 'Jyothishyam - Premium Consultation', subject: `Consultation snapshot ${report.asOf}`, creator: 'Jyothishyam', author: 'Jyothishyam' });
  for (let i = 0; i < pages.length; i++) {
    signal?.throwIfAborted();
    if (!pages[i].isConnected) throw new Error('The consultation changed during export.');
    onProgress(i + 1, pages.length);
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
    const canvas = await html2canvas(pages[i], {
      backgroundColor: '#fffcf5', scale, useCORS: false, logging: false, windowWidth: 1200,
      onclone: (doc, page) => sanitizeCloneForHtml2Canvas(doc, page, '#fffcf5'),
    });
    signal?.throwIfAborted();
    if (canvas.width <= 0 || canvas.height <= 0) throw new Error('Unable to render the consultation page.');
    if (i) pdf.addPage('a4', 'portrait');
    const ratio = Math.min(198 / canvas.width, 285 / canvas.height);
    const width = canvas.width * ratio;
    const height = canvas.height * ratio;
    pdf.addImage(canvas.toDataURL('image/jpeg', 0.96), 'JPEG', (210 - width) / 2, 6, width, height, undefined, 'FAST');
    pdf.outline?.add(null, CONSULTATION_PAGE_TITLES[i], { pageNumber: i + 1 });
    // Release the large bitmap before rendering the next page.
    canvas.width = 1; canvas.height = 1;
  }
  signal?.throwIfAborted();
  pdf.save(`jyothishyam-consultation-${report.asOf}-${report.lang}.pdf`);
}
