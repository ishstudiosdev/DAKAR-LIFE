# Product

<!-- impeccable:product-schema 1 -->

## Platform
web

## Product Purpose
Dakar Life is a French-language browser life simulation set in a fictional, condensed Dakar. Players manage needs, work, explore, customize a home and character, and pursue a life in the city.

## Capabilities and Constraints
The existing Next.js / React / PixiJS game supports a saved local solo game and optional connected services. Extend the current branch with six connected systems: careers, NPC relationships, owned businesses, recurring events, personal/neighborhood projects, and social expression/cooperation. Existing saves must remain usable. Clearly distinguish local exchange from live multiplayer. No new paid dependencies or required external account for solo progression.

## Brand Commitments
The user requested a Dakar/Senegal feel throughout. Use existing districts and people, French interface copy, local trades, food, music and neighborhood life. Preserve the existing game art and controls.

## Product Principles
- Give routine activities a visible long-term purpose.
- Let different careers and business choices produce different experiences.
- Keep earned progress across breaks; recurring events return.
- Keep the browser responsive and load secondary interfaces on demand.

## Evidence on Hand
lib/city-activities.ts, lib/first-day.ts, lib/isometric-world.ts and components/isometric/life-world.tsx define the incumbent game. Remote synchronization for the new local progression is outside the existing data contract; do not imply it exists.
