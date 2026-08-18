/**
 * T-shirt mockup SVG, generated with a fill colour. Used as the canvas
 * background in the design tool and for upload previews.
 */
export function buildTeeSvg(color: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000">
  <g>
    <path d="M400 150 L340 95 L250 130 L175 160 Q158 190 185 220 L240 245 L265 920 Q400 955 535 920 L560 245 L615 220 Q642 190 625 160 L550 130 L460 95 Z"
      fill="${color}" stroke="rgba(0,0,0,0.12)" stroke-width="6"/>
    <path d="M340 95 Q400 165 460 95 Q400 135 340 95 Z" fill="rgba(0,0,0,0.18)"/>
    <path d="M175 160 Q220 165 240 245 Q215 200 185 220 Z" fill="rgba(255,255,255,0.10)"/>
    <path d="M625 160 Q580 165 560 245 Q585 200 615 220 Z" fill="rgba(0,0,0,0.08)"/>
  </g>
</svg>`;
}

export function teeSvgDataUrl(color: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(buildTeeSvg(color))}`;
}