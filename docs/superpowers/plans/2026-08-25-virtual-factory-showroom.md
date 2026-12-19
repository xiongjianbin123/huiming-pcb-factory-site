# Virtual Factory Showroom Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver a same-day, public-facing virtual PCB factory showroom for prospective tenants and Haizhu District government visitors.

**Architecture:** Keep the existing React, React Three Fiber, Zustand and JSON architecture. Add a small public-showroom content module and UI layer around the current 3D scene, reuse the existing equipment instances and camera `flyTo` API, and refine only the three approved hero-machine meshes plus the shared factory shell.

**Tech Stack:** React 18, TypeScript 5.6, Zustand 5, Three.js 0.169, React Three Fiber 8, CSS, Vite 5, Node.js built-in test runner.

**Spec:** `docs/superpowers/specs/2026-08-25-virtual-factory-showroom-design.md`

## Global Constraints

- Public claims are limited to the verified figures `380㎡`, `76`, `11`, and `16`; do not invent capacity, output, quality, investment, customer, certification, or employment figures.
- All 76 equipment records remain individually selectable and retain independent IDs and runtime data; machines of the same model share geometry.
- Today refine only Yamaha YS12 (`1.254 × 1.440 × 1.445m`), Desen Classic1008 (`1.140 × 1.360 × 1.505m`), and HELLER 1809EXL (`4.650 × 1.520 × 1.600m`).
- Do not re-enable any rejected single-image AI-generated GLB from `scripts/offline3d/out`.
- Public UI must not expose local absolute paths, contracts, invoices, calibration documents, internal credentials, or MOM tokens.
- Government achievements mode is public; internal administration remains behind the existing demo authentication gate.
- Preserve all pre-existing dirty-worktree edits and avoid unrelated refactors.

---

### Task 1: Public showroom content contract

**Files:**
- Create: `src/showroom/content.ts`
- Create: `tests/showroom-content.test.mjs`
- Modify: `package.json`

**Interfaces:**
- Produces: `TOUR_STOPS: TourStop[]`, `PUBLIC_METRICS: PublicMetric[]`, `GOVERNMENT_THEMES: GovernmentTheme[]`, and `getTourStop(index: number): TourStop`.
- `TourStop` contains `id`, `order`, `name`, `kicker`, `description`, `equipmentId`, `durationSeconds`, `camera.position`, and `camera.target`.

- [ ] **Step 1: Write the failing contract test**

```js
test('showroom content exposes eleven ordered public tour stops', async () => {
  const source = await readFile(new URL('../src/showroom/content.ts', import.meta.url), 'utf8');
  const ids = [...source.matchAll(/id: 'TOUR-(\\d{2})'/g)].map((match) => Number(match[1]));
  assert.deepEqual(ids, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  assert.doesNotMatch(source, /\/Users\/|合同|发票|校准证书|Bearer\s/i);
});
```

- [ ] **Step 2: Run the test and verify RED**

Run: `node --test tests/showroom-content.test.mjs`
Expected: FAIL because `src/showroom/content.ts` does not exist.

- [ ] **Step 3: Add the minimal typed content module**

```ts
export interface TourStop {
  id: `TOUR-${string}`;
  order: number;
  name: string;
  kicker: string;
  description: string;
  equipmentId: string;
  durationSeconds: number;
  camera: { position: [number, number, number]; target: [number, number, number] };
}

export function getTourStop(index: number): TourStop {
  return TOUR_STOPS[Math.max(0, Math.min(index, TOUR_STOPS.length - 1))];
}
```

Populate the eleven approved steps in this order: 上板、锡膏印刷、贴片、回流焊、AOI、插件、波峰焊、装配、FCT、ICT、包装. Use only the matching existing equipment IDs `SZ-PROD-001`, `002`, `004`, `007`, `009`, `011`, `012`, `016`, `037`, `036`, and `018`.

- [ ] **Step 4: Run the contract test and build**

Run: `node --test tests/showroom-content.test.mjs && npm run build`
Expected: PASS; Vite production build completes.

### Task 2: Public entrance and mode model

**Files:**
- Create: `src/components/ShowroomEntrance.tsx`
- Create: `src/components/GovernmentShowcase.tsx`
- Modify: `src/App.tsx`
- Modify: `src/store/appStore.ts`
- Modify: `src/components/TopBar.tsx`
- Modify: `src/components/AuthGate.tsx`
- Modify: `src/styles/layout.css`

**Interfaces:**
- Consumes: `PUBLIC_METRICS`, `GOVERNMENT_THEMES` from Task 1 and `useAppStore.flyTo`.
- Produces: public modes `display | government | admin`, `entranceOpen: boolean`, and actions `enterShowroom()`, `openEntrance()`.

- [ ] **Step 1: Extend the contract test with public-mode assertions and verify RED**

```js
const store = await readFile(new URL('../src/store/appStore.ts', import.meta.url), 'utf8');
assert.match(store, /export type AppMode = 'display' \| 'government' \| 'admin'/);
assert.match(store, /entranceOpen:/);
```

Run: `node --test tests/showroom-content.test.mjs`
Expected: FAIL because `government` and `entranceOpen` are missing.

- [ ] **Step 2: Implement the smallest state and access change**

Change `AppMode` to `display | government | admin`. `AuthGate` returns children for `display` and `government`, and only renders the login form for `admin`. Keep the existing demo-login behavior unchanged.

- [ ] **Step 3: Implement the entrance and government panels**

`ShowroomEntrance` overlays the live 3D scene with the approved bright presentation copy, the four verified metrics, a primary `开始 90 秒导览` button, a secondary `自由探索` button, and a government-results entry. `GovernmentShowcase` shows the four themes: 基地建设、产线能力、质量工艺、数字化基础, with no unverified performance claims.

- [ ] **Step 4: Connect the components and verify**

Run: `node --test tests/showroom-content.test.mjs && npm run build`
Expected: PASS; only admin triggers the login overlay.

### Task 3: Eleven-stage guided tour

**Files:**
- Create: `src/components/GuidedTour.tsx`
- Modify: `src/store/appStore.ts`
- Modify: `src/App.tsx`
- Modify: `src/components/ReportBar.tsx`
- Modify: `src/styles/layout.css`

**Interfaces:**
- Consumes: `TOUR_STOPS`, `getTourStop`, `flyTo`, `select`, and `setSopStep`.
- Produces: `tourActive`, `tourIndex`, `tourPaused`, `startTour()`, `pauseTour()`, `resumeTour()`, `goToTourStop(index)`, `endTour()`.

- [ ] **Step 1: Add failing tour-state assertions**

```js
assert.match(store, /tourActive:/);
assert.match(store, /startTour:/);
assert.match(store, /goToTourStop:/);
assert.match(store, /endTour:/);
```

Run: `node --test tests/showroom-content.test.mjs`
Expected: FAIL because guided-tour state does not exist.

- [ ] **Step 2: Add minimal deterministic tour state**

State transitions are explicit: `startTour()` sets index `0`, active `true`, paused `false`, and closes the entrance; `goToTourStop(index)` clamps through `getTourStop`; `endTour()` clears active state and SOP highlighting. Do not add background services.

- [ ] **Step 3: Build the guided-tour overlay**

On each active index change, call `flyTo(stop.camera)`, `select(stop.equipmentId)`, and set the matching process highlight. Advance automatically after `durationSeconds`, while buttons provide 上一步、暂停/继续、下一步、退出. Display `01 / 11`, the process name, a short public explanation, and a horizontal process pulse line.

- [ ] **Step 4: Verify tour contract and production build**

Run: `node --test tests/showroom-content.test.mjs && npm run build`
Expected: PASS with no TypeScript errors.

### Task 4: Bright factory shell and three hero machines

**Files:**
- Modify: `src/three/SceneLighting.tsx`
- Modify: `src/three/factoryMeshes.ts`
- Modify: `public/data/equipment.json`

**Interfaces:**
- Consumes: existing `buildFactoryShell()` and `buildEquipmentMesh(eq)` APIs.
- Produces: brighter cleanroom lighting and recognizable procedural silhouettes for Desen DSP-1008, Yamaha YS12, and HELLER 1809EXL without changing scene callers.

- [ ] **Step 1: Add failing dimension assertions**

```js
const equipment = JSON.parse(await readFile(new URL('../public/data/equipment.json', import.meta.url)));
assert.deepEqual(equipment.find((item) => item.id === 'SZ-PROD-002').sizeM, [1.14, 1.505, 1.36]);
assert.deepEqual(equipment.find((item) => item.id === 'SZ-PROD-004').sizeM, [1.254, 1.445, 1.44]);
assert.deepEqual(equipment.find((item) => item.id === 'SZ-PROD-007').sizeM, [4.65, 1.6, 1.52]);
```

Run: `node --test tests/showroom-content.test.mjs`
Expected: FAIL because current hero-machine dimensions are generic.

- [ ] **Step 2: Correct only the three shared-model dimensions**

Apply the same YS12 dimensions to `SZ-PROD-004` and `SZ-PROD-005`. Reposition neighbors only where needed to prevent overlap. Preserve IDs, zones, categories, and equipment count.

- [ ] **Step 3: Refine shell and hero silhouettes surgically**

Set a bright neutral background and fog, stronger white ambient/hemisphere light, reflective gray epoxy, rectangular ceiling light panels, restrained ducts and columns. Remove the repeated top hazard stripe and oversized brand sign from the shared common-detail path. For hero devices add only recognizable large forms: Desen front aperture/control arm, YS12 feeder banks/front dark window, HELLER long segmented tunnel/exhaust stacks/control console.

- [ ] **Step 4: Verify data and build**

Run: `node --test tests/showroom-content.test.mjs && npm run build`
Expected: PASS; equipment count remains exactly 76.

### Task 5: Public equipment card and browser acceptance

**Files:**
- Modify: `src/components/EquipmentCard.tsx`
- Modify: `src/styles/layout.css`
- Modify: `tests/showroom-content.test.mjs`

**Interfaces:**
- Consumes: existing equipment, zone, SOP and public mode state.
- Produces: a public-safe card containing device name, brand, model, ID, zone, process, role, description and manual file names only.

- [ ] **Step 1: Add a failing public-safety source assertion**

```js
const card = await readFile(new URL('../src/components/EquipmentCard.tsx', import.meta.url), 'utf8');
assert.doesNotMatch(card, /contracts|calibration_certs|purchaseTime|ownership/);
assert.match(card, /公开资料/);
```

Run: `node --test tests/showroom-content.test.mjs`
Expected: FAIL because the current card exposes internal commercial and calibration fields.

- [ ] **Step 2: Replace the public card sections**

Keep selection, camera focus and runtime status. Remove public rendering of supplier, purchase time, batch, ownership, contracts and calibration records. Render matched manual names without `path`; if none match, show `暂无可公开的设备手册`.

- [ ] **Step 3: Run automated verification**

Run: `node --test tests/showroom-content.test.mjs && npm run build`
Expected: PASS; build output contains no absolute source paths.

- [ ] **Step 4: Run browser acceptance at 1440 × 900**

Start: `node_modules/.bin/vite --host 127.0.0.1`

Verify in a real browser:
1. Homepage immediately shows the main line and the approved bright visual direction.
2. Primary action starts at 01/11 and next/previous/pause/exit all work.
3. Tour reaches all eleven named processes and focuses the expected equipment.
4. Yamaha YS12, Desen DSP-1008, and HELLER 1809EXL are visually distinguishable.
5. An arbitrary production and inspection device both open independent cards.
6. Government achievements mode opens without login and shows only `380㎡ / 76 / 11 / 16` verified figures.
7. Admin mode still requires the demo login.

- [ ] **Step 5: Capture final evidence**

Capture screenshots for homepage, mid-tour, each of the three hero devices, public government mode, and admin login. Record the final build result and any remaining fidelity limitations in the handoff.
