import * as THREE from 'three';
import { EquipmentAnimator } from './EquipmentAnimator';
import { EquipmentRuntimeManager } from './EquipmentRuntimeManager';
import type { Equipment } from '@/data/types';

/**
 * 场景动画控制器
 * 集成设备动画系统和运行时状态管理
 */
export class SceneAnimationController {
  private animator: EquipmentAnimator;
  private runtimeManager: EquipmentRuntimeManager;
  private scene: THREE.Scene;

  constructor(scene: THREE.Scene, equipment: Equipment[]) {
    this.scene = scene;
    this.animator = new EquipmentAnimator();
    this.runtimeManager = new EquipmentRuntimeManager(equipment);
    this.setupAnimatorCallbacks();
  }

  /**
   * 初始化场景中所有设备的动画
   *
   * 仅对程序化几何（userData.procedural === true）注册状态灯/屏幕动画；
   * GLB 设备的程序化灯/屏自然缺失，跳过；TODO 后续在 GLB 设备角落叠加程序化 beacon。
   */
  initializeSceneAnimations(): void {
    this.scene.traverse((child) => {
      if (child instanceof THREE.Group && child.userData.equipmentId) {
        // 仅程序化几何有可用的状态灯/屏幕动画
        if (child.userData.procedural !== true) return;

        const equipmentId = child.userData.equipmentId;

        // 注册状态灯
        if (child.userData.statusLights && child.userData.statusLights.length >= 3) {
          this.animator.registerStatusLights(equipmentId, child.userData.statusLights);

          // 设置初始状态
          const initialStatus = this.runtimeManager.getStatus(equipmentId);
          this.runtimeManager.setStatus(equipmentId, initialStatus);
        }

        // 注册屏幕显示
        if (child.userData.screenDisplay) {
          this.animator.registerScreenDisplay(equipmentId, child.userData.screenDisplay);
        }
      }
    });

    console.log('✅ Scene animations initialized');
  }

  /**
   * 设置运行时管理器的回调
   */
  private setupAnimatorCallbacks(): void {
    const equipment = this.scene.children
      .filter((child) => child instanceof THREE.Group && child.userData.equipmentId)
      .map((child) => child.userData.equipmentId) as string[];

    for (const equipmentId of equipment) {
      this.runtimeManager.onStatusChange(equipmentId, (status) => {
        this.animator.updateEquipmentStatus(equipmentId, status);
      });
    }
  }

  /**
   * 更新帧动画
   * 应该在 requestAnimationFrame 或 Three.js render loop 中调用
   */
  update(): void {
    // 更新运行时状态和模拟
    this.runtimeManager.simulate();

    // 更新所有动画
    this.animator.update();
  }

  /**
   * 获取设备状态概览
   */
  getStatusOverview() {
    return this.runtimeManager.getStatusOverview();
  }

  /**
   * 手动设置特定设备的状态
   */
  setEquipmentStatus(equipmentId: string, status: 'running' | 'idle' | 'fault' | 'offline'): void {
    this.runtimeManager.setStatus(equipmentId, status);
  }

  /**
   * 清理资源
   */
  dispose(): void {
    this.animator.dispose();
  }
}
