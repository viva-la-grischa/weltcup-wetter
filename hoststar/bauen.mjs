// Baut die fertige Seite, gemeinsam für packen.mjs und den Rechner im Browser
import { seite } from './seite.mjs';
import { pdfHtml } from './pdf.mjs';
import { normal } from './fenster.mjs';
export const bauen = (X, D, rechner) => seite(X, D.kopf, { rechner, standard: normal(D.rennen), druck: pdfHtml(X, D.kopf, D.css).replace('</body>', '<script>addEventListener("load",()=>setTimeout(()=>print(),300))</script></body>') });
