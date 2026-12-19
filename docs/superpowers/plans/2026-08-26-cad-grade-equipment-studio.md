# CAD 级设备产品视图 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 为现有 PCB 整厂展厅增加一个浅色、可旋转、有证据标签的单机产品视图，并建立可继续替换高精 GLB 的资产分级契约。

**Architecture:** 使用 Zustand 保存产品视图的开关状态，用独立 React Three Fiber Canvas 渲染当前设备，不改变整厂 Canvas 及其相机。产品视图复用 `EquipmentAssetMesh` 的 GLB 优先/程序化兜底结构，复用 `equipmentEvidence` 作为公开证据事实源。

**Tech Stack:** React 18, TypeScript, Zustand, Three.js, React Three Fiber, Drei, Node test runner, Vite

**Spec:** `docs/superpowers/specs/2026-08-26-cad-grade-equipment-studio-design.md`

## Global Constraints

- 不增加网络字体或新的运行时依赖。
- 不修改现有 76 台设备的 ID、位置、工序和分类数据。
- 不将本地路径、内部资料、采购或合同信息加入公开页面。
- ESC 关闭产品视图时保留当前设备选中。
- 产品视图使用浅色计量室舞台，不使用黑底。

---

### Task 1: 产品视图状态契约

**Files:**
- Modify: `src/store/appStore.ts`
- Test: `tests/equipment-studio.test.mjs`

**Interfaces:**
- Consumes: 现有 `selectedId` 和 `select(id)`
- Produces: `equipmentStudioOpen: boolean`, `openEquipmentStudio(): void`, `closeEquipmentStudio(): void`

- [x] **Step 1: Write the failing state-contract test**

```js
test('equipment studio state preserves the selected factory equipment', async () => {
  const source = await readFile(new URL('../src/store/appStore.ts', import.meta.url), 'utf8');
  assert.match(source, /equipmentStudioOpen: boolean/);
  assert.match(source, /openEquipmentStudio: \(\) => void/);
  assert.match(source, /closeEquipmentStudio: \(\) => void/);
  assert.match(source, /openEquipmentStudio: \(\) => set\(\{ equipmentStudioOpen: true \}\)/);
  assert.match(source, /closeEquipmentStudio: \(\) => set\(\{ equipmentStudioOpen: false \}\)/);
});
```

- [x] **Step 2: Run the targeted test and verify it fails**

Run: `node --test tests/equipment-studio.test.mjs`

Expected: FAIL because `equipmentStudioOpen` is absent.

- [x] **Step 3: Add the minimal store fields and actions**

Add the three interface fields and initialize them beside the selection state. The close action must update only `equipmentStudioOpen`, so `selectedId` and `cameraPose` remain unchanged.

- [x] **Step 4: Run the targeted test and verify it passes**

Run: `node --test tests/equipment-studio.test.mjs`

Expected: PASS.

### Task 2: 可重现的产品机位

**Files:**
- Create: `src/showroom/equipmentStudio.ts`
- Modify: `tests/equipment-studio.test.mjs`

**Interfaces:**
- Consumes: `Equipment['sizeM']`
- Produces: `EquipmentStudioView`, `EQUIPMENT_STUDIO_VIEWS`, `getEquipmentStudioCamera(eq, view)`

- [x] **Step 1: Add failing tests for four named views and fit distance**

```js
test('equipment studio exposes four repeatable review angles', async () => {
  const studio = await import('../src/showroom/equipmentStudio.ts');
  assert.deepEqual(studio.EQUIPMENT_STUDIO_VIEWS.map(({ id }) => id), ['front', 'front-left', 'front-right', 'rear']);
  const pose = studio.getEquipmentStudioCamera({ sizeM: [1.14, 1.505, 1.36] }, 'front');
  assert.ok(pose.position[2] < 0);
  assert.ok(pose.position[1] > 0.6);
});
```

- [x] **Step 2: Run the targeted test and verify it fails**

Run: `node --test tests/equipment-studio.test.mjs`

Expected: FAIL because `equipmentStudio.ts` is absent.

- [x] **Step 3: Implement view definitions and size-aware camera math**

Use the established local `-Z` equipment front. Calculate distance from `max(sizeM[0], sizeM[1], sizeM[2]) * 2.15`, target the vertical center at `sizeM[1] * 0.48`, and return fixed front, front-left, front-right and rear direction vectors.

- [x] **Step 4: Run the targeted test and verify it passes**

Run: `node --test tests/equipment-studio.test.mjs`

Expected: PASS.

### Task 3: 独立产品舞台与证据板

**Files:**
- Create: `src/components/EquipmentStudio.tsx`
- Create: `src/components/EquipmentStudioPanel.tsx`
- Modify: `src/App.tsx`
- Modify: `src/components/EquipmentCard.tsx`
- Modify: `src/styles/layout.css`
- Modify: `tests/equipment-studio.test.mjs`

**Interfaces:**
- Consumes: Task 1 store actions, Task 2 camera helper, `EquipmentAssetMesh`, `getEquipmentEvidence`, current equipment/zones/SOP data
- Produces: `EquipmentStudio` overlay and `查看三维细节` entry action

- [x] **Step 1: Add failing integration-source tests**

Assert that `App.tsx` renders `<EquipmentStudio />`, `EquipmentCard.tsx` calls `openEquipmentStudio`, the studio has `role="dialog"`, four view buttons, the evidence public label, source link and `Canvas` with a non-black background.

- [x] **Step 2: Run the targeted test and verify it fails**

Run: `node --test tests/equipment-studio.test.mjs`

Expected: FAIL because the component and entry action are absent.

- [x] **Step 3: Implement the minimal product-stage scene**

Render a staged copy of the current equipment with `position: [0,0,0]` and `rotationY: 0`; add a porcelain background, hemisphere light, key and rim directional lights, a matte receiving plane and `OrbitControls`. Apply each fixed pose through the Three.js camera and controls target.

- [x] **Step 4: Implement the evidence panel and responsive layout**

Show equipment ID/name, brand/model, dimensions, process, role, evidence label, modeling basis and source URL. On desktop use a model/info split; below 760 px stack the model above the scrollable information. Add visible keyboard focus and reduced-motion-safe transitions.

- [x] **Step 5: Run the targeted test and verify it passes**

Run: `node --test tests/equipment-studio.test.mjs`

Expected: PASS.

### Task 4: 回归、构建与可视验收

**Files:**
- Modify only if verification finds a defect: files created or modified in Tasks 1–3
- Create: `docs/visual-acceptance/equipment-studio-first-pass.md`

**Interfaces:**
- Consumes: complete equipment studio feature
- Produces: test/build evidence and a browser acceptance record

- [x] **Step 1: Run the full test suite**

Run: `npm test`

Expected: all existing and new tests PASS.

- [x] **Step 2: Run TypeScript and production build**

Run: `npm run build`

Expected: exit 0 with a generated `dist/`.

- [x] **Step 3: Inspect the desktop browser view**

Open the local site at a 1440×900 viewport, select `SZ-PROD-002`, open the product view and verify: full machine visible; background is light; drag/zoom works; all four view buttons keep the machine in frame; the evidence label matches `equipmentEvidence`.

- [x] **Step 4: Inspect a mobile browser view**

Use a 390×844 viewport and verify the model stage remains at least 300 px tall, facts scroll without clipping the close button, and no horizontal page overflow appears.

- [x] **Step 5: Record the first-pass acceptance result**

Write the tested equipment ID, viewport, visual findings, automated command results and any remaining asset limitations to `docs/visual-acceptance/equipment-studio-first-pass.md`.
