// Generated from design/tokens.json (Pawdock design system). Edit tokens.json, then regenerate.
// Fonts: load Figtree with @expo-google-fonts/figtree (400, 500, 600, 700).

export const colors = {
  light: {
    "surface": "#FFFFFF",
    "surfaceMuted": "#F4F7F6",
    "surfaceRaised": "#FFFFFF",
    "ink": "#16201E",
    "inkMuted": "#5A6865",
    "border": "#E1E8E6",
    "borderStrong": "#82908D",
    "brand": "#1F7A70",
    "brandSoft": "#E3F2EF",
    "onBrand": "#FFFFFF",
    "accent": "#D9894A",
    "accentSoft": "#FBEFE4",
    "success": "#2E7D4F",
    "warning": "#A8650A",
    "danger": "#B3362F",
    "dangerSoft": "#FBEAE8"
},
  dark: {
    "surface": "#121615",
    "surfaceMuted": "#1A201F",
    "surfaceRaised": "#202726",
    "ink": "#E9EFED",
    "inkMuted": "#9AA8A5",
    "border": "#2C3533",
    "borderStrong": "#6E7D7A",
    "brand": "#4FB3A6",
    "brandSoft": "#183330",
    "onBrand": "#0E1715",
    "accent": "#E8A66B",
    "accentSoft": "#2E2219",
    "success": "#5BBF85",
    "warning": "#E0A445",
    "danger": "#E8746B",
    "dangerSoft": "#33201E"
},
} as const;

export type ColorName = keyof typeof colors.light;

export const spacing = {
  "1": 4,
  "2": 8,
  "3": 12,
  "4": 16,
  "6": 24,
  "8": 32
} as const; // px, 4px base

export const radius = {
  "sm": 8,
  "md": 12,
  "lg": 20,
  "full": 999
} as const;

export const typography = {
  "display": {
    "fontSize": 32,
    "lineHeight": 38,
    "fontWeight": "700" as const,
    "fontFamily": "Figtree_700Bold",
    "maxFontSizeMultiplier": 1.3
  },
  "title": {
    "fontSize": 22,
    "lineHeight": 28,
    "fontWeight": "600" as const,
    "fontFamily": "Figtree_600SemiBold",
    "maxFontSizeMultiplier": 1.3
  },
  "heading": {
    "fontSize": 17,
    "lineHeight": 24,
    "fontWeight": "600" as const,
    "fontFamily": "Figtree_600SemiBold",
    "maxFontSizeMultiplier": 1.3
  },
  "body": {
    "fontSize": 17,
    "lineHeight": 24,
    "fontWeight": "400" as const,
    "fontFamily": "Figtree_400Regular",
    "maxFontSizeMultiplier": 1.3
  },
  "label": {
    "fontSize": 15,
    "lineHeight": 20,
    "fontWeight": "600" as const,
    "fontFamily": "Figtree_600SemiBold",
    "maxFontSizeMultiplier": 1.3
  },
  "caption": {
    "fontSize": 13,
    "lineHeight": 18,
    "fontWeight": "400" as const,
    "fontFamily": "Figtree_400Regular",
    "maxFontSizeMultiplier": 1.3
  }
} as const;

// Button height token — used by Button component and any custom button-height elements.
export const buttonHeight = 54;

export const shadow = {
  sheet: { shadowColor: "#16201E", shadowOpacity: 0.1, shadowRadius: 24, shadowOffset: { width: 0, height: -4 }, elevation: 12 },
} as const;
