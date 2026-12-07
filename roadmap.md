# Roadmap

## Redesign — ANIME poster, full games, FLINT (branch `redesign/anime-full-games`, not merged)
- [x] Merchant TON address changed to the owner-provided address; payment tests updated and passing.
- [x] Currency renamed STON/HPO → FLINT (FLNT); app name stays STONE. Price query key now includes "FLNT" plus both contract addresses so cached prices cannot cross currencies.
- [x] ANIME/Mikasa poster redesign: vivid red `#e10600`, cream type, black ink, gold accent via shared tokens; game start/pause/game-over screens use the red poster field.
- [x] All 15 arcade games rebuilt as full games: 3 lives, levels, enemies/obstacles, pickups, combos, start/pause/game-over screens, best scores. Seeded replay verification unchanged.
- [x] Exposed Telegram bot token removed from README (rotate it in BotFather — it was public); `.env` untracked and gitignored.
- [ ] Complete a real wallet connection and TON transfer — blocked: requires the owner's wallet approval and funded TON balance.

- [x] Repair wallet connection configuration and verify the wallet selection flow.
- [x] Repair broken game cover images and verify all fifteen covers load.
- [x] Review TON transfer construction and run payment validation tests (40 tests passed).
- [ ] Complete a real wallet connection and TON transfer — blocked: requires the owner's wallet approval and funded TON balance.

- [x] Replace the shared design and page layouts with clean editorial red/cream/black typography inspired by the three uploaded references.
- [x] Show the new nine duck collectible posters with clear prices and honest pending-payment states.
- [x] Add and exercise fifteen distinct canvas arcade games, with seeded server replay and capped rewards.
- [x] Enforce one verified, single-use games ad before each rewarded start; keep paid/practice access clearly separated.
- [x] Show the global withdrawal date: 10 December 2026 at 04:19 UTC (three days after the owner clarification); never imply that fees guarantee a payout.
- [ ] Verify admin task add/edit/delete end-to-end — blocked: no authorized session can be supplied for this external Supabase project; validation and permission tests pass.
- [x] Check phone/desktop pages, media, relevant tests and save changes.

- [x] Replace the merchant TON address with the owner-provided address across all payment flows and test the exact destination.

## External blockers
- Existing Monetag zone retained; provider confirmation is not configured, so rewarded play stays inactive and only practice is available.
- Live Telegram rewards, funded TON payments and NFT/payout delivery need authorized real-service sessions; do not claim tested without them.

## Import from utya-miner (Dec 2026)
- [x] Copy code, install dependencies, create database tables in the connected database.
- [x] Re-upload media to this project; 36 unused legacy files removed.
- [ ] Connect the Telegram bot: token saved; verification and webhook move wait on publishing (public address) and owner approval of the switch.
- [ ] After publishing: replace the old address utya-miner.lovable.app in bot.ts and tonconnect.ts with the new one.
- [x] Existing player records: skipped by the owner; app starts empty (can import later from exports).
- [ ] MONETAG_POSTBACK_SECRET for rewarded ads — waits on the owner.

## Glass redesign + horses (Dec 2026)
- [x] Black/white glass look on all pages with the 3D glass cube hero on home (in-game canvases keep their own colours).
- [x] Replace duck characters with elegant horse art and names (15 game cover screenshots still show the old gameplay captures).
- [ ] Replace FLNT with a coin the owner picks — waits on the owner's choice (Notcoin, DOGS, Catizen, Hamster, USDT, TON all declined).
- [x] Welcome gift: every new player gets $20 worth of the coin once, with a one-time welcome screen.
- [x] Remove the 'Withdrawals scheduled' notice from the wallet page (owner request).
- [x] Re-ask the gift and coin questions with different coins (owner rejected the listed ones twice).
- [ ] Make the $20 welcome gift really withdrawable (owner's choice) — blocked: no payout service exists yet; needs the owner's funded payout wallet and the final coin. Until then the app must not promise a cash withdrawal.
