// Genera assets/header-light.svg y assets/header-dark.svg.
// Los textos se convierten a trazados para que se vean igual en cualquier equipo.
//
// Uso:
//   cd assets/src && npm install && npm run build
//
// Para cambiar textos o colores, edita CONTENT y THEMES y vuelve a ejecutarlo.

import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import opentype from 'opentype.js';

const require = createRequire(import.meta.url);
const font = (pkg, file) =>
  opentype.parse(fs.readFileSync(require.resolve(`${pkg}/files/${file}`)).buffer);

const F = {
  sans400: font('@fontsource/inter', 'inter-latin-400-normal.woff'),
  sans600: font('@fontsource/inter', 'inter-latin-600-normal.woff'),
  mono400: font('@fontsource/jetbrains-mono', 'jetbrains-mono-latin-400-normal.woff'),
  mono500: font('@fontsource/jetbrains-mono', 'jetbrains-mono-latin-500-normal.woff'),
};

const CONTENT = {
  eyebrow: 'DCESARSANCHEZ / PORTFOLIO',
  name: 'Cesar Sanchez',
  role: 'Desarrollo web full-stack, Rust y aplicaciones de escritorio',
  meta: ['2.º DAW · 2026–2027', 'Madrid, España', 'En formación'],
};

const THEMES = {
  light: { bg: '#FAFAF9', border: '#E7E5E4', text: '#1C1917', muted: '#78716C', faint: '#D6D3D1', accent: '#E8590C' },
  dark:  { bg: '#0F0F10', border: '#27272A', text: '#F5F5F4', muted: '#A1A1AA', faint: '#2E2E33', accent: '#FF7A3D' },
};

const W = 1200, H = 340;

// Texto -> trazado. letterSpacing en unidades de em.
function text(f, str, x, y, size, fill, letterSpacing = 0) {
  let d = '', cx = x;
  const glyphs = f.stringToGlyphs(str);
  glyphs.forEach((g, i) => {
    d += g.getPath(cx, y, size).toPathData(2);
    let adv = g.advanceWidth * (size / f.unitsPerEm);
    if (i < glyphs.length - 1) adv += f.getKerningValue(g, glyphs[i + 1]) * (size / f.unitsPerEm);
    cx += adv + letterSpacing * size;
  });
  return { svg: `<path fill="${fill}" d="${d}"/>`, width: cx - x - letterSpacing * size };
}

function build(t) {
  const out = [];
  const pad = 72;

  // Marco
  out.push(`<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="14" fill="${t.bg}" stroke="${t.border}"/>`);

  // Motivo: rejilla de puntos a la derecha, con un bloque de acento (un cursor).
  const gx0 = 886, gy0 = 70, step = 22, cols = 12, rows = 8;
  const lines = [[0, 7], [1, 4], [1, 6], [2, 3], [1, 5], [0, 3]];
  const covered = (r, c) => {
    const i = r - 1;
    if (i < 0 || i >= lines.length) return false;
    const [indent, len] = lines[i];
    return c >= indent && c < indent + len + (i === lines.length - 1 ? 1 : 0);
  };
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (covered(r, c)) continue;
      const x = gx0 + c * step, y = gy0 + r * step;
      out.push(`<circle cx="${x}" cy="${y}" r="1.6" fill="${t.faint}"/>`);
    }
  }
  // Líneas de "código" abstractas
  lines.slice(0, -1).forEach(([indent, len], i) => {
    const x = gx0 + indent * step - 4, y = gy0 + (i + 1) * step - 3;
    out.push(`<rect x="${x}" y="${y}" width="${len * step - 6}" height="6" rx="3" fill="${t.muted}" opacity="0.35"/>`);
  });
  const cy = gy0 + 6 * step - 3;
  out.push(`<rect x="${gx0 + 0 * step - 4}" y="${cy}" width="${3 * step - 6}" height="6" rx="3" fill="${t.muted}" opacity="0.35"/>`);
  out.push(`<rect x="${gx0 + 3 * step - 4}" y="${cy - 9}" width="10" height="24" rx="1.5" fill="${t.accent}"/>`);

  // Etiqueta superior
  out.push(`<rect x="${pad}" y="66" width="8" height="8" rx="1" fill="${t.accent}"/>`);
  out.push(text(F.mono500, CONTENT.eyebrow, pad + 20, 75, 13, t.muted, 0.12).svg);

  // Nombre
  out.push(text(F.sans600, CONTENT.name, pad - 3, 168, 76, t.text, -0.035).svg);

  // Rol
  out.push(text(F.sans400, CONTENT.role, pad, 212, 24, t.muted, -0.01).svg);

  // Separador
  out.push(`<rect x="${pad}" y="252" width="${W - pad * 2}" height="1" fill="${t.border}"/>`);

  // Meta
  let mx = pad;
  CONTENT.meta.forEach((m, i) => {
    if (i > 0) {
      out.push(`<rect x="${mx + 14}" y="281" width="4" height="4" rx="2" fill="${t.faint}"/>`);
      mx += 32;
    }
    const r = text(F.mono400, m, mx, 289, 14, t.muted, 0.02);
    out.push(r.svg);
    mx += r.width;
  });

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${CONTENT.name} — ${CONTENT.role}">
<title>${CONTENT.name} — ${CONTENT.role}</title>
${out.join('\n')}
</svg>
`;
}

const outDir = path.resolve(process.argv[2] || '.', 'assets');
fs.mkdirSync(outDir, { recursive: true });
for (const [name, t] of Object.entries(THEMES)) {
  fs.writeFileSync(path.join(outDir, `header-${name}.svg`), build(t));
  console.log('ok', path.join(outDir, `header-${name}.svg`));
}
