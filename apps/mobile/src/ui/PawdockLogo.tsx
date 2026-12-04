import React from 'react';
import { Svg, Defs, Mask, Rect, Path, Ellipse, Circle, G } from '../lib/svg';
import { useTheme } from '../theme';

interface PawdockLogoProps {
  height?: number;
}

// Inline version of design/logo/pawdock-logo.svg
// viewBox="-24 -24 560 688" → natural ratio 560:688
export function PawdockLogo({ height = 32 }: PawdockLogoProps) {
  const { isDark } = useTheme();
  const width = Math.round(height * (560 / 688));
  // In dark mode use the white version: replace teal fill with white.
  const bodyFill = isDark ? '#FFFFFF' : '#1F7A70';
  return (
    <Svg width={width} height={height} viewBox="-24 -24 560 688" accessibilityLabel="Pawdock">
      <Defs>
        <Mask id="m" maskUnits="userSpaceOnUse" x="-100" y="-100" width="800" height="900">
          <Rect x="-100" y="-100" width="800" height="900" fill="white" />
          <Path
            d="M256 378 C232 378 220 392 208 412 C196 432 172 446 160 466 C152 480 152 500 158 512 C168 530 186 536 206 532 C226 528 240 520 256 520 C272 520 286 528 306 532 C326 536 344 530 354 512 C360 500 360 480 352 466 C340 446 316 432 304 412 C292 392 280 378 256 378 Z"
            fill="black"
          />
          <Ellipse cx="208" cy="312" rx="36" ry="50" transform="rotate(-8 208 312)" fill="black" />
          <Ellipse cx="304" cy="312" rx="36" ry="50" transform="rotate(8 304 312)" fill="black" />
          <Ellipse cx="140" cy="388" rx="34" ry="44" transform="rotate(-22 140 388)" fill="black" />
          <Ellipse cx="372" cy="388" rx="34" ry="44" transform="rotate(22 372 388)" fill="black" />
          <Circle cx="256" cy="108" r="22" fill="black" />
        </Mask>
        <Mask id="r" maskUnits="userSpaceOnUse" x="-100" y="-100" width="800" height="900">
          <Rect x="-100" y="-100" width="800" height="900" fill="white" />
          <Circle cx="256" cy="108" r="22" fill="black" />
        </Mask>
      </Defs>
      <G>
        <Path
          d="M288.7 23.1 L463 146.4 Q512 181 512 241 L512 570 Q512 640 442 640 L70 640 Q0 640 0 570 L0 241 Q0 181 49 146.4 L223.3 23.1 Q256 0 288.7 23.1 Z"
          fill={bodyFill}
          mask="url(#m)"
        />
        <Circle cx="256" cy="108" r="58" fill="#D9894A" mask="url(#r)" />
      </G>
    </Svg>
  );
}
