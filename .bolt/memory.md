# Project memory

## Product intent & audience

- E-commerce storefront (multi-category: electronics, home & kitchen, clothing, footwear, skincare, books, fitness, toys, watches, bags).
- Homepage drives shoppers to category pages via banner CTAs; consumers of real product imagery, not placeholders.

## Brand personality & voice

- Clean, mainstream retail tone; approachable and product-forward (inferred from hero/banner + category structure).

## Visual design & UX direction

- Hero carousel: real photos with a dark gradient overlay behind slide text so titles and "Shop now" button stay readable (fix for text-over-image collision).
- Featured Brands row uses styled text badges instead of broken logo images — prefer text badges over external logo assets.
- All 36 product cards use real on-topic photos from Pexels (stored in DB), no gray placeholders.
- Not-found page includes both "Back to Home" and a "Go Back" button.

## Decisions, constraints & rationale

- Legacy `.html` banner links caused 404s on "Shop now"; all banners now link to in-app category routes (Electronics, Home & Kitchen, Clothing). All homepage links (Today's Deals, Best Sellers, brands) route internally.
- Brand links in the brands strip filter products rather than dead-linking.
- Product/banner images and links are stored in the database (updated via migrations), not hardcoded in components.
- Build passes after changes; deployment retry advised when fixes land.

## Open questions & assumptions

- Deployment/retry success after these fixes is unconfirmed — verify live behavior post-deploy.
- Exact design system (colors, typography, component library) not yet established; inferred defaults only.
- Brand logo assets unavailable; text badges are a stand-in — real logos may be wanted later.