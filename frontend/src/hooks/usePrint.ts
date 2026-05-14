// src/hooks/usePrint.ts
import { useCallback } from 'react';

type PrintOptions = {
  documentTitle?: string;
  styles?: string;
  onBeforePrint?: () => void;
  onAfterPrint?: () => void;
};

export function usePrintElement(options: PrintOptions = {}) {
  const {
    documentTitle = 'Print',
    styles = '',
    onBeforePrint,
    onAfterPrint,
  } = options;

  const printElement = useCallback((element: HTMLElement | null) => {
    if (!element) return;

    const pageStyles = Array.from(document.styleSheets)
      .flatMap((sheet) => {
        try {
          return Array.from(sheet.cssRules).map((rule) => rule.cssText);
        } catch {
          return [];
        }
      })
      .join('\n');

    const printWindow = window.open('', '_blank', 'width=800,height=600');
    if (!printWindow) return;

    onBeforePrint?.();

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>${documentTitle}</title>
          <style>
            ${pageStyles}
            ${styles}
            body { margin: 0; padding: 16px; background: white; color: black; }
            @media print {
              body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
            }
          </style>
        </head>
        <body>${element.innerHTML}</body>
      </html>
    `);

    printWindow.document.close();

    printWindow.onload = () => {
      printWindow.focus();
      printWindow.print();
      printWindow.close();
      onAfterPrint?.();
    };
  }, [documentTitle, styles, onBeforePrint, onAfterPrint]);

  return { printElement };
}