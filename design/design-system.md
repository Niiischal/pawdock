# Pawdock

Everything about your pet, in one calm place — shared by the whole household.

Pawdock is a shared pet-care app for dogs and cats on iOS and Android. This design system is a small first version: colours, type, spacing and radii for the MVP screens (onboarding, Today, Pets, Inbox, Household and the share sheet). The logo is a house-shaped pet ID tag with a paw cut out; the wordmark is the tag beside "Pawdock" in Figtree Bold.

## Principles

1. **Calm over cute.** Pawdock holds medication times and vaccine dates. It should feel trustworthy and quiet, like a well-kept notebook, not a toy. White space and one teal accent do the work; no gradients, no confetti.
2. **One thing to do per screen.** Each screen has a single primary action in `brand`. Everything else is secondary text or outline.
3. **Who did what, always visible.** Shared care is the product. Completed tasks show the person and the time ("Given by Sam · 8:04am") in `ink-muted`.
4. **Warmth lives in the pet, not the chrome.** Pet photos, names and memories carry the emotion. `accent` (warm sand) is reserved for memory moments: milestones, birthdays, photo badges.

## Content fundamentals

- **Voice:** plain, kind, brief. Talk about the pet by name: "Max's breakfast is due", never "Task #3 is due".
- **Sentence case** everywhere, including buttons: "Mark as given", "Invite family".
- **Times and people** are the most important metadata: "Walked by Priya, 7:40am".
- **AI is a helper, not a voice.** Suggestions read as drafts: "Found a rabies vaccine in your photo. Add it?" — never "I have added…".
- **No medical advice.** Health copy reports what was recorded; it never interprets symptoms.

## Visual foundations

**Colour.** Most of every screen is `surface` (white) with `ink` text. `surface-muted` groups lists and the Today tray; `surface-raised` cards sit on it with a `border` hairline, not a shadow. `brand` teal marks the one primary action, the selected tab and checked tasks. `brand-soft` backs selected chips and AI suggestion cards, with `ink` text on it. `accent` and `accent-soft` appear only on memory content. Status: `success` for done, `warning` for due soon and AI fields to check, `danger` and `danger-soft` for overdue.

**Type.** One family, Figtree (Google Fonts), with system fallbacks. Screen titles use `title`; section headers `heading`; most content `body`; metadata (times, "done by") `label` or `caption` in `ink-muted`. `display` is for onboarding and the pet's name on its profile only.

**Spacing.** A 4px base. Screens have a `space-4` (16px) side gutter; sections are separated by `space-6`; list rows and cards by `space-3`.

**Shape.** Soft, but not bubbly. Buttons and rows `radius-md`, cards and sheets `radius-lg`, pet avatars and pills `radius-full`. Only bottom sheets get `shadow-sheet`.

**Dark mode.** Every colour token has a dark value; screens must be designed to work in both.

**Touch targets.** At least 44×44pt. The Today checklist's check button is 44pt round.

## Logo

A pet ID tag shaped like a small house: straight sides, a gently pointed roof, a white paw cut out of the body and a `accent` ring at the top as the tag's hole. It says two things at once: a home for your pet, and your pet's identity.

- **Files** (in the Logos group): `pawdock-logo.svg` (teal `brand` on light grounds), `pawdock-logo-white.svg` (white with `accent` ring, for dark grounds and dark mode), `pawdock-app-icon.svg` / `.png` (1024px: white tag on a `brand` square).
- **The paw and ring hole are true cut-outs**, so the ground shows through. Never fill them white on a coloured ground.
- **Wordmark:** the tag at the cap height of "Pawdock" set in Figtree Bold, `ink`, letter-spacing −0.02em, gap of about half the tag's width.
- **Clear space:** at least the ring's diameter on every side. Minimum size 20px tall.
- **Don't** add outlines, shadows or gradients, recolour the paw, put the tag inside another frame, or use the paw on its own as the logo.

## Iconography

Use a single outline icon set at 1.75px stroke (for example Lucide or Phosphor Regular), 20–24px, coloured `ink` or `ink-muted`; `brand` only when the icon is the active state. No emoji in the interface. Pet species use simple outline icons, never cartoon mascots.

## Key patterns

- **Today checklist row:** pet avatar (32px, `radius-full`) · task title (`body`) · time (`label`, `ink-muted`) · round check button. Done rows show a `success` tick and "Fed by Sam · 8:04am"; overdue rows sit on `danger-soft` with `danger` time text.
- **AI suggestion card:** `brand-soft` background, `radius-lg`, a short summary, the source thumbnail, then "Add" (primary) and "Not now" (text button). Low-confidence fields carry a `warning` underline and "Check this".
- **Share sheet:** one panel, `radius-lg` top corners, `shadow-sheet`; pet picker as avatar chips, optional category chips, one full-width "Save to Pawdock" button.

## Open items

No components built yet (screens are designed on the Pawdock design canvas first). Font files are hosted by Google Fonts rather than shipped.
