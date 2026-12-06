---
version: 1
name: Bloomify Editorial Floral Retail
description: A refined floral retail storefront with a quiet, centered two-row shell and an expressive editorial campaign layer. Bloomify's own floral identity stays recognizable while seasonal photography, collage, type, and campaign colors create the visual drama.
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

Bloomify should feel like a considered flower atelier presented through a premium retail magazine. Use the reference for composition only: a centered wordmark in a compact two-row white header, a fine navigation divider, a full-bleed campaign hero directly beneath it, then spacious editorial stories and a curated product showcase. Translate the structure and campaign energy into Bloomify's own floral identity. Never reproduce the reference retailer's logo, brand marks, brand names, product imagery, or copy.

Keep the shared commerce interface quiet and legible; let campaign art carry color, texture, and emotion. The token palette remains the stable foundation for navigation, controls, product information, and checkout. A campaign may introduce its own art direction and limited palette inside its hero and related editorial features without changing functional status colors or turning the whole storefront into a campaign poster. Avoid turning every section into a card.

## Page Composition

### Header

- Desktop header has exactly two compact white rows. The upper brand row is 68–84 px high: center the Bloomify wordmark on the viewport, place at most one quiet utility item at the far left, and balance it with search, account, and cart actions at the far right. Keep the wordmark visually centered even when the side groups have different widths; do not add a large logo lockup or promotional strip.
- Put one minimal horizontal navigation row immediately below the brand row, 38–44 px high, separated by a 1 px `line` divider. Center five or fewer concise Vietnamese links, for example “Hoa tươi”, “Theo dịp”, “Bộ sưu tập”, “Câu chuyện”, and “Liên hệ”. Use plain text links, modest tracking, and no filled pills or oversized dropdown panels by default.
- Keep the full header white and visually quiet. Use simple, consistently sized line icons with accessible names; expose search, account, and cart as real actions. Show the cart count when nonzero without shifting the wordmark.
- On mobile, collapse to one compact row with menu, centered wordmark, and cart. Move search/account and primary links into a labelled, keyboard-operable drawer; provide a clear close action and preserve focus. Do not squeeze desktop navigation into a tiny horizontal strip.

### Homepage sequence

1. **Campaign hero:** Place it immediately after the navigation with no announcement bar, spacer, or section heading in between. At desktop, make it full viewport width and approximately 68–82vh tall (target 560–760 px); use a full-bleed photograph or a deliberately composed floral collage. Set the campaign headline large enough to read as the dominant editorial element (desktop 72–144 px, mobile 44–72 px), with a short supporting line and one primary action. Keep copy to a compact block, position it over intentional negative space or in a defined text panel, and preserve legible contrast. The flowers or floral artwork must remain the focal point.
2. **Occasion discovery:** Show a concise set of occasion links such as birthday, anniversary, congratulations, and opening gifts. Use small labels and crop-led imagery rather than a dense tile dashboard.
3. **Featured editorial stories:** Use an asymmetrical image-and-copy layout for seasonal collections, flower stories, or gifting ideas. A larger feature can sit beside smaller editorial cards, using generous whitespace and the reference's magazine rhythm. Allow campaign-specific colors and expressive floral compositions in this editorial band while keeping typography and links legible.
4. **New and popular bouquets:** Center a restrained section heading above a horizontal product rail on a soft neutral ground. Each product entry shows a consistent image, name, price, and an obvious detail/add action. Keep the track usable by touch, mouse, and keyboard.
5. **Shop by flower or collection:** Present a spacious image grid with varied but aligned image proportions. Keep captions short and make the entire image-and-title unit clickable.
6. **Flower care or Bloomify story:** Use editorial photography and concise useful content. Do not add unsupported claims about sourcing, freshness, delivery, or customer satisfaction.
7. **Footer:** Include the wordmark, catalog and help links, contact details when supplied by the project, and an optional newsletter form. Do not invent an address, phone number, or social account.

### Catalog and product detail

- Product listing pages use a clear title, category/filter controls, sort control, and a responsive image-first grid.
- On desktop, show 3–4 products per row depending on viewport width; on tablet, 2; on narrow mobile, 2 compact columns only when product names and prices remain readable, otherwise 1.
- Keep product images visually consistent with `object-fit: cover` and a stable aspect ratio. Avoid text overlays on bouquet photos.
- Product detail pages pair a large image gallery with name, price, description, quantity selection, and the primary “Thêm vào giỏ” action. Customer-facing catalog and product detail surfaces only present Available products, so do not add an unnecessary availability badge there. Admin product tools show both Available and Unavailable states as text labels. Never display or imply a numeric stock count. On mobile, stack imagery before purchase details and keep the purchase action easy to reach.
- Keep cart and checkout visually calm and task-focused: clear line items, quantity controls, prices, totals, recipient/address fields, validation, and a persistent primary next action. Do not carry campaign collage, oversized display type, or low-contrast art treatments into forms or order summaries.
- Search, category filtering, price sorting, and empty results must remain visible and understandable as real catalog controls, not decorative chips.

## Color Use

- **Canvas (`#FFFFFF`)** is the main page surface and preserves the airy retail presentation.
- **Ink (`#171614`)** carries headings, navigation, prices, and primary buttons.
- **Body (`#45423F`)** is for product descriptions and editorial copy; **muted (`#817C76`)** is reserved for secondary labels and metadata.
- **Canvas soft (`#F6F5F2`)** and **canvas warm (`#F1EEE8`)** distinguish occasional product rails or editorial sections without creating a checkerboard of backgrounds.
- **Accent (`#6B302F`)** is a controlled floral note for active navigation, selected filters, and small highlights. Do not use it as a large page background.
- **Botanical (`#53634D`)** may support an availability or care-related state, never as a substitute for a text label. Availability is a business state (`Available`/`Unavailable`), not a quantity inventory indicator.
- Meet WCAG AA contrast for text and controls. Never use color alone to signal availability, selection, validation, or order state.

## Typography

- Use a refined serif for the Bloomify wordmark, campaign headline, and editorial section headings. Use a neutral sans-serif for navigation, product information, controls, and long descriptions.
- Keep display type large but composed; use sentence case for campaign statements. Small navigation labels may use uppercase styling with modest tracking, as in the reference.
- Product names and prices should scan quickly and should not compete with the image. Use medium weight for names and prices, regular weight for descriptions.
- If the preferred web fonts are unavailable, fall back to Georgia for display and Arial/system sans for interface text. The layout must remain sound without external font loading.

## Imagery and Art Direction

- Use real bouquet and flower photography with tactile detail, natural light, and deliberate composition. Images should feel like a florist's seasonal editorial, not generic marketplace thumbnails.
- Campaign art may be cinematic, unusually close-cropped, richly colored, or assembled as an artistic floral collage. Combine flower photography, botanical forms, wrapping textures, and graphic shapes when they support one clear campaign idea. Preserve a Bloomify signature through floral subject matter, wordmark, and restrained interface chrome; do not imitate a luxury house's recognizable campaign devices.
- Campaign photography may be wide and immersive; feature stories use consistent landscape crops; product cards use a consistent portrait or square crop across the same collection. Keep product imagery truthful to the actual arrangement and easy to inspect.
- Keep backgrounds, vessel details, and wrapping visible when they help customers understand the arrangement. Avoid cropping off the bouquet itself.
- Preserve natural flower colors in product imagery. Campaign artwork may use expressive color grading, graphic color fields, and collage composition when the treatment is intentional and does not misrepresent the product itself. Avoid random floating petals, generic gradients, and unrelated lifestyle stock photos.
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
- Keep a consistent image ratio and align names/prices across a row. Where a status is relevant, show the business availability state in words; never show a stock count or imply a quantity remaining.
- Quick add may appear as a compact button beneath the product information or on deliberate hover, but must remain available to touch and keyboard users.

### Editorial cards

- Use image-first compositions with a clear headline and short excerpt. Allow one large feature and smaller supporting stories to create hierarchy.
- Cards may have square corners or a subtle 4 px radius; use no default shadow. Separate sections with whitespace and imagery, not repeated boxed containers.

### Inputs and filters

- Use white fields with a fine neutral border and a visible label. Keep focus rings distinct from the border and ensure keyboard visibility.
- Category filters are compact text controls or lightly filled rectangular buttons. Show selected state with both color and shape/underline change.
- Search includes an accessible label, clear action, and useful no-results state.

### Status and feedback

- Show inline feedback for availability changes, cart updates, form errors, and order state. Pair each status color with text or an icon and announce dynamic updates accessibly.
- Loading states should preserve the page's image and text geometry to reduce layout shift. Empty states should offer a useful next step back to the catalog.

## Motion

- Use restrained fades or short image transitions when changing a campaign slide or adding an item to the cart. Motion supports browsing and never delays the purchase action.
- Respect `prefers-reduced-motion`; provide a static hero frame and disable nonessential transitions.
- Do not use automatic carousels that move product content unexpectedly. If the campaign hero rotates, provide pause and previous/next controls.

## Responsive Behavior

- **Wide desktop (≥ 1200 px):** keep both compact header rows, centered wordmark, full-width 68–82vh hero, asymmetrical editorial layout, and 3–4 column product grids.
- **Tablet (768–1199 px):** retain the centered wordmark and two-row header while reducing navigation gaps and page gutters; use a hero crop composed for the available width and 2–3 catalog columns.
- **Mobile (< 768 px):** use the single-row compact header and menu drawer; place a full-width campaign image immediately below it, with a deliberate portrait crop or stacked image/text treatment. Use one-column editorial features, touch-scroll occasion/product rails, and 1–2 catalog columns based on legibility. Keep 20 px side gutters for text and 64 px between major sections.
- Never rely on hover to reveal product names, prices, availability labels in Admin, or purchase controls.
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
- Keep product data, price, business availability, and order information honest and legible; never imply inventory quantity.
- Reuse spacing, image ratios, and type roles consistently across the storefront.

### Avoid
- Copying Tam Sơn's logos, brand marks, retail brands, or article content.
- Overdecorating with flower clip-art, petal patterns, gradients, or decorative leaves behind text.
- Treating the page as an image-only mood board; catalog and checkout actions must work as normal ecommerce UI.
- Using invented customer reviews, delivery promises, sourcing claims, contact details, or prices.


