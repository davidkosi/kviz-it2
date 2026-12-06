# kviz-it2

IT2 kviz (varjenje) z lestvico in radiem. Teče na Cloudflare Workers.

- `public/` – stran: index.html, questions.js, img/
- `src/worker.js` – `/api/lb` je lestvica (Workers KV), vse ostalo so datoteke iz `public/`
- `wrangler.toml` – nastavitve; KV namespace `LB` Wrangler ustvari sam ob prvem deployu

## Objava prek Cloudflare (brez terminala)
1. Cloudflare → **Workers & Pages → Create → Import a repository** → izberi `davidkosi/kviz-it2`.
2. Ime projekta pusti `kviz-it2` (mora se ujemati z `name` v wrangler.toml), deploy ukaz `npx wrangler deploy`.
3. Vsak push na `main` stran samodejno posodobi.

## Iz terminala
```
npm install
npx wrangler login
npx wrangler deploy
```
Lokalni test: `npx wrangler dev` → http://localhost:8787

## Urejanje vprašanj
Vprašanja in odgovori so v `public/questions.js`.
