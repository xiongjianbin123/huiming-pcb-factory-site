import * as THREE from 'three';
import type { EquipmentRuntimeStatus } from '@/data/types';

/**
 * 设备运行时动画控制器
 * 管理信号灯、屏幕显示、状态指示等动画
 */
export class EquipmentAnimator {
  private statusLights: Map<string, StatusLight> = new Map();
  private screenDisplays: Map<string, ScreenDisplay> = new Map();
  private clock = new THREE.Clock();

  /**
   * 注册设备的状态灯组件
   */
  registerStatusLights(equipmentId: string, lights: THREE.Mesh[]): void {
    if (lights.length < 3) {
      console.warn(`Equipment ${equipmentId} needs 3 status lights (red/yellow/green)`);
      return;
    }

    this.statusLights.set(equipmentId, {
      equipmentId,
      lights, // [red, yellow, green]
      status: 'offline',
      pulsePhase: 0,
      originalEmissives: lights.map((light) => {
        const mat = light.material as THREE.MeshStandardMaterial;
        return mat.emissive.clone();
      }),
    });
  }

  /**
   * 注册设备的屏幕显示组件
   */
  registerScreenDisplay(equipmentId: string, screenMesh: THREE.Mesh): void {
    const material = (screenMesh.material as THREE.MeshStandardMaterial).clone();
    this.screenDisplays.set(equipmentId, {
      equipmentId,
      screenMesh,
      material,
      displayMode: 'status',
      runningTime: 0,
    });
  }

  /**
   * 更新设备状态和对应的动画
   */
  updateEquipmentStatus(equipmentId: string, status: EquipmentRuntimeStatus): void {
    const statusLight = this.statusLights.get(equipmentId);
    if (statusLight) {
      statusLight.status = status;
      statusLight.pulsePhase = 0;
    }

    const screen = this.screenDisplays.get(equipmentId);
    if (screen) {
      screen.displayMode = status === 'fault' ? 'error' : 'status';
    }
  }

  /**
   * 更新所有动画帧
   */
  update(): void {
    const elapsed = this.clock.getElapsedTime();

    // 更新状态灯动画
    for (const [, statusLight] of this.statusLights) {
      this.updateStatusLightAnimation(statusLight, elapsed);
    }

    // 更新屏幕显示
    for (const [, screen] of this.screenDisplays) {
      this.updateScreenDisplay(screen, elapsed);
    }
  }

  /**
   * 更新单个状态灯的动画效果
   */
  private updateStatusLightAnimation(light: StatusLight, elapsed: number): void {
    const { status, lights, originalEmissives } = light;

    // 定义每个状态对应的灯光
    const stateLights = {
      running: [false, false, true],   // 绿灯常亮
      idle: [false, true, false],      // 黄灯常亮
      fault: [true, false, false],     // 红灯闪烁
      offline: [false, false, false],  // 全灭
    };

    const [showRed, showYellow, showGreen] = stateLights[status];

    lights.forEach((lightMesh, index) => {
      const mat = lightMesh.material as THREE.MeshStandardMaterial;
      const originalEmissive = originalEmissives[index];

      if (index === 0) {
        // 红灯：故障时闪烁
        if (showRed) {
          const pulse = Math.sin(elapsed * 4) * 0.5 + 0.5;
          mat.emissiveIntensity = 1.0 + pulse;
          mat.emissive.copy(originalEmissive).multiplyScalar(1.5);
        } else {
          mat.emissiveIntensity = 0;
          mat.emissive.setScalar(0);
        }
      } else if (index === 1) {
        // 黄灯：待机时脉冲
        if (showYellow) {
          const pulse = Math.sin(elapsed * 2) * 0.3 + 0.7;
          mat.emissiveIntensity = pulse * 2;
          mat.emissive.copy(originalEmissive);
        } else {
          mat.emissiveIntensity = 0;
          mat.emissive.setScalar(0);
        }
      } else if (index === 2) {
        // 绿灯：运行时稳定发光
        if (showGreen) {
          mat.emissiveIntensity = 2.0;
          mat.emissive.copy(originalEmissive);
        } else {
          mat.emissiveIntensity = 0;
          mat.emissive.setScalar(0);
        }
      }
    });
  }

  /**
   * 更新屏幕显示内容
   */
  private updateScreenDisplay(screen: ScreenDisplay, elapsed: number): void {
    const { screenMesh, material, displayMode } = screen;

    // 根据显示模式调整屏幕发光
    const baseMat = screenMesh.material as THREE.MeshStandardMaterial;

    if (displayMode === 'error') {
      // 错误模式：红色闪烁
      const pulse = Math.sin(elapsed * 3) * 0.5 + 0.5;
      baseMat.emissive.setHex(0xff3333);
      baseMat.emissiveIntensity = 0.5 + pulse * 0.5;
    } else {
      // 正常模式：绿色稳定
      baseMat.emissive.setHex(0x00dd88);
      baseMat.emissiveIntensity = 0.4;
    }
  }

  /**
   * 清理资源
   */
  dispose(): void {
    this.statusLights.clear();
    for (const [, screen] of this.screenDisplays) {
      screen.material.dispose();
    }
    this.screenDisplays.clear();
  }
}

/**
 * 状态灯组件信息
 */
interface StatusLight {
  equipmentId: string;
  lights: THREE.Mesh[]; // [red, yellow, green]
  status: EquipmentRuntimeStatus;
  pulsePhase: number;
  originalEmissives: THREE.Color[];
}

/**
 * 屏幕显示组件信息
 */
interface ScreenDisplay {
  equipmentId: string;
  screenMesh: THREE.Mesh;
  material: THREE.Material;
  displayMode: 'status' | 'error';
  runningTime: number;
}
