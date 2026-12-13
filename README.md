# Training Planner · Fotbal

Aplicație web (PWA) pentru antrenori: calendar, antrenamente, bibliotecă de exerciții și tablă tactică.

## Ce e nou în versiunea 2
- **Tabla tactică nouă** (SVG, se vede clar pe orice ecran):
  - Terenuri: întreg, vertical (pentru telefon), jumătate, treime/careu, suprafață liberă.
  - Unelte ca în Match Analyst: Mută, Pasă (săgeată), Alergare (punctată), Conducere (ondulată), Linie, Creion, Zonă, Oval, Text, Radieră; 6 culori.
  - Săgețile se curbează trăgând de punctul din mijloc; se pot inversa, îndrepta sau schimba tipul.
  - Materiale vectoriale: jucători (echipa A/B, portar, joker, antrenor, cu număr), minge, mingi, con, farfurioară, jalon, cerc, scăriță (număr de trepte reglabil), gărduleț, manechin, stegulet, poartă, poartă mică.
  - Fiecare element se mută, se rotește (↻), se mărește (⤡), își schimbă culoarea, se duplică.
  - Cadre + ▶ animație (pașii exercițiului), Înapoi/Înainte, poză PNG (partajare pe telefon), ecran întreg.
  - Salvare direct în biblioteca de exerciții; desenul apare în bibliotecă, la antrenamente și la imprimare.
- Bibliotecă cu miniaturi, filtre pe categorii, durată / jucători / spațiu / puncte de coaching.
- Antrenamente cu exerciții din bibliotecă (ordine + minute), fișă imprimabilă / PDF cu desenele.
- Calendar lunar adevărat, pagină de start cu săptămâna curentă și următorul antrenament.
- Copie de siguranță: descarcă / încarcă toate datele (JSON).
- Navigare jos pe telefon.

## Fișiere
- `index.html` – structura paginilor
- `style.css` – aspectul
- `board.js` – tabla tactică și desenarea diagramelor
- `app.js` – datele și paginile
- `sw.js`, `manifest.webmanifest`, `icons/icon.svg` – instalare și funcționare offline

## Date
Totul se salvează în browserul dispozitivului (localStorage), pe aceleași chei ca versiunea 1
(`ftp_sessions`, `ftp_exercises`), deci antrenamentele vechi rămân. Tabla în lucru se păstrează în `ftp_board`.

## Pornire
Se poate deschide direct `index.html`. Pentru instalare ca aplicație și offline, publică folderul pe HTTPS
(de ex. Cloudflare Pages) sau rulează local `python -m http.server 8000`.
