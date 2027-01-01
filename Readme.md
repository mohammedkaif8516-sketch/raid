```markdown
# 🐉 Broodisle

A stylized 3D browser-based dragon sanctuary, breeding, and open-world exploration game built with **Three.js**, **Vanilla JavaScript (ES Modules)**, and **Vite**.

Every 3D model, island, particle effect, UI texture, and Web Audio sound effect is generated procedurally—zero external asset packs required.

---

## ✨ Key Features

- **100% Procedural 3D World & Audio:** Stylized low-poly storybook environments (`flatShading: true`), steady harmonic animations, Canvas-generated textures, and synthesized Web Audio SFX.
- **Dragon Raising, Breeding & Storage:** Hatch, bond with, feed, fly, and level up dragons across elemental biomes. Inspect **Mystery Bred Eggs** at the **Purple Breeding Nest** (`?` aura) and store up to 8 eggs on the **8-Branch Egg Cradle Tree**.
- **Interconnected Outer Isles:** Explore distinct regions whose mechanics feed into one another—forage seeds across the world, grow renewable rare treats in **Sporeglow Marsh**, brew Dragon Elixirs at **Blossom Terraces**, and awaken the **Magical Forest** for permanent Dragon Blessings.
- **In-Game Codex & Objectives:** Live-tracked Story Chapters, **9 Outer Isles Objectives** with claimable rewards, and an integrated **Field Guide** with coordinates, seed locations, and recipes.
- **Desktop & Mobile Landscape Support:** Full keyboard/mouse controls plus responsive mobile landscape touch controls (virtual joystick, thumb action buttons, compact raid countdown pill, and touch-scrollable modals).
- **Auto-Saving Persistence:** Automatic `localStorage` saves with safe schema migration across updates.

---

## 🗺️ World Regions & Systems

| Region | Coordinates | Highlights & Gameplay Loop |
| :--- | :--- | :--- |
| **Home Village & Elemental Biomes** | Center `(0, 0)` | Core sanctuary, 7 elemental biomes, Starlight Cave, Waterfall Cave (Tidewater Market), Lumina Hollow, Raider Defense, **Purple Breeding Nest**, and **8-Branch Egg Cradle Tree**. |
| **🍂 Slumbering Sanctuary** | East `(148, 42)` | Golden-autumn isle featuring the 52m **Great Hibernation Cavern** with 12 element-matched nests. Hibernating dragons freeze stats and free up active roster slots. |
| **🍄 Sporeglow Marsh** | West `(-132, -24)` | Bioluminescent giant mushroom forest with mossy greenhouse ruins and a **6-Plot Rare Treat Garden**. Planting uses 1 treat from your bag (`Honey Apple`, `Frostberry`, `Moonshroom`, or `Starlight Fruit`) and harvests `+2` after 45 seconds. |
| **🌸 Blossom Terraces** | North `(24, -148)` | 3-tier sakura ridge with red torii gates, *tōrō* lanterns, a koi pond with a curved footbridge, and the hilltop **Tea Pavilion**. Brew **Sunbloom Tea** (Full Heal +25 Bond), **Frostwind Brew** (Full Stamina/Mood +55 XP), and **Starlight Elixir** (+130 XP + Full Restore). |
| **🌿 Magical Forest** | South `(-10, 158)` | Vast 68m 4-zone enchanted woodland: **Rune-Gate Glade** (NPC Sylvan Keeper Veyra), **Whispering Brook & Fairy Ring** (fast-travel to/from Home Village `(-16, 14)`), **Elder World-Tree**, and **Sunken Rune Ruins**. Catch 8 drifting **Arcane Wisps** for Wisp Essence, awaken **3 Ancient Rune Stones**, and bestow **Swiftwing**, **Heartwood**, or **Starweaver Blessings** at the **Arcane Enchantment Altar**. |

---

## 🎮 Controls

### Desktop
- **Move / Fly:** `W` `A` `S` `D` or Arrow Keys
- **Camera Orbit:** Click + Drag / Mouse Move
- **Interact:** `E` (NPCs, nests, garden plots, tea pavilion, rune stones, wisps, fairy rings, altar)
- **Fullscreen:** `F`
- **Modals / Codex / Map / Settings:** Top HUD buttons

### Mobile (Landscape)
- **Move / Fly:** Left virtual thumb joystick
- **Camera:** Drag on open screen area
- **Interact & Actions:** Right-side thumb buttons
- **Graphics & UI:** Automatically scales down particle counts and extra point lights on mobile viewports (`<= 1024px` width or `<= 540px` height) and uses compact, touch-scrollable modals (`82dvh` max height).

---

## 🛠️ Tech Stack & Project Structure

- **Renderer:** [Three.js](https://threejs.org/)
- **Bundler / Dev Server:** [Vite](https://vitejs.dev/)
- **Language:** Vanilla JavaScript (ES Modules) + CSS3
- **Audio:** Procedural Web Audio API

```text
broodisle/
├── index.html
├── package.json
├── vite.config.js
└── src/
    ├── main.js                   # Game loop, input wiring, interaction handlers & HUD callbacks
    ├── core/
    │   └── state.js              # localStorage persistence & safe schema migrations
    ├── data/
    │   ├── dragons.js            # Elements, traits, and dragon definitions
    │   ├── landmarks.js          # World landmark registry & discovery coordinates
    │   └── outerObjectives.js    # 9 Outer Isles Objectives & Codex Field Guide lore
    ├── world/
    │   ├── terrain.js            # Procedural heightmap & island plateau generation
    │   ├── landmarks.js          # World region composer & update/dispose lifecycle
    │   ├── eggTree.js            # Purple Breeding Nest & 8-Branch Egg Cradle Tree
    │   ├── slumberRegion.js      # Slumbering Sanctuary & Great Hibernation Cavern
    │   ├── sporeglowMarsh.js     # Sporeglow Marsh & 6-Plot Rare Treat Garden
    │   ├── blossomTerraces.js    # Blossom Terraces & Hilltop Tea Pavilion
    │   └── magicalForest.js      # Magical Forest (4 sub-zones, Wisps, Runes, Altar, Fairy Ring)
    └── ui/
        ├── hud.js                # HUD, Codex, Garden, Tea Pavilion, Altar & Egg modals
        └── styles.css            # Desktop + Mobile Landscape responsive styles

```

---

## 🚀 Getting Started

### Prerequisites

* **Node.js** `v18+` and **npm**

### Install & Run Locally

```bash
# Install dependencies
npm install

# Start Vite development server
npm run dev

```

### Build for Production

```bash
# Generate static production bundle in dist/
npm run build

# Preview production build locally
npm run preview

```

### Deployment

Broodisle compiles to a static `dist/` folder and can be deployed directly to **Cloudflare Pages**, **Netlify**, or **Vercel**:

* **Build command:** `npm run build`
* **Output directory:** `dist`

---

## 🧩 Modular Patch Workflow

Broodisle is expanded using idempotent Node.js patch scripts (`patch-phaseN-*.js`). Every patch script supports `--dry-run` so you can preview diffs before writing:

```bash
# 1. Preview changes safely
node patch-phase14-magical-forest.js --dry-run

# 2. Apply the patch
node patch-phase14-magical-forest.js

# 3. Verify idempotency (should report already applied / nothing to do)
node patch-phase14-magical-forest.js --dry-run

# 4. Verify production build
npm run build

```

---

## ⚙️ Graphics Presets & Performance

Switch between **Low**, **Medium**, and **High** graphics presets in the in-game Settings menu:

* Toggles shadow maps and dynamic point lights.
* Automatically halves ambient particles (sleep motes, fireflies, spores, sakura petals, forest motes) on mobile or low-graphics presets for steady framerates.

---

## 📄 License

This project is open for personal and educational use. Feel free to customize and expand your own islands!

```

<FollowUp label="Want me to add offline PWA support (manifest + service worker) and update the README for it?" query="Add offline PWA support (manifest and service worker) to Broodisle using a dry-run patch script."/>

```