// Re-exports react-native-svg components with FC-compatible types for React 19.
// react-native-svg ships class-based components whose constructor signatures
// are incompatible with @types/react@19's JSXElementConstructor until the
// library ships updated types.
import type { FC, PropsWithChildren } from 'react';
import type {
  SvgProps,
  GProps,
  MaskProps,
  RectProps,
  PathProps,
  EllipseProps,
  CircleProps,
} from 'react-native-svg';
import * as _svg from 'react-native-svg';

export const Svg = _svg.default as unknown as FC<SvgProps>;
export const G = _svg.G as unknown as FC<GProps>;
export const Defs = _svg.Defs as unknown as FC<PropsWithChildren>;
export const Mask = _svg.Mask as unknown as FC<MaskProps>;
export const Rect = _svg.Rect as unknown as FC<RectProps>;
export const Path = _svg.Path as unknown as FC<PathProps>;
export const Ellipse = _svg.Ellipse as unknown as FC<EllipseProps>;
export const Circle = _svg.Circle as unknown as FC<CircleProps>;
