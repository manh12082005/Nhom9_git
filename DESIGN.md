---
version: 1
name: Bloomify Editorial Floral Retail
description: A refined flower shop storefront shaped by the spacious, image-led editorial rhythm of the supplied luxury retail reference. Bloomify uses a quiet black-and-white interface so bouquets, seasonal collections, and occasion photography provide the color.
colors:
  ink: "#171614"
  body: "#45423F"
  muted: "#817C76"
  canvas: "#FFFFFF"
  canvas-soft: "#F6F5F2"
  canvas-warm: "#F1EEE8"
  line: "#E5E2DD"
  accent: "#6B302F"
  accent-hover: "#512322"
  botanical: "#53634D"
  on-dark: "#FFFFFF"
  error: "#A52D2D"
  success: "#53634D"
typography:
  display:
    fontFamily: "Cormorant Garamond, Georgia, serif"
    fontSize: 56px
    fontWeight: 500
    lineHeight: 1.05
  heading-xl:
    fontFamily: "Cormorant Garamond, Georgia, serif"
    fontSize: 44px
    fontWeight: 500
    lineHeight: 1.12
  heading-lg:
    fontFamily: "Cormorant Garamond, Georgia, serif"
    fontSize: 34px
    fontWeight: 500
    lineHeight: 1.2
  heading-md:
    fontFamily: "Inter, Arial, sans-serif"
    fontSize: 20px
    fontWeight: 500
    lineHeight: 1.4
  body-lg:
    fontFamily: "Inter, Arial, sans-serif"
    fontSize: 18px
    fontWeight: 400
    lineHeight: 1.6
  body:
    fontFamily: "Inter, Arial, sans-serif"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "Inter, Arial, sans-serif"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 1.4
    letterSpacing: 0.08em
  price:
    fontFamily: "Inter, Arial, sans-serif"
    fontSize: 15px
    fontWeight: 500
    lineHeight: 1.4
spacing:
  1: 4px
  2: 8px
  3: 12px
  4: 16px
  5: 24px
  6: 32px
  7: 48px
  8: 64px
  9: 96px
radius:
  none: 0px
  subtle: 2px
  control: 3px
  card: 4px
  round: 999px
layout:
  content-max: 1680px
  reading-max: 720px
  page-gutter-desktop: 5.25vw
  page-gutter-mobile: 20px
  grid-gap: 24px
  section-gap-desktop: 112px
  section-gap-mobile: 64px
---

# Bloomify Design System

## Design Intent

Bloomify should feel like a considered flower atelier presented through a premium retail magazine. Follow the reference's generous white space, restrained two-row navigation, oversized campaign photography, editorial feature grid, and carefully spaced product showcase. Translate those patterns to bouquets, seasonal flowers, and gifting occasions. Do not reproduce the reference retailer's logos, brands, product imagery, or copy.

The interface stays quiet and legible; photography carries the color, texture, and emotion. Use near-black for primary actions and typography, warm neutral surfaces for gentle grouping, and deep botanical accents sparingly for selected states. Avoid turning every section into a card.

## Page Composition

### Header

- Build a compact utility header above the main navigation on desktop. Place the Bloomify wordmark centrally, with a small brand mark or service note at the left and search, account, and cart actions at the right.
- Put the primary navigation on its own horizontal row below the utility header. Use concise Vietnamese labels such as “Hoa tươi”, “Theo dịp”, “Bộ sưu tập”, “Câu chuyện”, and “Liên hệ”.
- Keep the header white, with a fine divider between rows. Use text links and simple line icons; avoid a heavy colored navbar or oversized menu pills.
- On small screens, keep the wordmark and cart visible, move secondary actions into an accessible menu, and make the menu easy to dismiss.

### Homepage sequence

1. **Campaign hero:** Use one strong, edge-to-edge floral photograph. Overlay or pair a short headline, supporting line, and one clear shopping action. Keep text contrast reliable and the bouquet as the focal point.
2. **Occasion discovery:** Show a concise set of occasion links such as birthday, anniversary, congratulations, and opening gifts. Use small labels and crop-led imagery rather than a dense tile dashboard.
3. **Featured editorial stories:** Use an asymmetrical image-and-copy layout for seasonal collections, flower stories, or gifting ideas. A larger feature can sit beside smaller editorial cards, matching the reference's magazine rhythm.
4. **New and popular bouquets:** Center a restrained section heading above a horizontal product rail on a soft neutral ground. Each product entry shows a consistent image, name, price, and an obvious detail/add action. Keep the track usable by touch, mouse, and keyboard.
5. **Shop by flower or collection:** Present a spacious image grid with varied but aligned image proportions. Keep captions short and make the entire image-and-title unit clickable.
6. **Flower care or Bloomify story:** Use editorial photography and concise useful content. Do not add unsupported claims about sourcing, freshness, delivery, or customer satisfaction.
7. **Footer:** Include the wordmark, catalog and help links, contact details when supplied by the project, and an optional newsletter form. Do not invent an address, phone number, or social account.

### Catalog and product detail

- Product listing pages use a clear title, category/filter controls, sort control, and a responsive image-first grid.
- On desktop, show 3–4 products per row depending on viewport width; on tablet, 2; on narrow mobile, 2 compact columns only when product names and prices remain readable, otherwise 1.
- Keep product images visually consistent with `object-fit: cover` and a stable aspect ratio. Avoid text overlays on bouquet photos.
- Product detail pages pair a large image gallery with name, price, description, stock availability, quantity selection, and the primary “Thêm vào giỏ” action. On mobile, stack imagery before purchase details and keep the purchase action easy to reach.
- Search, category filtering, price sorting, and empty results must remain visible and understandable as real catalog controls, not decorative chips.

## Color Use

- **Canvas (`#FFFFFF`)** is the main page surface and preserves the airy retail presentation.
- **Ink (`#171614`)** carries headings, navigation, prices, and primary buttons.
- **Body (`#45423F`)** is for product descriptions and editorial copy; **muted (`#817C76`)** is reserved for secondary labels and metadata.
- **Canvas soft (`#F6F5F2`)** and **canvas warm (`#F1EEE8`)** distinguish occasional product rails or editorial sections without creating a checkerboard of backgrounds.
- **Accent (`#6B302F`)** is a controlled floral note for active navigation, selected filters, and small highlights. Do not use it as a large page background.
- **Botanical (`#53634D`)** is for clear stock or care-related states, never as a substitute for text labels.
- Meet WCAG AA contrast for text and controls. Never use color alone to signal stock, selection, validation, or order state.

## Typography

- Use a refined serif for the Bloomify wordmark, campaign headline, and editorial section headings. Use a neutral sans-serif for navigation, product information, controls, and long descriptions.
- Keep display type large but composed; use sentence case for campaign statements. Small navigation labels may use uppercase styling with modest tracking, as in the reference.
- Product names and prices should scan quickly and should not compete with the image. Use medium weight for names and prices, regular weight for descriptions.
- If the preferred web fonts are unavailable, fall back to Georgia for display and Arial/system sans for interface text. The layout must remain sound without external font loading.

## Imagery and Art Direction

- Use real bouquet and flower photography with tactile detail, natural light, and carefully composed negative space. Images should feel like a florist's seasonal editorial, not generic marketplace thumbnails.
- Campaign photography may be wide and immersive; feature stories use consistent landscape crops; product cards use a consistent portrait or square crop across the same collection.
- Keep backgrounds, vessel details, and wrapping visible when they help customers understand the arrangement. Avoid cropping off the bouquet itself.
- Preserve natural flower colors. Do not add heavy filters, artificial color overlays, floating decorative petals, or unrelated lifestyle stock photos.
- Use descriptive alt text for meaningful product imagery. Decorative backgrounds receive empty alt text.
- Until real Bloomify photography is available, use clearly replaceable sample assets; do not imply sample arrangements are live inventory.

## Components

### Buttons

- **Primary:** near-black rectangular button with a subtle 2–3 px corner, white label, and clear hover/focus state. Use for “Khám phá bộ sưu tập”, “Thêm vào giỏ”, and checkout continuation.
- **Secondary:** white or transparent button with a thin ink border. Use for lower-priority actions.
- **Text action:** underlined or arrow-ended text link for editorial “Khám phá thêm” actions.
- Minimum interactive target is 44 × 44 px. Do not make every interactive item pill-shaped.

### Product cards

- Photography leads, with no permanent border or shadow. Place product name and price beneath the image on white.
- Keep a consistent image ratio and align names/prices across a row. Use a visible stock state where inventory matters.
- Quick add may appear as a compact button beneath the product information or on deliberate hover, but must remain available to touch and keyboard users.

### Editorial cards

- Use image-first compositions with a clear headline and short excerpt. Allow one large feature and smaller supporting stories to create hierarchy.
- Cards may have square corners or a subtle 4 px radius; use no default shadow. Separate sections with whitespace and imagery, not repeated boxed containers.

### Inputs and filters

- Use white fields with a fine neutral border and a visible label. Keep focus rings distinct from the border and ensure keyboard visibility.
- Category filters are compact text controls or lightly filled rectangular buttons. Show selected state with both color and shape/underline change.
- Search includes an accessible label, clear action, and useful no-results state.

### Status and feedback

- Show inline feedback for stock, cart updates, form errors, and order state. Pair each status color with text or an icon and announce dynamic updates accessibly.
- Loading states should preserve the page's image and text geometry to reduce layout shift. Empty states should offer a useful next step back to the catalog.

## Motion

- Use restrained fades or short image transitions when changing a campaign slide or adding an item to the cart. Motion supports browsing and never delays the purchase action.
- Respect `prefers-reduced-motion`; provide a static hero frame and disable nonessential transitions.
- Do not use automatic carousels that move product content unexpectedly. If the campaign hero rotates, provide pause and previous/next controls.

## Responsive Behavior

- **Wide desktop (≥ 1200 px):** keep both header rows, wide hero imagery, asymmetrical editorial layout, and 3–4 column product grids.
- **Tablet (768–1199 px):** reduce page gutters, simplify the utility header, and use 2–3 columns for catalog items.
- **Mobile (< 768 px):** compact header, one-column editorial features, touch-scroll occasion/product rails, and 1–2 catalog columns based on legibility. Use 20 px side gutters and 64 px between major sections.
- Never rely on hover to reveal product names, price, stock, or purchase controls.
- Prevent horizontal overflow; carousels scroll within their section and expose accessible previous/next controls.

## Accessibility

- Use semantic landmarks, one primary page heading, logical heading levels, and descriptive link/button names.
- Ensure all navigation, filters, image galleries, carousels, quantity controls, and cart actions work with keyboard input.
- Provide visible focus indicators, text alternatives for product imagery, and text labels for status and errors.
- Keep body text at a comfortable size and maintain sufficient contrast on photographs with an opaque or controlled text surface.
- Announce cart count and add-to-cart results to assistive technology without moving keyboard focus unexpectedly.

## Do / Avoid

### Do
- Let high-quality floral photography establish the mood and lead each major section.
- Preserve the reference's generous whitespace, restrained navigation, editorial features, and curated product showcase.
- Make occasion discovery and add-to-cart actions easy to locate.
- Keep product data, price, stock, and order information honest and legible.
- Reuse spacing, image ratios, and type roles consistently across the storefront.

### Avoid
- Copying Tam Sơn's logos, brand marks, retail brands, or article content.
- Overdecorating with flower clip-art, petal patterns, gradients, or decorative leaves behind text.
- Treating the page as an image-only mood board; catalog and checkout actions must work as normal ecommerce UI.
- Using invented customer reviews, delivery promises, sourcing claims, contact details, or prices.


