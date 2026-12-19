# V5 Equipment Quality Ratchet Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Raise the ten approved hero machines at least 15 points above the V4 quality baseline without regressing public messaging, interaction, build integrity, or frame-rate stability.

**Architecture:** Keep the existing React, React Three Fiber, Zustand, JSON, `EquipmentAssetMesh` and procedural fallback architecture. Extend the pure visual-profile and camera contracts first, then refine equipment families one at a time inside the existing `factoryMeshes.ts` dispatch, with fixed browser views and an evidence-backed public label for every hero machine.

**Tech Stack:** React 18, TypeScript 5.6, Three.js 0.169, React Three Fiber 8, Zustand 5, Vite, Node.js built-in test runner, OpenAI Sites.

**Spec:** `docs/superpowers/specs/2026-08-25-v5-equipment-quality-ratchet-design.md`

## Global Constraints

- V5 changes only the ten approved hero machines and the shared review camera; it does not add CRM, quoting, booking, chat, or administration features.
- V5 must score at least 15 points above the fixed V4 baseline, and no quality category may score below V4.
- Preserve all 76 independent equipment records, 11 process stages, 16 zones, equipment IDs, positions, states, and SOP relationships.
- Exact-model and type-substitute labels remain explicit; never present a type reference as the installed exact machine.
- Keep `EquipmentAssetMesh` GLB-first with procedural fallback. Do not enable the rejected single-image AI GLBs.
- Public output must not contain local absolute paths, contracts, procurement data, credentials, or internal acceptance wording.
- A fixed browser view comparison is required before a machine family can replace its V4 geometry.
- Preserve unrelated dirty-worktree changes. Stage and commit only files listed in the active task.
- The publish repository remains a sanitized copy. Run its public-data tests before every deployment.

---

### Task 1: Freeze the V5 visual contract and fixed review views

**Files:**
- Modify: `src/three/equipmentVisualProfiles.ts`
- Modify: `src/showroom/equipmentCamera.ts`
- Modify: `tests/equipment-showcase.test.mjs`
- Create: `docs/visual-acceptance/v4-hero-baseline.md`

**Interfaces:**
- Consumes: existing `EquipmentVisualProfile`, `getEquipmentVisualProfile(id)`, and `getEquipmentReviewPose(eq)`.
- Produces: `EquipmentReviewView`, `getEquipmentReviewPose(eq, view)`, and visual profiles for all ten hero IDs.

- [ ] **Step 1: Add failing tests for the ten visual profiles**

Add this assertion to `tests/equipment-showcase.test.mjs`:

```js
const expectedProfiles = {
  'SZ-PROD-002': ['front-observation-window', 'blue-lit-print-chamber', 'side-mounted-monitor', 'board-pass-through', 'lower-service-doors'],
  'SZ-PROD-004': ['dark-front-window', 'front-feeder-bank', 'side-mounted-monitor', 'feeder-reels'],
  'SZ-PROD-007': ['nine-zone-low-profile-body', 'end-control-console', 'board-pass-through'],
  'SZ-PROD-019': ['inline-inspection-window', 'side-mounted-monitor', 'board-pass-through'],
  'SZ-PROD-009': ['aoi-inspection-window', 'front-service-doors', 'side-mounted-monitor', 'board-pass-through'],
  'SZ-PROD-012': ['wave-process-sections', 'inspection-window', 'end-control-console', 'board-pass-through'],
  'SZ-PROD-023': ['loader-module', 'coating-module', 'curing-module', 'unloader-module'],
  'SZ-PROD-031': ['shielded-door', 'xray-warning', 'side-control-console'],
  'SZ-INSP-061': ['cmw-front-panel', 'rf-connectors', 'rack-handles'],
  'SZ-INSP-066': ['environment-window', 'door-latch', 'temperature-controller', 'lower-machine-bay'],
};

for (const [id, features] of Object.entries(expectedProfiles)) {
  assert.deepEqual(getEquipmentVisualProfile(id)?.features, features, id);
}
```

- [ ] **Step 2: Add failing tests for fixed camera views**

Replace the single-pose camera assertion with:

```js
for (const view of ['front', 'left-front', 'right-front', 'line']) {
  const pose = getEquipmentReviewPose(base, view);
  assert.ok(pose.target[1] > 0.7, `${view} targets the operator area`);
  assert.ok(Math.hypot(pose.position[0] - 10, pose.position[2] - 4) > 3.1,
    `${view} frames the complete machine`);
}

const front = getEquipmentReviewPose(base, 'front');
assert.ok(Math.abs(front.position[0] - 10) < 0.01);
assert.ok(front.position[2] < 4);

const left = getEquipmentReviewPose(base, 'left-front');
const right = getEquipmentReviewPose(base, 'right-front');
assert.ok(left.position[0] > 10);
assert.ok(right.position[0] < 10);
```

- [ ] **Step 3: Run the focused test and verify RED**

Run: `node --test tests/equipment-showcase.test.mjs`

Expected: FAIL because seven profiles are missing and `getEquipmentReviewPose` does not accept named views.

- [ ] **Step 4: Extend the pure visual-profile contract**

Add the exact feature arrays from Step 1 to `PROFILES` in `src/three/equipmentVisualProfiles.ts`. Keep HELLER's existing `heatedZones: 9` and `axis: 'x'` fields.

- [ ] **Step 5: Implement named camera views**

Use this public signature in `src/showroom/equipmentCamera.ts`:

```ts
export type EquipmentReviewView = 'front' | 'left-front' | 'right-front' | 'line';

export function getEquipmentReviewPose(
  eq: ReviewableEquipment,
  view: EquipmentReviewView = 'left-front',
): { position: [number, number, number]; target: [number, number, number] };
```

Map view offsets to `0`, `0.18`, `-0.18`, and `0.3` times the calculated distance respectively. Preserve local negative Z as the modeled operator face and rotate it through `rotationY`.

```ts
const viewOffsetRatio: Record<EquipmentReviewView, number> = {
  front: 0,
  'left-front': 0.18,
  'right-front': -0.18,
  line: 0.3,
};
const threeQuarterOffset = distance * viewOffsetRatio[view];
```

- [ ] **Step 6: Record the V4 baseline**

Create `docs/visual-acceptance/v4-hero-baseline.md` with this fixed header and scoring table:

```markdown
# V4 Hero Equipment Baseline

Views: front, left-front, right-front, line. Desktop viewport: 1440 × 900.

| Category | V4 score | V5 gate |
|---|---:|---:|
| Visual fidelity | 17 / 40 | at least 28 / 40 |
| Customer inspection experience | 21 / 25 | at least 23 / 25 |
| Government presentation | 18 / 20 | at least 18 / 20 |
| Performance and stability | 14 / 15 | at least 14 / 15 |
| Total | 70 / 100 | at least 85 / 100 |

V4 reference: production version 4. The three refined machines are recognizable, while the remaining seven still rely mainly on generic enclosures.
```

- [ ] **Step 7: Run focused tests and commit**

Run: `node --test tests/equipment-showcase.test.mjs`

Expected: all focused tests PASS.

```bash
git add src/three/equipmentVisualProfiles.ts src/showroom/equipmentCamera.ts tests/equipment-showcase.test.mjs docs/visual-acceptance/v4-hero-baseline.md
git commit -m "test: freeze V5 equipment quality baseline"
```

### Task 2: Refine Classic1008, YS12, and HELLER geometry

**Files:**
- Modify: `src/three/factoryMeshes.ts`
- Modify: `tests/equipment-showcase.test.mjs`

**Interfaces:**
- Consumes: Task 1's feature arrays and named review views.
- Produces: tagged Three.js meshes for every declared core-SMT feature.

- [ ] **Step 1: Add a failing source-to-profile coverage test**

Add this test:

```js
test('every declared core SMT feature is tagged by the mesh builder', async () => {
  const { getEquipmentVisualProfile } = await import('../src/three/equipmentVisualProfiles.ts');
  const source = await readFile(new URL('../src/three/factoryMeshes.ts', import.meta.url), 'utf8');
  for (const id of ['SZ-PROD-002', 'SZ-PROD-004', 'SZ-PROD-007']) {
    for (const feature of getEquipmentVisualProfile(id).features) {
      assert.ok(source.includes(`'${feature}'`), `${id} is missing ${feature}`);
    }
  }
});
```

- [ ] **Step 2: Run the test and verify RED**

Run: `node --test tests/equipment-showcase.test.mjs`

Expected: FAIL for at least `nine-zone-low-profile-body` and `end-control-console` tags.

- [ ] **Step 3: Refine the solder printer**

In `addSolderPrinterDetails`, keep the official envelope and implement only visible external details: recessed blue chamber, two white window pillars, DESEN strip, separate service doors and handles, side-mounted monitor with keyboard tray, vertical controls, and side board openings. Tag every mesh corresponding to the five Task 1 features.

```ts
observationWindow.userData.feature = 'front-observation-window';
chamberRail.userData.feature = 'blue-lit-print-chamber';
monitor.userData.feature = 'side-mounted-monitor';
opening.userData.feature = 'board-pass-through';
doorSeam.userData.feature = 'lower-service-doors';
```

- [ ] **Step 4: Refine the YS12**

In `addPickPlaceDetails`, keep two separated feeder banks, move four reel discs in front of the feeder boxes, add the dark work-window gantry, add a side-mounted monitor and support arm, and use a muted Yamaha-red accent strip without copying a product image texture. Tag all four declared features.

```ts
frontWindow.userData.feature = 'dark-front-window';
feederDeck.userData.feature = 'front-feeder-bank';
monitor.userData.feature = 'side-mounted-monitor';
reel.userData.feature = 'feeder-reels';
```

- [ ] **Step 5: Refine the HELLER oven**

In `addReflowOvenDetails`, tag the full low-profile body, nine top lids along X, two exhausts, two side board openings, and the end console. Keep all heated-zone seams aligned to X; do not add glowing internal heater rods outside the shell.

```ts
group.userData.feature = 'nine-zone-low-profile-body';
controlBox.userData.feature = 'end-control-console';
opening.userData.feature = 'board-pass-through';
```

- [ ] **Step 6: Verify, build, and commit**

Run: `node --test tests/equipment-showcase.test.mjs && npm run build`

Expected: PASS; production build completes.

```bash
git add src/three/factoryMeshes.ts tests/equipment-showcase.test.mjs
git commit -m "feat: refine the three core SMT machines"
```

### Task 3: Build SPI and AOI as a shared inline-inspection family

**Files:**
- Modify: `src/three/factoryMeshes.ts`
- Modify: `tests/equipment-showcase.test.mjs`

**Interfaces:**
- Consumes: `Equipment`, `THREE.Group`, dimensions `[w, h, d]`, and Task 1's SPI/AOI feature profiles.
- Produces: `addInlineInspectionDetails(group, eq, w, h, d, variant)` where `variant` is `'spi' | 'aoi'`.

- [ ] **Step 1: Extend the feature-coverage test and verify RED**

Add `SZ-PROD-019` and `SZ-PROD-009` to the feature-coverage ID list from Task 2.

Run: `node --test tests/equipment-showcase.test.mjs`

Expected: FAIL because inline inspection features are not tagged in `factoryMeshes.ts`.

- [ ] **Step 2: Add exact dispatch before generic details**

In `addEquipmentDetails`, dispatch `SZ-PROD-019` to the SPI variant and `SZ-PROD-009` to the AOI variant before brand-based generic handling.

```ts
if (eq.id === 'SZ-PROD-019') {
  addInlineInspectionDetails(group, eq, w, h, d, 'spi');
} else if (eq.id === 'SZ-PROD-009') {
  addInlineInspectionDetails(group, eq, w, h, d, 'aoi');
} else if (eq.brand === '德森' && eq.model.includes('1008')) {
  addSolderPrinterDetails(group, eq, w, h, d);
}
```

- [ ] **Step 3: Implement the shared inspection enclosure**

Use a light machine body, dark upper inspection window, side-mounted neutral console, side board openings at the existing conveyor height, lower service-door seams and four adjustable feet. SPI uses one continuous observation band; AOI uses a taller central window and two lower service doors. Apply only the exact tags declared for each variant.

```ts
function addInlineInspectionDetails(
  group: THREE.Group,
  eq: Equipment,
  w: number,
  h: number,
  d: number,
  variant: 'spi' | 'aoi',
) {
  const windowFeature = variant === 'spi' ? 'inline-inspection-window' : 'aoi-inspection-window';
  inspectionWindow.userData.feature = windowFeature;
  monitor.userData.feature = 'side-mounted-monitor';
  opening.userData.feature = 'board-pass-through';
  if (variant === 'aoi') serviceDoor.userData.feature = 'front-service-doors';
}
```

- [ ] **Step 4: Verify, build, and commit**

Run: `node --test tests/equipment-showcase.test.mjs && npm run build`

Expected: PASS.

```bash
git add src/three/factoryMeshes.ts tests/equipment-showcase.test.mjs
git commit -m "feat: add distinct SPI and AOI equipment families"
```

### Task 4: Build wave-solder and conformal-coating process families

**Files:**
- Modify: `src/three/factoryMeshes.ts`
- Modify: `tests/equipment-showcase.test.mjs`

**Interfaces:**
- Consumes: Task 1's `SZ-PROD-012` and `SZ-PROD-023` profiles.
- Produces: `addWaveSolderDetails(group, w, h, d)` and `addCoatingLineDetails(group, w, h, d)`.

- [ ] **Step 1: Extend feature coverage and verify RED**

Add `SZ-PROD-012` and `SZ-PROD-023` to the source-to-profile coverage list.

Run: `node --test tests/equipment-showcase.test.mjs`

Expected: FAIL for the wave-process and four coating-line module features.

- [ ] **Step 2: Implement the wave-solder exterior sequence**

Divide the existing envelope along X into four visible service sections representing flux, preheat, solder and cooling. Add one inspection window over the solder section, end control console, side board openings, roof exhaust and neutral service seams. Do not expose simulated molten solder or internal heaters outside the cabinet.

```ts
function addWaveSolderDetails(group: THREE.Group, w: number, h: number, d: number) {
  processGroup.userData.feature = 'wave-process-sections';
  inspectionWindow.userData.feature = 'inspection-window';
  controlConsole.userData.feature = 'end-control-console';
  boardOpening.userData.feature = 'board-pass-through';
}
```

- [ ] **Step 3: Implement the four-part coating line**

Divide the existing long line into loader, coating, curing and unloader segments. Use short conveyor end sections, a glazed coating module, a longer closed curing module with exhaust, and distinct module seams. Tag each segment with the four declared feature names.

```ts
loader.userData.feature = 'loader-module';
coater.userData.feature = 'coating-module';
curingOven.userData.feature = 'curing-module';
unloader.userData.feature = 'unloader-module';
```

- [ ] **Step 4: Verify, build, and commit**

Run: `node --test tests/equipment-showcase.test.mjs && npm run build`

Expected: PASS.

```bash
git add src/three/factoryMeshes.ts tests/equipment-showcase.test.mjs
git commit -m "feat: distinguish wave solder and coating processes"
```

### Task 5: Build X-ray, CMW100, and environmental-chamber families

**Files:**
- Modify: `src/three/factoryMeshes.ts`
- Modify: `tests/equipment-showcase.test.mjs`

**Interfaces:**
- Consumes: Task 1's `SZ-PROD-031`, `SZ-INSP-061`, and `SZ-INSP-066` profiles.
- Produces: `addXrayDetails`, a CMW100 branch in `addTestInstrumentDetails`, and `addEnvironmentalChamberDetails`.

- [ ] **Step 1: Complete the feature-coverage list and verify RED**

Add the three remaining IDs to the source-to-profile coverage test.

Run: `node --test tests/equipment-showcase.test.mjs`

Expected: FAIL for shielded-door, X-ray warning, CMW front-panel and environmental-chamber features.

- [ ] **Step 2: Implement the offline X-ray silhouette**

Use a tall shielded cabinet with a large front door, recessed handle, yellow radiation warning plate without protected product artwork, right-side console, lower base and controlled dark seams. Keep the type-substitute evidence label unchanged.

```ts
shieldedDoor.userData.feature = 'shielded-door';
warningPlate.userData.feature = 'xray-warning';
controlConsole.userData.feature = 'side-control-console';
```

- [ ] **Step 3: Implement the CMW100 front panel**

For `SZ-INSP-061`, replace the generic large-screen instrument face with the compact CMW100-style rack enclosure: wide dark front panel, grouped RF connectors, side rack handles, status indicators and no full-face green screen. Keep the exact-model evidence source in the card.

```ts
frontPanel.userData.feature = 'cmw-front-panel';
connectorGroup.userData.feature = 'rf-connectors';
handleGroup.userData.feature = 'rack-handles';
```

- [ ] **Step 4: Implement the environmental chamber**

For `SZ-INSP-066`, add a large insulated door, central observation window, right-side latch, upper controller, lower refrigeration bay and heavy feet. Keep the public label as type-based exterior illustration.

```ts
window.userData.feature = 'environment-window';
latch.userData.feature = 'door-latch';
controller.userData.feature = 'temperature-controller';
machineBay.userData.feature = 'lower-machine-bay';
```

- [ ] **Step 5: Verify, build, and commit**

Run: `node --test tests/equipment-showcase.test.mjs && npm run build`

Expected: PASS.

```bash
git add src/three/factoryMeshes.ts tests/equipment-showcase.test.mjs
git commit -m "feat: add X-ray and laboratory equipment families"
```

### Task 6: Complete fixed-view browser acceptance and performance gate

**Files:**
- Modify: `src/components/SidePanel.tsx`
- Modify: `src/components/EquipmentCard.tsx`
- Modify: `src/three/SceneRoot.tsx`
- Modify: `tests/equipment-showcase.test.mjs`
- Create: `docs/visual-acceptance/v5-hero-scorecard.md`

**Interfaces:**
- Consumes: Task 1's named camera views and all ten finished visual profiles.
- Produces: the default `left-front` public pose plus a completed V5 scorecard.

- [ ] **Step 1: Add a failing public-camera consistency test**

Read the three UI source files and assert each imports and calls `getEquipmentReviewPose` without recreating `[x + 2.5, ...]` camera arithmetic.

```js
for (const path of ['SidePanel.tsx', 'EquipmentCard.tsx']) {
  const source = await readFile(new URL(`../src/components/${path}`, import.meta.url), 'utf8');
  assert.match(source, /getEquipmentReviewPose/);
  assert.doesNotMatch(source, /position:\s*\[x\s*\+\s*2\.5/);
}
```

- [ ] **Step 2: Run the test and verify its current state**

Run: `node --test tests/equipment-showcase.test.mjs`

Expected: PASS if all existing entry points already share the helper; if one fails, change only that entry point to call `getEquipmentReviewPose(eq, 'left-front')`.

- [ ] **Step 3: Browser-review all ten machines**

At 1440 × 900, open the public entrance, enter free exploration, open `重点`, and review every machine from front, left-front, right-front and line context. Compare against V4 using the same view names. Reject a family if its full outline, operating face, external console or process interface is less readable than V4.

- [ ] **Step 4: Check performance and public wording**

Record the stable FPS badge for the same three representative poses used in V4. The median must be at least 90% of V4. Confirm public UI contains `重点设备档案`, `设备外观依据`, `精确型号依据` and `同类型外观示意`, and does not contain `标杆设备验收`, `待视觉验收` or local file paths.

- [ ] **Step 5: Write the completed V5 scorecard**

Create `docs/visual-acceptance/v5-hero-scorecard.md` with the exact V4 rows from Task 1, V5 measured scores, total delta, FPS comparison, per-device pass or rollback result, and the final `publish` or `hold` decision. The decision is `publish` only when total is at least `85 / 100` and every category meets its V5 gate.

- [ ] **Step 6: Run the full application gate and commit**

Before committing, present the fixed-view V4/V5 comparison and the completed scorecard to the user. Continue to Task 7 only after the user approves the V5 visual result; otherwise roll back the rejected family and repeat Steps 3-5.

Run: `npm test && npm run build && git diff --check -- src/components/SidePanel.tsx src/components/EquipmentCard.tsx src/three/SceneRoot.tsx tests/equipment-showcase.test.mjs docs/visual-acceptance/v5-hero-scorecard.md`

Expected: all tests PASS, build completes, and no whitespace errors appear in task files.

```bash
git add src/components/SidePanel.tsx src/components/EquipmentCard.tsx src/three/SceneRoot.tsx tests/equipment-showcase.test.mjs docs/visual-acceptance/v5-hero-scorecard.md
git commit -m "test: complete V5 visual quality gate"
```

### Task 7: Sanitize, publish, and verify V5

**Files:**
- Modify in publish repository: the exact V5 source and test files changed by Tasks 1-6
- Preserve: `publish-site/.openai/hosting.json`

**Interfaces:**
- Consumes: the locally validated app source and the scorecard's `publish` decision.
- Produces: a saved and deployed Sites version at the existing public URL.

- [ ] **Step 1: Copy only the validated public files through patches**

Apply the exact app changes for `EquipmentCard.tsx`, `SidePanel.tsx`, `SceneRoot.tsx`, `factoryMeshes.ts`, `materials.ts`, `equipmentCamera.ts`, `equipmentEvidence.ts`, `equipmentVisualProfiles.ts`, and `equipment-showcase.test.mjs` to the publish repository. Do not copy internal JSON or local research PDFs.

- [ ] **Step 2: Run the public repository gate**

Run in `publish-site`:

```bash
npm test
npm run build
git diff --check
```

Expected: all public tests PASS, the Sites worker and client output are generated, and the public-data isolation assertions pass.

- [ ] **Step 3: Commit and push the exact validated source**

Stage only the V5 source and test files. Commit with:

```bash
git commit -m "feat: publish V5 equipment quality upgrade"
```

Push the resulting HEAD to the existing Sites source repository with a short-lived per-command credential. Do not store the credential in Git configuration, files, chat, or logs.

- [ ] **Step 4: Package, save and deploy one Sites version**

Use the Sites hosting package helper on `publish-site`, save a version using the pushed HEAD SHA, deploy it to the site's existing public access, and poll the deployment until `succeeded` or `failed`.

- [ ] **Step 5: Open the production URL and verify the release**

Open `https://huiming-pcb-factory.xiongjianbin.chatgpt.site`, confirm the entrance loads and the `重点设备档案` contains all ten machines. If browser automation is blocked by site security but deployment status is `succeeded`, open the URL in the user's browser and report the verification boundary without claiming an automated production screenshot.

---

## Completion Gate

V5 is complete only when Tasks 1-7 are checked, the V5 scorecard says `publish`, the user approves the fixed-view visual comparison, application and public tests pass, the Sites deployment succeeds, and the production URL remains active with public access.
