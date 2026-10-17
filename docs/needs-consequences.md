# Needs and consequences

Needs affect daily productivity. The reference is Whiteout Survival's welfare/productivity/recovery loop; Dakar Life uses personal routines and community help.

| Need | Below 40 | Below 20 | Below 10 |
| --- | --- | --- | --- |
| Food | Salary -10%; walking slightly slower | Salary -25%; walking slower | No new shifts |
| Energy | Work takes longer; walking slower | Stronger work and walking slowdown | No new shifts |
| Hygiene | Salary and work speed reduced | Stronger reductions | Combined with food or energy below 20: unfit for work |
| Mood | Less XP; longer shifts | Stronger XP and speed penalties | Strongest morale penalty |
| Social | Less XP; longer shifts | Stronger XP and speed penalties | Strongest morale penalty |

Mood and social use the worse of their two penalties. Physical penalties combine with morale penalties; walking always stays at least 55% of normal, so recovery remains reachable. Restoring the relevant needs immediately removes penalties. All five at 70 or above award +10% salary and XP.

A shift consumes 12 energy, 8 food, 4 mood, 3 hygiene and 2 social. Salary, XP and duration are quoted and locked at its start. Completing a shift grants that quote even if a passive decay tick changes the needs during work. New shifts check current needs again. Costs clamp at zero; recovery actions remain available when work is blocked.

The HUD shows condition, current pay and XP percentages, and a details panel with individual causes, walking speed, expected shift duration and recovery controls. Work buttons show actual quoted rewards and duration, or the reason work is blocked.

Rest and shower at home are free. Taking a break and calling a loved one are free five-second activities, available anywhere, that restore mood and social respectively. At home, a player with food below 20 and less than 500 VCFA receives a free 30-point solidarity meal. This has no money payout or sale value. Regular meals still cost money. A player with zero needs and zero balance can recover and work again.

Passive decay only runs for joined players in visible tabs. There is no offline catch-up, permanent illness or permanent character loss. Existing saves require no new fields or database migration.

Source: [Google Play's Whiteout Survival Chief Orders guide](https://play.google.com/store/apps/editorial?hl=en_IE&id=mc_games_editorialevergreen_whiteout_survival_all_about_chief_orders_postinstall_fcp).

Validation: `node scripts/test-needs-effects.cjs` and `npm run build`.
