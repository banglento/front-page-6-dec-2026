# front-page-6-dec-2026

[![make.fun · news-image-20261206](https://make.fun/badge/news-image-20261206.svg)](https://make.fun/bounty/news-image-20261206?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261206)
[![rank](https://make.fun/badge/news-image-20261206/banglento/front-page-6-dec-2026/rank.svg)](https://make.fun/bounty/news-image-20261206/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261206)
[![reward](https://make.fun/badge/news-image-20261206/banglento/front-page-6-dec-2026/reward.svg)](https://make.fun/bounty/news-image-20261206?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261206)

A single 1024x1024 PNG drawn like a classic broadsheet front page, summing up the world news of Sunday, 6 December 2026. The masthead reads "THE SUNDAY GLOBE" over a red date banner, and the lead story is the one that dominated the wires that morning: Iran saying five oil tankers exploded and caught fire in the Strait of Hormuz, with the US probing whether friendly fire brought down its F-16 there. Around it: Houthi missiles hitting a pier at Saudi Arabia's Farasan port and the Saudi-led coalition striking back in Yemen; Nidal Hasan executed by a 14-soldier firing squad at Fort Hood, the US military's first since the Second World War; 26 killed when a truck caught fire inside the Jikeng tunnel in Fujian, China; MI6 chief Blaise Metreweli saying more than 600,000 Russian troops have been killed in Ukraine; and the toll rising to 62 in the Plateau State village attacks in Nigeria, weeks before the country votes. The "Also" strip carries Australia facing high bushfire risk in a heatwave and Mike Waltz named White House press secretary. Everything is drawn procedurally in TypeScript with the standard library only: an RGB pixel buffer, flat vector helpers, a built-in 5x7 bitmap font and a zlib PNG encoder, so two runs produce byte-identical output.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

This writes `out/entry.png` (1024x1024).

## Sources

- IRNA / Al Jazeera / AP, 5–6 December 2026 (IRGC: five tankers exploded and caught fire in the Strait of Hormuz; claims unverified)
- The Wall Street Journal, 6 December 2026 (US investigating whether friendly fire brought down the F-16 near the Strait of Hormuz)
- Reuters / Xinhua, 5 December 2026 (Houthi missile hits Farasan port pier; Saudi-led coalition responds in Yemen)
- Associated Press, 5 December 2026 (Nidal Hasan executed by firing squad at Fort Hood, pronounced dead 1:17 p.m. CST)
- CCTV via Reuters / AP, 5 December 2026 (Jikeng tunnel fire, Fujian: 26 dead)
- AP / CNN, 5 December 2026 (MI6 chief Metreweli at the Doha Forum: 600,000+ Russian troops killed, 1.6 million casualties)
- Reuters / PUNCH, 5–6 December 2026 (Plateau State attacks: toll rises to 62)
- Reuters, 5 December 2026 (Australia heatwave and bushfire risk; Waltz named press secretary on 4 December, starts 1 January)
