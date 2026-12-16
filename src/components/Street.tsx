/**
 * PLAZA LOCAL / DJPOS
 * © 2026 Juan Manuel Franco Rodríguez. Todos los derechos reservados.
 * Software de uso propietario y registrado. Prohibida su reproducción,
 * distribución o modificación sin autorización expresa del autor.
 */
/** Ilustración del héroe: calle de locales con toldos a la orilla del río. */
export function Street() {
  return (
<svg className="street" viewBox="0 0 600 330" role="img" aria-label="Calle de locales comerciales con toldos de colores a la orilla del río">
  <defs>
   <pattern id="stripeA" width="24" height="10" patternUnits="userSpaceOnUse"><rect width="12" height="10" fill="#ff5a3c"/><rect x="12" width="12" height="10" fill="#fff"/></pattern>
   <pattern id="stripeB" width="24" height="10" patternUnits="userSpaceOnUse"><rect width="12" height="10" fill="#0b3d5c"/><rect x="12" width="12" height="10" fill="#fff"/></pattern>
   <pattern id="stripeC" width="24" height="10" patternUnits="userSpaceOnUse"><rect width="12" height="10" fill="#1f9d55"/><rect x="12" width="12" height="10" fill="#fff"/></pattern>
   <linearGradient id="riv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2a7ea8"/><stop offset="1" stopColor="#0b3d5c"/></linearGradient>
   <linearGradient id="win" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#cfeaf6"/><stop offset="1" stopColor="#8cc3dc"/></linearGradient>
  </defs>
  <circle cx="500" cy="70" r="46" fill="#fff" opacity=".35"/><circle cx="500" cy="70" r="30" fill="#fff" opacity=".55"/>
  <g>
   <rect x="20" y="110" width="130" height="170" fill="#f4e9d8"/><rect x="20" y="110" width="130" height="10" fill="#e3d3bb"/>
   <path d="M14 150h142l-10 26H24z" fill="url(#stripeA)"/><rect x="34" y="190" width="56" height="54" rx="3" fill="url(#win)"/><rect x="100" y="190" width="36" height="90" fill="#0b3d5c"/>
   <rect x="34" y="124" width="100" height="20" rx="3" fill="#ff5a3c"/>
  </g>
  <g>
   <rect x="160" y="80" width="140" height="200" fill="#fff"/><rect x="160" y="80" width="140" height="10" fill="#e8ecee"/>
   <path d="M154 150h152l-10 26H164z" fill="url(#stripeB)"/><rect x="174" y="190" width="70" height="54" rx="3" fill="url(#win)"/><rect x="254" y="190" width="34" height="90" fill="#ff5a3c"/>
   <rect x="176" y="98" width="108" height="40" rx="3" fill="#0b3d5c"/><rect x="190" y="112" width="80" height="12" rx="6" fill="#ffc727"/>
  </g>
  <g>
   <rect x="310" y="120" width="120" height="160" fill="#dbeef2"/><rect x="310" y="120" width="120" height="10" fill="#c4dfe6"/>
   <path d="M304 160h132l-10 26H314z" fill="url(#stripeC)"/><rect x="322" y="198" width="52" height="46" rx="3" fill="url(#win)"/><rect x="384" y="198" width="34" height="82" fill="#0b3d5c"/>
   <rect x="322" y="134" width="96" height="18" rx="3" fill="#1f9d55"/>
  </g>
  <g>
   <rect x="440" y="140" width="140" height="140" fill="#fff4d6"/><rect x="440" y="140" width="140" height="10" fill="#f1e2b6"/>
   <path d="M434 176h152l-10 24H444z" fill="url(#stripeA)"/><rect x="454" y="212" width="70" height="40" rx="3" fill="url(#win)"/><rect x="534" y="212" width="34" height="68" fill="#ff5a3c"/>
  </g>
  <rect x="0" y="280" width="600" height="12" fill="#c9c2b6"/>
  <rect x="0" y="292" width="600" height="38" fill="url(#riv)"/>
  <path d="M30 306h60M150 316h80M300 304h50M420 318h90M520 306h50" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".5"/>
 </svg>
  );
}
