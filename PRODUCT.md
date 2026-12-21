# Product

<!-- impeccable:product-schema 1 -->

Facts marked (inferred) come from the code and existing docs and have not been confirmed by the owner.

## Platform

web

## Users

People in Norway, Sweden and Denmark who listen to music on Spotify and like going to concerts, but find out about shows too late (inferred). They set the product up once and mostly meet it as an email in the morning.

## Product Purpose

Concert Radar reads which artists a person listens to on Spotify and looks for concerts by those artists near their city, once a day. New shows arrive by email. Success is a ticket bought in time.

## Positioning

The list is built from the person's own listening and their own distance. There is nothing to browse and no recommendations.

## Capabilities and Constraints

- Reads up to 50 most-played artists and all followed artists. Artists from saved albums are used when those give fewer than five.
- Sources: Ticketmaster and Bandsintown. A show listed by both appears once.
- Coverage: Norway, Sweden and Denmark. Radius: 25, 50 or 100 km, or all three countries.
- Checks once a day, in the morning. "Sync now" is limited to once per five minutes.
- Email is one daily digest or one email per show. No new shows, no email.
- Artists can be hidden. The account and its data can be deleted.
- Spotify access is read-only. Tokens are encrypted in the database.
- Spotify only lets people on the app's allowlist sign in while the app is in development mode (inferred). Sign-in can be refused.
- Some shows have a date but no announced time.

## Brand Commitments

The name Concert Radar. Nothing about the previous look is a commitment.

## Evidence on Hand

No testimonials, user numbers, press or partner logos exist; never invent them. Artist photos come from Spotify for signed-in users only. Example shows on public pages must be fictional and labelled as examples.

## Product Principles

- Say only what the product does.
- The next show comes first.
- Silence is fine: no news means no email.
- The person's own choices (city, distance, hidden artists) always win.

## Accessibility & Inclusion

WCAG 2.2 AA contrast, full keyboard use, reduced motion respected.
