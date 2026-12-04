// Re-exports react-native-svg components with FC-compatible types for React 19.
//
// WHY: react-native-svg ≤15.16.2 ships class-based components whose constructor
// only accepts `props`, not `context`. @types/react@19 tightened JSXElementConstructor
// to require `new(props, context)`, so TypeScript rejects the classes as valid JSX.
// This is a known upstream bug: https://github.com/software-mansion/react-native-svg/issues/2518
//
// The `as unknown as FC<Props>` casts are intentional — they are fully typed at the
// boundary (input = library prop types, output = FC) and isolated to this one file.
// Module augmentation won't help because TypeScript resolves the library's .ts source
// directly under moduleResolution: bundler.
//
// TODO: remove these casts once react-native-svg ships React 19-compatible types.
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
