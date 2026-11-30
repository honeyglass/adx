export const PDF_LIMITS = {
  pdfSeconds: 120, // one run of LibreOffice; its first run on a system takes longest
  pdfBytes: 20_000_000, // the largest PDF oriko reads back; a CV has a few hundred kilobytes
} as const;
