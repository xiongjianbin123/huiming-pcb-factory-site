import * as THREE from 'three';

/**
 * 智能遮挡消除管理器
 * 根据摄像机位置动态隐藏或透明化遮挡物体（墙体、天花板等）
 */
export class SmartOcclusionManager {
  private scene: THREE.Scene;
  private camera: THREE.Camera;
  private walls: THREE.Mesh[] = [];
  private ceiling: THREE.Mesh | null = null;
  private floor: THREE.Mesh | null = null;
  private heightOccluders: THREE.Mesh[] = []; // 其他可能在摄像机上方/下方的遮挡物
  private equipmentGroups: THREE.Group[] = [];
  private hiddenEquipment = new Map<THREE.Group, {
    groupVisible: boolean;
    childVisibility: Map<THREE.Object3D, boolean>;
  }>();
  private occlusionMode: 'hide' | 'transparent' = 'transparent';
  private distanceThreshold = 2.5; // 摄像机离墙体多近时触发遮挡消除
  private verticalThreshold = 1.8; // 垂直方向的更小阈值（天花板/地板）
  private raycaster = new THREE.Raycaster();
  private lastBlockedAt = new Map<THREE.Mesh, number>();
  private restoreDelayMs = 180;
  private factoryBounds = {
    minX: -14.8, maxX: 12.8,
    minZ: -7.3, maxZ: 8.8,
    minY: 0.0, maxY: 4.2,
  };

  constructor(scene: THREE.Scene, camera: THREE.Camera) {
    this.scene = scene;
    this.camera = camera;
    this.findOccludingObjects();
  }

  /**
   * 在场景中查找所有遮挡物体（墙体、天花板、地板等）
   */
  private findOccludingObjects(): void {
    this.scene.traverse((child) => {
      if (
        child instanceof THREE.Group &&
        child.userData.equipmentId &&
        !child.parent?.userData.equipmentId
      ) {
        this.equipmentGroups.push(child);
      }
      if (!(child instanceof THREE.Mesh)) return;

      // 识别墙体
      if (child.name.includes('wall') || child.userData.isWall) {
        this.makeMaterialIndependent(child);
        this.walls.push(child);
        child.userData.originalOpacity = child.material instanceof THREE.Material
          ? (child.material as any).opacity ?? 1
          : 1;
      }

      // 识别天花板
      if (child.name.includes('ceiling') || child.userData.isCeiling) {
        this.makeMaterialIndependent(child);
        this.ceiling = child;
        child.userData.originalOpacity = child.material instanceof THREE.Material
          ? (child.material as any).opacity ?? 1
          : 1;
      }

      // 识别地板
      if (
        child.name.includes('floor') ||
        child.userData.isFloor ||
        (child.name.includes('slab') && child.position.y < 0.5)
      ) {
        this.floor = child;
        child.userData.originalOpacity = child.material instanceof THREE.Material
          ? (child.material as any).opacity ?? 1
          : 1;
      }

      // 识别其他高度相关的遮挡物（工作台、架子、分隔墙等）
      // 排除已识别的物体
      if (
        child.userData.isHeightOccluder ||
        (child.name &&
          (child.name.includes('partition') ||
            child.name.includes('shelf') ||
            child.name.includes('rack') ||
            child.name.includes('table')) &&
          !child.userData.isWall &&
          !child.userData.isCeiling &&
          !child.userData.isFloor)
      ) {
        this.makeMaterialIndependent(child);
        this.heightOccluders.push(child);
        child.userData.originalOpacity = child.material instanceof THREE.Material
          ? (child.material as any).opacity ?? 1
          : 1;
      }
    });

    console.log(
      `✅ Smart Occlusion Manager initialized: ${this.walls.length} walls, ${this.ceiling ? '1 ceiling' : '0'}, ${this.floor ? '1 floor' : '0'}, ${this.heightOccluders.length} height occluders`,
    );
  }

  /**
   * 设置遮挡消除模式
   */
  setOcclusionMode(mode: 'hide' | 'transparent'): void {
    this.occlusionMode = mode;
    if (mode === 'hide') {
      this.makeOpaque();
    }
  }

  /**
   * 设置触发距离阈值
   */
  setDistanceThreshold(distance: number): void {
    this.distanceThreshold = Math.max(0.5, distance);
  }

  /**
   * 每帧更新遮挡状态
   */
  update(
    target?: THREE.Vector3,
    options: {
      enabled?: boolean;
      ceilingCutaway?: boolean;
      nowMs?: number;
      selectedEquipmentId?: string | null;
    } = {},
  ): void {
    if (options.enabled === false) {
      this.showAll();
      this.restoreEquipmentOccluders();
      this.lastBlockedAt.clear();
      return;
    }

    const cameraPos = (this.camera as THREE.PerspectiveCamera).position;
    const nowMs = options.nowMs ?? performance.now();
    const lineOfSightBlockers = target
      ? this.findLineOfSightBlockers(target)
      : null;

    // 检查天花板（只在摄像机在工作区范围内时触发）
    if (this.ceiling) {
      const ceilingY = this.ceiling.position.y;
      const distToCeiling = Math.abs(cameraPos.y - ceilingY);
      const isInWorkArea =
        cameraPos.x >= this.factoryBounds.minX &&
        cameraPos.x <= this.factoryBounds.maxX &&
        cameraPos.z >= this.factoryBounds.minZ &&
        cameraPos.z <= this.factoryBounds.maxZ;

      // 使用更小的垂直阈值，且必须在工作区内
      if (
        options.ceilingCutaway === true ||
        lineOfSightBlockers?.has(this.ceiling) ||
        (!lineOfSightBlockers && isInWorkArea && distToCeiling < this.verticalThreshold)
      ) {
        this.applyOcclusionState(this.ceiling, true, nowMs);
      } else {
        this.applyOcclusionState(this.ceiling, false, nowMs);
      }
    }

    // 检查地板（向下看时）
    if (this.floor) {
      const floorY = this.floor.position.y;
      const distToFloor = Math.abs(cameraPos.y - floorY);
      const isInWorkArea =
        cameraPos.x >= this.factoryBounds.minX &&
        cameraPos.x <= this.factoryBounds.maxX &&
        cameraPos.z >= this.factoryBounds.minZ &&
        cameraPos.z <= this.factoryBounds.maxZ;

      // 如果摄像机在地面非常近处，隐藏地板
      if (!lineOfSightBlockers && isInWorkArea && distToFloor < this.verticalThreshold * 0.5) {
        this.hideOccluder(this.floor);
      } else {
        this.showOccluder(this.floor);
      }
    }

    for (const wall of this.walls) {
      const wallX = wall.position.x;
      const wallZ = wall.position.z;
      const wallBounds = this.getWallBounds(wall);

      // 检查摄像机是否接近或穿过墙体
      let shouldHide = lineOfSightBlockers?.has(wall) ?? false;

      if (!lineOfSightBlockers && wallBounds.minX !== undefined && wallBounds.maxX !== undefined) {
        // X轴墙体（东/西墙）
        const distToWall = Math.min(
          Math.abs(cameraPos.x - wallBounds.minX),
          Math.abs(cameraPos.x - wallBounds.maxX),
        );
        if (distToWall < this.distanceThreshold) {
          shouldHide = true;
        }
      }

      if (!lineOfSightBlockers && wallBounds.minZ !== undefined && wallBounds.maxZ !== undefined) {
        // Z轴墙体（南/北墙）
        const distToWall = Math.min(
          Math.abs(cameraPos.z - wallBounds.minZ),
          Math.abs(cameraPos.z - wallBounds.maxZ),
        );
        if (distToWall < this.distanceThreshold) {
          shouldHide = true;
        }
      }

      if (shouldHide) {
        this.applyOcclusionState(wall, true, nowMs);
      } else {
        this.applyOcclusionState(wall, false, nowMs);
      }
    }

    for (const occluder of this.heightOccluders) {
      this.applyOcclusionState(occluder, lineOfSightBlockers?.has(occluder) ?? false, nowMs);
    }

    this.updateEquipmentOccluders(target, options.selectedEquipmentId ?? null);
  }

  private updateEquipmentOccluders(target: THREE.Vector3 | undefined, selectedEquipmentId: string | null): void {
    if (!target || !selectedEquipmentId) {
      this.restoreEquipmentOccluders();
      return;
    }
    if (!this.equipmentGroups.some(({ userData }) => userData.equipmentId === selectedEquipmentId)) {
      this.equipmentGroups.length = 0;
      this.findEquipmentGroups();
    }

    const blockers = this.findEquipmentLineOfSightBlockers(target, selectedEquipmentId);
    for (const group of this.hiddenEquipment.keys()) {
      if (!blockers.has(group)) {
        this.restoreEquipmentGroup(group);
        this.hiddenEquipment.delete(group);
      }
    }
    for (const group of blockers) {
      this.hideEquipmentGroup(group);
    }
  }

  private hideEquipmentGroup(group: THREE.Group): void {
    let state = this.hiddenEquipment.get(group);
    if (!state) {
      state = { groupVisible: group.visible, childVisibility: new Map() };
      this.hiddenEquipment.set(group, state);
    }
    group.visible = false;
    for (const child of group.children) {
      if (!state.childVisibility.has(child)) state.childVisibility.set(child, child.visible);
      child.visible = false;
    }
  }

  private restoreEquipmentGroup(group: THREE.Group): void {
    const state = this.hiddenEquipment.get(group);
    if (!state) return;
    group.visible = state.groupVisible;
    for (const [child, wasVisible] of state.childVisibility) child.visible = wasVisible;
  }

  private findEquipmentGroups(): void {
    this.scene.traverse((child) => {
      if (
        child instanceof THREE.Group &&
        child.userData.equipmentId &&
        !child.parent?.userData.equipmentId
      ) {
        this.equipmentGroups.push(child);
      }
    });
  }

  private findEquipmentLineOfSightBlockers(target: THREE.Vector3, selectedEquipmentId: string): Set<THREE.Group> {
    const candidates = this.equipmentGroups.filter(({ userData }) => userData.equipmentId !== selectedEquipmentId);
    const blockers = new Set<THREE.Group>();
    const selected = this.equipmentGroups.find(({ userData }) => userData.equipmentId === selectedEquipmentId);
    const samplePoints = [target];
    if (selected) {
      const bounds = new THREE.Box3().setFromObject(selected);
      const center = bounds.getCenter(new THREE.Vector3());
      const size = bounds.getSize(new THREE.Vector3());
      samplePoints.push(
        center,
        new THREE.Vector3(center.x, bounds.min.y + size.y * 0.12, center.z),
        new THREE.Vector3(center.x, bounds.max.y - size.y * 0.12, center.z),
        new THREE.Vector3(bounds.min.x + size.x * 0.12, center.y, center.z),
        new THREE.Vector3(bounds.max.x - size.x * 0.12, center.y, center.z),
        new THREE.Vector3(bounds.min.x + size.x * 0.12, bounds.min.y + size.y * 0.12, center.z),
        new THREE.Vector3(bounds.max.x - size.x * 0.12, bounds.min.y + size.y * 0.12, center.z),
        new THREE.Vector3(bounds.min.x + size.x * 0.12, bounds.max.y - size.y * 0.12, center.z),
        new THREE.Vector3(bounds.max.x - size.x * 0.12, bounds.max.y - size.y * 0.12, center.z),
      );
    }

    for (const point of samplePoints) {
      const direction = point.clone().sub(this.camera.position);
      const distance = direction.length();
      if (distance < 0.01) continue;
      this.raycaster.set(this.camera.position, direction.normalize());
      this.raycaster.near = 0.01;
      this.raycaster.far = distance * 0.92;
      for (const { object } of this.raycaster.intersectObjects(candidates, true)) {
        let current: THREE.Object3D | null = object;
        while (current && !candidates.includes(current as THREE.Group)) current = current.parent;
        if (current instanceof THREE.Group) blockers.add(current);
      }
    }

    if (selected) {
      this.camera.updateMatrixWorld(true);
      const selectedBounds = new THREE.Box3().setFromObject(selected);
      const selectedRect = this.projectBounds(selectedBounds);
      for (const candidate of candidates) {
        const candidateBounds = new THREE.Box3().setFromObject(candidate);
        const candidateRect = this.projectBounds(candidateBounds);
        if (
          Math.min(selectedRect.maxX, candidateRect.maxX) > Math.max(selectedRect.minX, candidateRect.minX) &&
          Math.min(selectedRect.maxY, candidateRect.maxY) > Math.max(selectedRect.minY, candidateRect.minY)
        ) {
          blockers.add(candidate);
        }
      }
    }
    return blockers;
  }

  private projectBounds(bounds: THREE.Box3): { minX: number; maxX: number; minY: number; maxY: number } {
    const points = [
      new THREE.Vector3(bounds.min.x, bounds.min.y, bounds.min.z),
      new THREE.Vector3(bounds.min.x, bounds.min.y, bounds.max.z),
      new THREE.Vector3(bounds.min.x, bounds.max.y, bounds.min.z),
      new THREE.Vector3(bounds.min.x, bounds.max.y, bounds.max.z),
      new THREE.Vector3(bounds.max.x, bounds.min.y, bounds.min.z),
      new THREE.Vector3(bounds.max.x, bounds.min.y, bounds.max.z),
      new THREE.Vector3(bounds.max.x, bounds.max.y, bounds.min.z),
      new THREE.Vector3(bounds.max.x, bounds.max.y, bounds.max.z),
    ].map((point) => point.project(this.camera));
    return {
      minX: Math.min(...points.map(({ x }) => x)),
      maxX: Math.max(...points.map(({ x }) => x)),
      minY: Math.min(...points.map(({ y }) => y)),
      maxY: Math.max(...points.map(({ y }) => y)),
    };
  }

  private restoreEquipmentOccluders(): void {
    for (const group of this.hiddenEquipment.keys()) this.restoreEquipmentGroup(group);
    this.hiddenEquipment.clear();
  }

  private applyOcclusionState(mesh: THREE.Mesh, blocked: boolean, nowMs: number): void {
    if (blocked) {
      this.lastBlockedAt.set(mesh, nowMs);
      this.hideOccluder(mesh);
      return;
    }

    const lastBlockedAt = this.lastBlockedAt.get(mesh);
    if (lastBlockedAt !== undefined && nowMs - lastBlockedAt < this.restoreDelayMs) {
      this.hideOccluder(mesh);
      return;
    }

    this.lastBlockedAt.delete(mesh);
    this.showOccluder(mesh);
  }

  private findLineOfSightBlockers(target: THREE.Vector3): Set<THREE.Mesh> {
    const direction = target.clone().sub(this.camera.position);
    const distance = direction.length();
    if (distance < 0.01) return new Set();

    this.raycaster.set(this.camera.position, direction.normalize());
    this.raycaster.near = 0.01;
    this.raycaster.far = distance;
    const candidates = this.ceiling
      ? [...this.walls, this.ceiling, ...this.heightOccluders]
      : [...this.walls, ...this.heightOccluders];
    return new Set(
      this.raycaster
        .intersectObjects(candidates, false)
        .map((intersection) => intersection.object as THREE.Mesh),
    );
  }

  private makeMaterialIndependent(mesh: THREE.Mesh): void {
    if (Array.isArray(mesh.material)) {
      mesh.material = mesh.material.map((material) => material.clone());
    } else {
      mesh.material = mesh.material.clone();
    }
  }

  /**
   * 获取墙体的边界信息
   */
  private getWallBounds(wall: THREE.Mesh): { minX?: number; maxX?: number; minZ?: number; maxZ?: number } {
    const pos = wall.position;
    const scale = wall.scale;
    const geo = wall.geometry as THREE.BoxGeometry;

    // 获取几何体参数
    const geoParams = geo.parameters as any;
    const width = (geoParams.width ?? 1) * scale.x;
    const depth = (geoParams.depth ?? 1) * scale.z;

    const bounds: { minX?: number; maxX?: number; minZ?: number; maxZ?: number } = {};

    // 判断是X轴墙还是Z轴墙
    if (width > 10) {
      // X轴方向的墙（宽）
      bounds.minZ = pos.z - depth / 2;
      bounds.maxZ = pos.z + depth / 2;
    } else if (depth > 10) {
      // Z轴方向的墙（长）
      bounds.minX = pos.x - width / 2;
      bounds.maxX = pos.x + width / 2;
    } else {
      // 分不清，取大的作为主轴
      if (width > depth) {
        bounds.minZ = pos.z - depth / 2;
        bounds.maxZ = pos.z + depth / 2;
      } else {
        bounds.minX = pos.x - width / 2;
        bounds.maxX = pos.x + width / 2;
      }
    }

    return bounds;
  }

  /**
   * 隐藏遮挡物体
   */
  private hideOccluder(mesh: THREE.Mesh): void {
    if (this.occlusionMode === 'hide') {
      mesh.visible = false;
    } else {
      // 透明模式
      if (mesh.material instanceof THREE.Material) {
        (mesh.material as any).transparent = true;
        (mesh.material as any).opacity = 0.15;
        (mesh.material as any).depthWrite = false;
      }
      mesh.visible = true;
    }
  }

  /**
   * 显示遮挡物体
   */
  private showOccluder(mesh: THREE.Mesh): void {
    if (this.occlusionMode === 'hide') {
      mesh.visible = true;
    } else {
      // 透明模式恢复到原始状态
      if (mesh.material instanceof THREE.Material) {
        (mesh.material as any).transparent = false;
        (mesh.material as any).opacity = mesh.userData.originalOpacity ?? 1;
        (mesh.material as any).depthWrite = true;
      }
      mesh.visible = true;
    }
  }

  /**
   * 使所有遮挡物体不透明
   */
  private makeOpaque(): void {
    for (const wall of this.walls) {
      wall.visible = true;
      if (wall.material instanceof THREE.Material) {
        (wall.material as any).transparent = false;
        (wall.material as any).opacity = wall.userData.originalOpacity ?? 1;
        (wall.material as any).depthWrite = true;
      }
    }

    if (this.ceiling) {
      this.ceiling.visible = true;
      if (this.ceiling.material instanceof THREE.Material) {
        (this.ceiling.material as any).transparent = false;
        (this.ceiling.material as any).opacity = this.ceiling.userData.originalOpacity ?? 1;
        (this.ceiling.material as any).depthWrite = true;
      }
    }

    for (const occluder of this.heightOccluders) this.showOccluder(occluder);
  }

  /**
   * 完全隐藏所有遮挡物体
   */
  hideAll(): void {
    for (const wall of this.walls) wall.visible = false;
    if (this.ceiling) this.ceiling.visible = false;
    for (const occluder of this.heightOccluders) occluder.visible = false;
  }

  /**
   * 显示所有遮挡物体
   */
  showAll(): void {
    for (const wall of this.walls) wall.visible = true;
    if (this.ceiling) this.ceiling.visible = true;
    for (const occluder of this.heightOccluders) occluder.visible = true;
  }

  /**
   * 获取/设置垂直方向阈值
   */
  setVerticalThreshold(distance: number): void {
    this.verticalThreshold = Math.max(0.5, distance);
  }

  /**
   * 清理资源
   */
  dispose(): void {
    this.restoreEquipmentOccluders();
    this.walls.length = 0;
    this.ceiling = null;
    this.floor = null;
    this.equipmentGroups.length = 0;
    this.heightOccluders.length = 0;
    this.lastBlockedAt.clear();
  }
}
