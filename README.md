# Ecoquest

A browser-based, Minecraft-inspired environmental survival game built with Three.js. Explore the village, restore nature, and complete 50 eco-challenges across five seasonal levels.

## Play

Live game: [ecoques.vercel.app](https://ecoques.vercel.app)

## Run locally

Serve this folder over HTTP, then open the local address in a browser. For example:

```powershell
python -m http.server 8080
```

Open `http://localhost:8080`. Three.js is loaded from jsDelivr using the import map in `index.html`, so an internet connection is required.

## Controls

- **W A S D** — Move
- **Mouse** — Look around
- **Space** — Jump
- **E** — Gather, repair, harvest, or talk
- **P** — Pick up litter
- **T** — Recycle carried litter at a marked bin
- **F** — Eat
- **N** — Sleep at night near a house
- **B** — Open the building workshop

Progress is saved in the browser's local storage.
