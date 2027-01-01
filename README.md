# Home inventory, kept in your own Google Drive

A small web app that shows what you own and where it is: rooms, boxes, items and photos. It reads a
table in **your** Google Drive, works **offline**, and speaks English, Italian and German. There is no
server and no account with us: this repository holds only the program, never anyone's data.

**[See it with sample data](https://dzogbo.github.io/Inventory-App/)**: open it and tap "Try with sample data".

What you need: a Google account, a GitHub account, and optionally an AI assistant to fill in the table.

## 1. Create the table

1. Download [`template/home-inventory.csv`](template/home-inventory.csv). It has only the column names.
2. In Google Drive, create a Google Sheet called exactly **Home Inventory**.
3. In the sheet choose File → Import → Upload, pick the file, then "Replace spreadsheet". Turn off
   "Convert text to numbers, dates, and formulas", so serial numbers keep their leading zeros.

One row per item. Keep the column names as they are and the data in the first tab. The names are
Italian because the app started in an Italian home:

| Column | What to write |
|---|---|
| `id` | **Required.** Any unique code, such as `1` or `A-001` |
| `nome` | **Required.** Item name. End it with ` ?` if something is still unknown |
| `stato` | Leave empty. `eliminato` hides the row |
| `posizione` | Room, or room and container: `Cellar > Blue box`. Always spell it the same way |
| `cartella` | Link to a Drive folder with this item's photos |
| `quantita` | Number of pieces |
| `marca`, `modello`, `seriale`, `categoria` | Brand, model, serial number, category |
| `condizione` | Condition, in your own words |
| `funziona` | Does it work? `si` yes, `no` no, `parziale` partly, `non_testato` not tested |
| `larghezza_cm`, `profondita_cm`, `altezza_cm`, `peso_kg` | Width, depth, height, weight. Numbers only |
| `stima_min_chf`, `stima_max_chf` | Estimated resale price range, in Swiss francs |
| `scheda_housebook` | Description. First line: the name, which the app skips. Then one point per line, starting with `• ` |
| `da_chiarire` | Open questions, one per line, starting with `- ` |
| `link_ricardo` | Link to a listing on Ricardo, the Swiss marketplace |

Leave a cell empty when you don't know the answer.

## 2. Put the app online

1. Fork this repository.
2. In your fork open Settings → Pages, choose "Deploy from a branch", then `main` and `/ (root)`.
3. After a minute or two your app is at `https://YOUR-NAME.github.io/Inventory-App/`.

On GitHub's free plan the repository has to be public. That is fine for the program, but **never put
your table, photos or exports in it**.

## 3. Let the app read your Drive

1. In the [Google Cloud console](https://console.cloud.google.com) create a project and enable the
   **Google Drive API** (and the **Google Sheets API**, if your sheet has a `Luoghi` tab). You don't need to set up billing.
2. Under Google Auth Platform choose audience **External**, leave it in **Testing**, and add your own
   address as the only test user.
3. Create an OAuth client of type **Web application**. Under "Authorized JavaScript origins" enter
   `https://YOUR-NAME.github.io`, with no path and no final slash.
4. Copy the **client ID**. You don't need the client secret: don't put it anywhere.
5. Open your app on your phone, go to Settings, paste the client ID and tap Update. Google warns that the
   app isn't verified: it is your own.
6. In Chrome choose ⋮ → Add to Home screen.

## Prompts for your AI

**Fill in the table from photos.** Attach the photos of one or more items:

```text
Help me catalogue my belongings in a table. I will send photos and short notes.

Return CSV rows in a code block, without a header, with exactly these columns in this order:
id,stato,nome,categoria,marca,modello,seriale,quantita,condizione,funziona,posizione,larghezza_cm,profondita_cm,altezza_cm,peso_kg,stima_min_chf,stima_max_chf,scheda_housebook,da_chiarire,cartella,link_ricardo

Rules:
- One row per item. Several photos can show the same item: ask me if you are not sure.
- Never guess brand, model, serial number, size or condition. If it is not visible and I did not say
  it, leave the cell empty and add the question to da_chiarire.
- id: continue from the last number I give you. stato: empty. quantita: 1 unless I say otherwise.
- nome: a short name. Add " ?" at the end if da_chiarire is not empty.
- funziona: only si, no, parziale or non_testato. Use non_testato unless I told you.
- posizione: "Room" or "Room > Container", using only names from the list I give you.
- scheda_housebook: the name on the first line, then 3 to 7 facts, one per line, each starting with "• ".
- da_chiarire: one question per line, each starting with "- ".
- stima_min_chf and stima_max_chf: empty, unless I ask for an estimate. Then say what it is based on.
- cartella and link_ricardo: empty, I add the links.
- Put every cell in double quotes, and double any quotes inside a cell.

First ask me for my list of rooms and containers, and for the last id I used.
```

**Set it up, or build your own version.** For a coding assistant that can read this repository:

```text
I want a private home inventory like this project: https://github.com/Dzogbo/Inventory-App
Read its README and code first, then help me set up my own copy, one step at a time.

What it must keep doing:
- My data lives only in my Google Drive: one Google Sheet, one row per item, and one photo folder per item.
- The website holds only the program: no data, keys or personal names in the repository.
- It asks for read-only access to Drive and never changes or deletes anything there.
- It works offline from a copy on my phone, and a failed update never destroys that copy.
- Text from the sheet is shown as plain text, never as HTML.

Before writing code, ask me: which language and currency I use, which rooms and containers I have,
which columns I need or can drop, and whether I want to edit items from the app.
Tell me before each step I have to do myself in GitHub or Google Cloud, and never ask me for passwords
or for the client secret. Test it offline too before you say it is done.
```

Photos you send to an AI service are handled under that service's terms. Check them first if your photos
show private things.

## Good to know

- With only a sheet, the app is read-only: edit the items in Google Sheets. Add, edit and delete buttons appear only when a
  companion bot, not included here, is connected to the sheet.
- Read-only access covers your whole Drive, not just the sheet. Google sign-in lasts about an hour. The
  copy on your phone stays.
- The app doesn't encrypt that copy: your phone's screen lock protects it.
- **Keep / Trash** is saved only on the device. It deletes nothing, and clearing the copy or Chrome's
  data loses your choices.
- The app also reads two optional [HouseBook](https://app.housebook.io/) files from Drive: a CSV export whose
  name contains `HouseBook_My House`, and the rooms in a `data.json` backup. If it finds either one, it
  takes the room names from there and not from your table. This project is not affiliated with HouseBook.

## For developers

Plain HTML, CSS and JavaScript modules, with no build step. `dati.js` reads the data, `drive.js` talks to
Drive, `copia.js` keeps the offline copy, `testi.js` holds the translations and `sw.js` makes the app open
offline. When you change a file, raise the version number in `sw.js`.

## License

[MIT](LICENSE): use, change and share it freely, keeping the copyright notice.
