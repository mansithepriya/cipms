import fs from 'fs';
import path from 'path';
import { encodePng, createIco } from './png-encoder.mjs';

const PUBLIC_DIR = 'C:/Users/Admin/.gemini/antigravity/scratch/cipms/client/public';

// 1. Generate favicon.svg (Vector Master)
function getSvgContent() {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
  <defs>
    <!-- Deep Burgundy Background Gradient -->
    <linearGradient id="burgundyBg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#4C0606" />
      <stop offset="50%" stop-color="#3B0000" />
      <stop offset="100%" stop-color="#240000" />
    </linearGradient>

    <!-- Antique Gold Gradient -->
    <linearGradient id="goldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FAE8A0" />
      <stop offset="45%" stop-color="#D4AF37" />
      <stop offset="100%" stop-color="#9C7709" />
    </linearGradient>

    <!-- Spark Radial Glow -->
    <radialGradient id="sparkGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#FFFAD9" stop-opacity="0.9" />
      <stop offset="40%" stop-color="#F9E79F" stop-opacity="0.5" />
      <stop offset="100%" stop-color="#D4AF37" stop-opacity="0" />
    </radialGradient>
  </defs>

  <!-- Deep Burgundy Rounded Square Background (#3B0000 Base) -->
  <rect width="64" height="64" rx="14" fill="url(#burgundyBg)" />
  <rect x="1.5" y="1.5" width="61" height="61" rx="12.5" fill="none" stroke="#D4AF37" stroke-width="1.2" stroke-opacity="0.28" />

  <!-- Blueprint Architectural Grid Lines -->
  <g stroke="#D4AF37" stroke-width="0.8" stroke-opacity="0.16">
    <!-- Horizontal Grid Lines -->
    <line x1="8" y1="18" x2="56" y2="18" stroke-dasharray="2 3" />
    <line x1="8" y1="32" x2="56" y2="32" stroke-dasharray="2 3" />
    <line x1="8" y1="46" x2="56" y2="46" stroke-dasharray="2 3" />

    <!-- Vertical Grid Lines -->
    <line x1="18" y1="8" x2="18" y2="56" stroke-dasharray="2 3" />
    <line x1="32" y1="8" x2="32" y2="56" stroke-dasharray="2 3" />
    <line x1="46" y1="8" x2="46" y2="56" stroke-dasharray="2 3" />

    <!-- Blueprint Construction Compass Radius Arc -->
    <circle cx="32" cy="33" r="17.5" fill="none" stroke-dasharray="3 3" stroke-opacity="0.12" />
  </g>

  <!-- Planning Foundation Beam (Horizontal Lintel Baseline) -->
  <rect x="13.5" y="46.5" width="37" height="4.5" rx="2.25" fill="url(#goldGrad)" />

  <!-- Geometric Architectural Structure: Ascending Apex & Integrity Plumb Line -->
  <!-- Outer Truss Gable / Chevron -->
  <path 
    d="M17.5 46 L32 20.5 L46.5 46" 
    fill="none" 
    stroke="url(#goldGrad)" 
    stroke-width="4.5" 
    stroke-linecap="round" 
    stroke-linejoin="round" 
  />

  <!-- Horizontal Cross Tie / Execution Tier -->
  <line 
    x1="22.5" y1="35.5" 
    x2="41.5" y2="35.5" 
    stroke="url(#goldGrad)" 
    stroke-width="3.5" 
    stroke-linecap="round" 
  />

  <!-- Vertical Alignment Plumb Line -->
  <line 
    x1="32" y1="21.5" 
    x2="32" y2="46.5" 
    stroke="url(#goldGrad)" 
    stroke-width="3.5" 
    stroke-linecap="round" 
  />

  <!-- Subtle Innovation Spark (4-point Diamond Star at upper-right) -->
  <g transform="translate(47.5, 13.5)">
    <!-- Radial Ambient Bloom -->
    <circle cx="0" cy="0" r="5" fill="url(#sparkGlow)" />
    <!-- 4-point Diamond Star Spark -->
    <path 
      d="M0 -6 Q0 0 6 0 Q0 0 0 6 Q0 0 -6 0 Q0 0 0 -6 Z" 
      fill="#FFF8D0" 
    />
    <circle cx="0" cy="0" r="1.2" fill="#FFFFFF" />
  </g>
</svg>`;
}

// 2. High-Quality Mathematical Pixel Rasterizer for PNG/ICO
function distSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - ax, py - ay);
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
  const projX = ax + t * dx;
  const projY = ay + t * dy;
  return Math.hypot(px - projX, py - projY);
}

function distRoundedBox(px, py, cx, cy, halfW, halfH, radius) {
  const qx = Math.abs(px - cx) - (halfW - radius);
  const qy = Math.abs(py - cy) - (halfH - radius);
  const ox = Math.max(0, qx);
  const oy = Math.max(0, qy);
  const outsideDist = Math.hypot(ox, oy);
  const insideDist = Math.min(0, Math.max(qx, qy));
  return outsideDist + insideDist - radius;
}

function renderRasterFavicon(size) {
  const buffer = Buffer.alloc(size * size * 4);
  const ssaa = size <= 48 ? 4 : 2; // Super-sampling samples per pixel axis
  const subStep = 1 / ssaa;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let accumR = 0;
      let accumG = 0;
      let accumB = 0;
      let accumA = 0;

      for (let sy = 0; sy < ssaa; sy++) {
        for (let sx = 0; sx < ssaa; sx++) {
          const u = (x + (sx + 0.5) * subStep) / size;
          const v = (y + (sy + 0.5) * subStep) / size;

          // Background Rounded Rect (centered at 0.5, 0.5, size 0.96 x 0.96, radius 0.22)
          const bgDist = distRoundedBox(u, v, 0.5, 0.5, 0.48, 0.48, 0.21);
          if (bgDist > 0.015) {
            continue; // Transparent outside
          }

          const bgAlpha = Math.max(0, Math.min(1, 0.5 - bgDist / 0.02));
          if (bgAlpha <= 0) continue;

          // Base Burgundy color (#4C0606 to #240000)
          let r = 76 - v * 40;
          let g = 6 - v * 6;
          let b = 6 - v * 6;

          // Inner gold border (width ~0.02)
          if (bgDist > -0.035 && bgDist < -0.01) {
            r = r * 0.7 + 212 * 0.3;
            g = g * 0.7 + 175 * 0.3;
            b = b * 0.7 + 55 * 0.3;
          }

          // Blueprint Grid lines (at u=0.28, 0.50, 0.72; v=0.28, 0.50, 0.72)
          const gridThick = 0.012;
          const onGridU = Math.min(Math.abs(u - 0.28), Math.abs(u - 0.50), Math.abs(u - 0.72)) < gridThick;
          const onGridV = Math.min(Math.abs(v - 0.28), Math.abs(v - 0.50), Math.abs(v - 0.72)) < gridThick;
          const compassDist = Math.abs(Math.hypot(u - 0.50, v - 0.52) - 0.27);
          const onCompass = compassDist < gridThick;

          if (onGridU || onGridV || onCompass) {
            r = r * 0.82 + 212 * 0.18;
            g = g * 0.82 + 175 * 0.18;
            b = b * 0.82 + 55 * 0.18;
          }

          // Geometric Structure:
          // 1. Foundation beam: u in [0.21, 0.79], v in [0.72, 0.80]
          const distBase = distSegment(u, v, 0.24, 0.76, 0.76, 0.76) - 0.038;

          // 2. Structural Chevron Struts:
          const distLeftStrut = distSegment(u, v, 0.27, 0.73, 0.50, 0.32) - 0.036;
          const distRightStrut = distSegment(u, v, 0.50, 0.32, 0.73, 0.73) - 0.036;

          // 3. Cross tie:
          const distCross = distSegment(u, v, 0.35, 0.56, 0.65, 0.56) - 0.028;

          // 4. Plumb line:
          const distPlumb = distSegment(u, v, 0.50, 0.34, 0.50, 0.74) - 0.028;

          const structureDist = Math.min(distBase, distLeftStrut, distRightStrut, distCross, distPlumb);

          if (structureDist < 0.015) {
            const structAlpha = Math.max(0, Math.min(1, 0.5 - structureDist / 0.02));
            // Gold gradient: upper highlight (#FAE8A0: 250, 232, 160) to (#9C7709: 156, 119, 9)
            const goldR = 250 - (v - 0.2) * 160;
            const goldG = 232 - (v - 0.2) * 180;
            const goldB = 160 - (v - 0.2) * 230;

            r = r * (1 - structAlpha) + goldR * structAlpha;
            g = g * (1 - structAlpha) + goldG * structAlpha;
            b = b * (1 - structAlpha) + goldB * structAlpha;
          }

          // Innovation Spark: Diamond star at (0.74, 0.21)
          const su = u - 0.74;
          const sv = v - 0.21;
          const sparkRad = Math.hypot(su, sv);
          // 4-point diamond curve
          const diamondVal = Math.sqrt(Math.abs(su)) + Math.sqrt(Math.abs(sv));
          const diamondLimit = Math.sqrt(0.095);

          if (diamondVal < diamondLimit) {
            const sparkAlpha = Math.max(0, Math.min(1, (diamondLimit - diamondVal) / 0.03));
            r = r * (1 - sparkAlpha) + 255 * sparkAlpha;
            g = g * (1 - sparkAlpha) + 248 * sparkAlpha;
            b = b * (1 - sparkAlpha) + 208 * sparkAlpha;
          } else if (sparkRad < 0.07) {
            // Ambient halo
            const haloAlpha = (1 - sparkRad / 0.07) * 0.35;
            r = r * (1 - haloAlpha) + 249 * haloAlpha;
            g = g * (1 - haloAlpha) + 231 * haloAlpha;
            b = b * (1 - haloAlpha) + 159 * haloAlpha;
          }

          accumR += r * bgAlpha;
          accumG += g * bgAlpha;
          accumB += b * bgAlpha;
          accumA += bgAlpha * 255;
        }
      }

      const totalSamples = ssaa * ssaa;
      const idx = (y * size + x) * 4;
      buffer[idx + 0] = Math.round(accumR / totalSamples);
      buffer[idx + 1] = Math.round(accumG / totalSamples);
      buffer[idx + 2] = Math.round(accumB / totalSamples);
      buffer[idx + 3] = Math.round(accumA / totalSamples);
    }
  }

  return buffer;
}

// 3. Main Generator Execution
async function main() {
  console.log('Generating Blueprint Favicon Design Assets...');

  // 1. Write favicon.svg
  const svg = getSvgContent();
  fs.writeFileSync(path.join(PUBLIC_DIR, 'favicon.svg'), svg.trim());
  console.log('✓ Created client/public/favicon.svg');

  // 2. Generate PNG variants
  const png16Rgba = renderRasterFavicon(16);
  const png16 = encodePng(16, 16, png16Rgba);
  fs.writeFileSync(path.join(PUBLIC_DIR, 'favicon-16x16.png'), png16);
  console.log('✓ Created client/public/favicon-16x16.png (16x16)');

  const png32Rgba = renderRasterFavicon(32);
  const png32 = encodePng(32, 32, png32Rgba);
  fs.writeFileSync(path.join(PUBLIC_DIR, 'favicon-32x32.png'), png32);
  console.log('✓ Created client/public/favicon-32x32.png (32x32)');

  const png48Rgba = renderRasterFavicon(48);
  const png48 = encodePng(48, 48, png48Rgba);
  fs.writeFileSync(path.join(PUBLIC_DIR, 'favicon-48x48.png'), png48);
  console.log('✓ Created client/public/favicon-48x48.png (48x48)');

  const png180Rgba = renderRasterFavicon(180);
  const png180 = encodePng(180, 180, png180Rgba);
  fs.writeFileSync(path.join(PUBLIC_DIR, 'apple-touch-icon.png'), png180);
  console.log('✓ Created client/public/apple-touch-icon.png (180x180)');

  const png192Rgba = renderRasterFavicon(192);
  const png192 = encodePng(192, 192, png192Rgba);
  fs.writeFileSync(path.join(PUBLIC_DIR, 'android-chrome-192x192.png'), png192);
  console.log('✓ Created client/public/android-chrome-192x192.png (192x192)');

  const png512Rgba = renderRasterFavicon(512);
  const png512 = encodePng(512, 512, png512Rgba);
  fs.writeFileSync(path.join(PUBLIC_DIR, 'android-chrome-512x512.png'), png512);
  console.log('✓ Created client/public/android-chrome-512x512.png (512x512)');

  // 3. Generate multi-resolution favicon.ico (16, 32, 48)
  const icoBuffer = createIco([
    { width: 16, height: 16, buffer: png16 },
    { width: 32, height: 32, buffer: png32 },
    { width: 48, height: 48, buffer: png48 }
  ]);
  fs.writeFileSync(path.join(PUBLIC_DIR, 'favicon.ico'), icoBuffer);
  console.log('✓ Created client/public/favicon.ico (Multi-res 16/32/48)');

  // 4. Generate site.webmanifest
  const manifest = {
    name: 'CIPMS — Campus Innovation & Project Management System',
    short_name: 'CIPMS',
    description: 'Centralized academic project management and innovation platform for educational institutions.',
    start_url: '/',
    display: 'standalone',
    background_color: '#F8F7F5',
    theme_color: '#3B0000',
    icons: [
      {
        src: '/favicon-16x16.png',
        sizes: '16x16',
        type: 'image/png'
      },
      {
        src: '/favicon-32x32.png',
        sizes: '32x32',
        type: 'image/png'
      },
      {
        src: '/android-chrome-192x192.png',
        sizes: '192x192',
        type: 'image/png'
      },
      {
        src: '/android-chrome-512x512.png',
        sizes: '512x512',
        type: 'image/png'
      },
      {
        src: '/apple-touch-icon.png',
        sizes: '180x180',
        type: 'image/png'
      }
    ]
  };
  fs.writeFileSync(
    path.join(PUBLIC_DIR, 'site.webmanifest'),
    JSON.stringify(manifest, null, 2)
  );
  console.log('✓ Created client/public/site.webmanifest');

  // 5. Remove any old Vite icons if present
  const oldIconsSvg = path.join(PUBLIC_DIR, 'icons.svg');
  if (fs.existsSync(oldIconsSvg)) {
    fs.unlinkSync(oldIconsSvg);
    console.log('✓ Removed old unused icons.svg');
  }

  console.log('All favicon assets successfully generated!');
}

main().catch(err => {
  console.error('Failed to generate favicons:', err);
  process.exit(1);
});
