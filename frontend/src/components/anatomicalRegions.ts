export const SVG_CENTER_X = 130;
export const SVG_VIEW_BOX = '0 0 260 440';

export interface MuscleRegionDef {
  slug: string;
  label: string;
  /** Anatomical muscle belly paths (may include multiple heads or left/right pairs). */
  paths: string[];
  /** Optional subtle internal definition lines for clean athletic muscle separation. */
  detailLines?: string[];
}

interface PathSegment {
  cmd: 'M' | 'L' | 'C';
  nums: number[];
}

const roundCoord = (n: number): number => Math.round(n * 100) / 100;
const mirrorX = (x: number, cx = SVG_CENTER_X): number => roundCoord(2 * cx - x);

/**
 * Mirrors an SVG path horizontally around `cx`.
 * Expects paths using absolute `M`, `L`, `Q`, `C`, `Z` commands with `(x, y)` pairs.
 */
export function mirrorPathX(d: string, cx = SVG_CENTER_X): string {
  const tokens = d.match(/[MLQCZ]|-?\d*\.?\d+/g);
  if (!tokens) return d;

  const out: string[] = [];
  let i = 0;
  while (i < tokens.length) {
    const token = tokens[i];
    if (/^[MLQCZ]$/.test(token)) {
      out.push(token);
      i += 1;
      continue;
    }
    const x = Number(token);
    const y = Number(tokens[i + 1]);
    out.push(`${mirrorX(x, cx)} ${y}`);
    i += 2;
  }
  return out.join(' ');
}

function pairedPaths(leftPaths: string[]): string[] {
  return [...leftPaths, ...leftPaths.map((p) => mirrorPathX(p))];
}

function pairedLines(leftLines: string[]): string[] {
  return [...leftLines, ...leftLines.map((l) => mirrorPathX(l))];
}

/**
 * Builds a watertight, 100% symmetric closed SVG path from a half-contour
 * starting and ending on `x = cx` using `M`, `L`, and `C` commands.
 */
function buildSymmetricClosedPath(leftHalfPath: string, cx = SVG_CENTER_X): string {
  const tokens = leftHalfPath.match(/[MLC]|-?\d*\.?\d+/g) ?? [];
  const segments: PathSegment[] = [];

  let i = 0;
  while (i < tokens.length) {
    const cmd = tokens[i] as PathSegment['cmd'];
    const argCount = cmd === 'C' ? 6 : 2;
    const nums = tokens.slice(i + 1, i + 1 + argCount).map(Number);
    segments.push({ cmd, nums });
    i += 1 + argCount;
  }

  const endPoint = (seg: PathSegment): [number, number] =>
    seg.cmd === 'C' ? [seg.nums[4], seg.nums[5]] : [seg.nums[0], seg.nums[1]];

  const reversedRight: string[] = [];
  for (let idx = segments.length - 1; idx >= 1; idx -= 1) {
    const seg = segments[idx];
    const [prevX, prevY] = endPoint(segments[idx - 1]);
    if (seg.cmd === 'C') {
      const [x1, y1, x2, y2] = seg.nums;
      reversedRight.push(
        `C ${mirrorX(x2, cx)} ${y2} ${mirrorX(x1, cx)} ${y1} ${mirrorX(prevX, cx)} ${prevY}`
      );
    } else {
      reversedRight.push(`L ${mirrorX(prevX, cx)} ${prevY}`);
    }
  }

  return `${leftHalfPath} ${reversedRight.join(' ')} Z`;
}

const LEFT_SILHOUETTE_HALF = [
  'M 130 15',
  // Head & jawline
  'C 118 15 112 23 112 36',
  'C 112 46 114 55 119 61',
  // Neck & trapezius slope
  'C 120 67 119 72 117 76',
  'C 109 81 96 84 83 89',
  // Shoulder cap & deltoid insertion
  'C 73 93 68 104 68 118',
  'C 68 128 69 135 68 144',
  // Outer upper arm & elbow
  'C 65 157 62 170 60 182',
  // Forearm & wrist
  'C 55 194 52 208 51 221',
  'C 50 231 49 239 48 246',
  // Hand & fingers
  'C 44 254 42 264 43 274',
  'C 44 281 47 284 50 282',
  'C 52 286 56 285 57 279',
  'C 59 273 61 266 62 259',
  'C 64 261 67 258 66 253',
  'C 64 249 61 247 59 245',
  // Inner forearm & elbow crease
  'C 63 231 68 214 72 197',
  'C 74 189 75 183 76 177',
  // Inner upper arm to axilla
  'C 80 163 84 148 88 134',
  // Lateral torso & athletic V-taper waist
  'C 90 148 93 162 95 174',
  'C 96 184 96 194 94 205',
  // Outer hip & thigh
  'C 90 218 86 237 86 258',
  'C 86 279 89 300 93 318',
  // Outer calf & ankle
  'C 90 332 88 347 90 363',
  'C 92 378 95 391 97 403',
  // Foot
  'C 94 409 90 416 91 422',
  'C 92 426 98 427 104 426',
  'C 110 425 113 422 113 416',
  'C 113 410 111 406 109 403',
  // Inner calf & knee
  'C 111 391 114 375 116 360',
  'C 118 346 117 331 114 318',
  // Inner thigh & groin
  'C 117 301 121 281 125 258',
  'C 127 247 128 240 130 236',
].join(' ');

export const BODY_SILHOUETTE_PATH = buildSymmetricClosedPath(LEFT_SILHOUETTE_HALF);

/** Subtle neutral anatomical landmarks on the base silhouette (non-interactive). */
export const FRONT_SILHOUETTE_GUIDES: string[] = [
  // Jaw / chin contour & neck sternocleidomastoid hints
  'M 121 57 Q 130 65 139 57',
  ...pairedLines(['M 121 67 C 123 76 126 84 128 90']),
  // Suprasternal notch & sternum line
  'M 127 91 Q 130 93 133 91',
  'M 130 95 L 130 138',
  // Clavicles
  ...pairedLines(['M 126 91 C 115 88 102 88 92 91']),
  // Kneecaps (patella)
  ...pairedLines([
    'M 99 313 Q 104 308 109 313',
    'M 100 323 Q 104 327 108 323',
  ]),
  // Ankle malleolus & foot arch hints
  ...pairedLines([
    'M 97 402 Q 103 405 109 402',
    'M 95 419 Q 102 417 110 419',
  ]),
];

export const BACK_SILHOUETTE_GUIDES: string[] = [
  // Occipital base / hairline curve
  'M 120 59 Q 130 56 140 59',
  // Central spinal furrow
  'M 130 74 L 130 196',
  // Posterior knee crease (popliteal)
  ...pairedLines(['M 96 317 Q 104 319 111 317']),
  // Achilles tendon & heel guidelines
  ...pairedLines([
    'M 102 380 L 103 408',
    'M 96 419 Q 102 422 109 419',
  ]),
];

export const FRONT_REGIONS: MuscleRegionDef[] = [
  {
    slug: 'trapezio',
    label: 'Trapézio (porção superior)',
    paths: pairedPaths([
      'M 118 76 C 110 81 98 84 85 89 C 96 89 109 89 120 91 C 120 85 119 80 118 76 Z',
    ]),
  },
  {
    slug: 'deltoide-lateral',
    label: 'Deltoide lateral',
    paths: pairedPaths([
      'M 85 90 C 74 93 69 104 69 118 C 69 126 71 132 74 136 C 77 129 79 116 79 104 C 80 97 82 92 85 90 Z',
    ]),
  },
  {
    slug: 'deltoide-anterior',
    label: 'Deltoide anterior',
    paths: pairedPaths([
      'M 100 91 C 91 91 84 94 80 102 C 79 113 78 124 81 133 C 86 125 91 115 96 104 C 98 99 99 94 100 91 Z',
    ]),
  },
  {
    slug: 'peitoral-superior',
    label: 'Peitoral superior',
    paths: pairedPaths([
      'M 128 94 C 118 92 108 91 101 92 C 98 97 95 103 91 110 C 99 106 108 103 117 104 C 122 104 126 105 128 106 Z',
    ]),
  },
  {
    slug: 'peitoral-medio',
    label: 'Peitoral médio',
    paths: pairedPaths([
      'M 128 108 C 121 106 114 106 108 108 C 111 116 112 123 110 129 C 118 130 124 129 128 126 Z',
    ]),
  },
  {
    slug: 'peitoral-maior',
    label: 'Peitoral maior',
    paths: pairedPaths([
      'M 106 108 C 99 107 93 109 89 113 C 88 121 89 128 92 133 C 97 134 103 133 108 130 C 110 123 109 116 106 108 Z',
    ]),
  },
  {
    slug: 'peitoral-inferior',
    label: 'Peitoral inferior',
    paths: pairedPaths([
      'M 128 128 C 120 132 106 136 92 134 C 90 132 89 129 89 126 C 90 135 97 142 111 142 C 120 142 126 138 128 134 Z',
    ]),
  },
  {
    slug: 'biceps',
    label: 'Bíceps',
    paths: pairedPaths([
      'M 82 128 C 86 135 86 148 81 161 C 79 169 76 176 72 179 C 70 172 70 160 72 148 C 74 139 78 131 82 128 Z',
    ]),
  },
  {
    slug: 'braquial',
    label: 'Braquial',
    paths: pairedPaths([
      'M 73 136 C 70 142 68 153 66 164 C 64 171 64 177 67 179 C 70 173 71 161 72 150 C 73 143 73 139 73 136 Z',
    ]),
  },
  {
    slug: 'antebracos',
    label: 'Antebraços',
    paths: pairedPaths([
      'M 63 182 C 69 183 73 188 73 196 C 70 212 65 227 59 240 C 56 241 53 241 50 239 C 51 223 53 205 57 190 C 58 185 60 182 63 182 Z',
    ]),
    detailLines: pairedLines(['M 63 188 C 61 204 58 220 55 235']),
  },
  {
    slug: 'reto-abdominal',
    label: 'Reto abdominal',
    paths: pairedPaths([
      // Segmento superior
      'M 128 144 C 122 144 116 145 113 147 C 112 151 113 156 114 159 C 119 160 124 160 128 159 Z',
      // Segmento médio
      'M 128 161 C 123 161 117 161 114 163 C 114 168 114 173 116 177 C 120 178 124 178 128 177 Z',
      // Segmento inferior-médio
      'M 128 179 C 123 179 119 179 116 181 C 116 186 117 191 119 195 C 123 196 126 196 128 194 Z',
    ]),
  },
  {
    slug: 'obliquos',
    label: 'Oblíquos',
    paths: pairedPaths([
      'M 91 139 C 97 143 105 145 111 147 C 111 163 113 180 116 195 C 109 198 102 197 97 192 C 96 176 92 157 91 139 Z',
    ]),
    detailLines: pairedLines([
      'M 95 153 C 100 156 105 159 109 162',
      'M 96 168 C 101 171 106 174 111 177',
    ]),
  },
  {
    slug: 'transverso-abdominal',
    label: 'Transverso abdominal',
    paths: pairedPaths([
      'M 98 195 C 104 198 111 199 118 197 C 122 197 125 197 128 196 L 128 221 C 122 220 114 216 107 210 C 102 205 99 200 98 195 Z',
    ]),
  },
  {
    slug: 'adutores',
    label: 'Adutores',
    paths: pairedPaths([
      'M 127 226 C 121 224 115 224 110 227 C 111 243 112 258 115 270 C 118 266 122 254 125 241 C 126 234 127 229 127 226 Z',
    ]),
  },
  {
    slug: 'quadriceps',
    label: 'Quadríceps',
    paths: pairedPaths([
      // Vasto lateral
      'M 95 212 C 90 225 87 244 87 265 C 88 286 91 302 95 312 C 98 308 100 293 99 270 C 98 247 98 227 95 212 Z',
      // Reto femoral
      'M 103 216 C 99 228 99 248 100 272 C 100 290 102 304 104 311 C 107 305 110 290 111 268 C 111 246 109 227 103 216 Z',
      // Vasto medial
      'M 113 265 C 111 278 108 294 106 309 C 109 314 113 313 116 305 C 118 294 119 280 117 269 Z',
    ]),
  },
  {
    slug: 'panturrilhas',
    label: 'Panturrilhas',
    paths: pairedPaths([
      // Porção lateral/fibular visível na frente
      'M 93 328 C 90 338 88 350 90 364 C 92 376 94 385 96 391 C 98 382 99 366 98 348 C 97 338 95 332 93 328 Z',
      // Contorno medial do gastrocnêmio
      'M 114 331 C 117 338 118 350 116 364 C 114 373 111 380 108 383 C 109 371 110 354 111 340 Z',
    ]),
  },
];

export const BACK_REGIONS: MuscleRegionDef[] = [
  {
    slug: 'trapezio',
    label: 'Trapézio',
    paths: [
      buildSymmetricClosedPath(
        'M 130 68 C 125 69 121 72 119 77 C 111 82 99 85 87 90 C 92 98 102 103 113 107 C 120 110 125 113 130 115'
      ),
    ],
    detailLines: ['M 130 72 L 130 113'],
  },
  {
    slug: 'deltoide-lateral',
    label: 'Deltoide lateral',
    paths: pairedPaths([
      'M 85 90 C 74 93 69 104 69 118 C 69 126 71 132 74 136 C 77 129 79 116 79 104 C 80 97 82 92 85 90 Z',
    ]),
  },
  {
    slug: 'deltoide-posterior',
    label: 'Deltoide posterior',
    paths: pairedPaths([
      'M 86 91 C 93 95 100 100 105 106 C 102 116 97 124 89 130 C 83 127 79 118 79 106 C 80 98 83 93 86 91 Z',
    ]),
  },
  {
    slug: 'romboides',
    label: 'Romboides',
    paths: pairedPaths([
      'M 128 115 C 120 112 113 109 107 107 C 103 116 103 127 109 136 C 116 139 123 139 128 137 Z',
    ]),
  },
  {
    slug: 'latissimo-dorso',
    label: 'Latíssimo do dorso',
    paths: pairedPaths([
      'M 103 118 C 97 124 92 129 89 136 C 89 148 93 163 97 181 C 105 177 112 167 114 154 C 115 145 112 138 107 134 C 103 129 102 123 103 118 Z',
    ]),
    detailLines: pairedLines(['M 94 140 C 99 148 104 156 108 163']),
  },
  {
    slug: 'lombar',
    label: 'Lombar',
    paths: pairedPaths([
      'M 128 140 C 122 140 117 143 115 151 C 114 163 108 175 99 185 C 107 192 118 196 128 195 Z',
    ]),
  },
  {
    slug: 'triceps',
    label: 'Tríceps',
    paths: pairedPaths([
      // Cabeça longa
      'M 83 128 C 86 136 85 149 81 161 C 78 170 75 175 72 178 C 70 169 72 155 75 143 C 77 135 80 130 83 128 Z',
      // Cabeça lateral
      'M 74 133 C 70 140 67 151 65 162 C 63 169 64 175 67 177 C 70 169 71 155 73 144 C 74 138 74 135 74 133 Z',
    ]),
  },
  {
    slug: 'antebracos',
    label: 'Antebraços',
    paths: pairedPaths([
      'M 63 182 C 69 183 73 188 73 196 C 70 212 65 227 59 240 C 56 241 53 241 50 239 C 51 223 53 205 57 190 C 58 185 60 182 63 182 Z',
    ]),
    detailLines: pairedLines(['M 63 188 C 61 204 58 220 55 235']),
  },
  {
    slug: 'abdutores',
    label: 'Abdutores',
    paths: pairedPaths([
      'M 97 185 C 101 190 106 195 111 199 C 104 208 99 217 95 227 C 91 224 89 217 90 208 C 91 198 94 190 97 185 Z',
    ]),
  },
  {
    slug: 'gluteos',
    label: 'Glúteos',
    paths: pairedPaths([
      'M 128 197 C 121 197 115 199 110 203 C 104 210 99 220 96 230 C 98 238 105 243 114 243 C 122 243 126 238 128 230 Z',
    ]),
  },
  {
    slug: 'posteriores-coxa',
    label: 'Posteriores de coxa',
    paths: pairedPaths([
      // Bíceps femoral (lateral)
      'M 95 242 C 90 253 88 269 89 287 C 90 299 93 309 96 314 C 100 307 103 292 104 274 C 105 258 102 246 95 242 Z',
      // Semitendíneo / semimembranáceo (medial)
      'M 116 244 C 108 245 105 256 105 274 C 105 292 107 306 110 313 C 114 306 119 290 122 271 C 124 257 122 246 116 244 Z',
    ]),
  },
  {
    slug: 'panturrilhas',
    label: 'Panturrilhas',
    paths: pairedPaths([
      // Gastrocnêmio lateral
      'M 94 327 C 90 336 88 348 90 361 C 92 369 95 374 98 376 C 100 366 101 351 100 338 C 99 331 96 328 94 327 Z',
      // Gastrocnêmio medial
      'M 112 328 C 107 331 103 340 102 353 C 102 366 105 375 108 379 C 112 375 116 364 117 351 C 117 339 115 331 112 328 Z',
      // Sóleo / transição para tendão de Aquiles
      'M 96 376 C 99 379 104 380 108 379 C 107 386 105 393 103 398 C 100 393 98 385 96 376 Z',
    ]),
  },
];
