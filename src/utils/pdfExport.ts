import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

export async function downloadInvoicePdf(
  element: HTMLElement,
  clientName: string,
  reference: string
): Promise<void> {
  const canvas = await html2canvas(element, {
    scale: 2,
    useCORS: true,
    backgroundColor: '#ffffff',
    windowWidth: 900,
  });

  const imgData = canvas.toDataURL('image/png');
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidthMm = 210;
  const pageHeightMm = 297;
  const marginX = 10;
  const marginY = 10;
  const maxContentWidth = pageWidthMm - marginX * 2;
  const maxContentHeight = pageHeightMm - marginY * 2;

  const imgAspect = canvas.height / canvas.width;
  let renderWidth = maxContentWidth;
  let renderHeight = renderWidth * imgAspect;

  // Ensure it always fits on a single A4 sheet
  if (renderHeight > maxContentHeight) {
    renderHeight = maxContentHeight;
    renderWidth = renderHeight / imgAspect;
  }

  const offsetX = (pageWidthMm - renderWidth) / 2;

  pdf.addImage(imgData, 'PNG', offsetX, marginY, renderWidth, renderHeight);

  const cleanClient = clientName.trim().replace(/[^a-zA-Z0-9 _-]/g, '');
  const filename = cleanClient
    ? `CPL Quote - ${cleanClient}.pdf`
    : `CPL Quote - ${reference}.pdf`;

  pdf.save(filename);
}
