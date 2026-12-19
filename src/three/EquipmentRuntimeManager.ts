import type { Equipment, EquipmentRuntime, EquipmentRuntimeStatus } from '@/data/types';

/**
 * 设备运行时状态管理器
 * 模拟设备的真实运行状态（运行/待机/故障/离线）
 */
export class EquipmentRuntimeManager {
  private runtimes: Map<string, EquipmentRuntime> = new Map();
  private stateChangeCallbacks: Map<string, (status: EquipmentRuntimeStatus) => void> = new Map();
  private transitionSeed: number = 0;

  constructor(private equipmentList: Equipment[]) {
    this.initializeRuntimes();
  }

  /**
   * 初始化所有设备的运行时状态
   * 生产设备随机分配状态；检测设备默认空闲
   */
  private initializeRuntimes(): void {
    for (const eq of this.equipmentList) {
      const status = this.getInitialStatus(eq);
      this.runtimes.set(eq.id, {
        id: eq.id,
        status,
        oee: status === 'running' ? 85 + Math.random() * 10 : 0,
        output: status === 'running' ? Math.floor(Math.random() * 100) : 0,
        battery: 95 + Math.random() * 5,
        timestamp: new Date().toISOString(),
      });
    }
  }

  /**
   * 确定初始状态（根据设备类型）
   */
  private getInitialStatus(eq: Equipment): EquipmentRuntimeStatus {
    if (eq.category === 'inspection') {
      return 'idle'; // 检测设备默认待机
    }

    const rand = Math.random();
    if (rand < 0.6) return 'running';
    if (rand < 0.85) return 'idle';
    return 'fault';
  }

  /**
   * 订阅设备状态变更
   */
  onStatusChange(equipmentId: string, callback: (status: EquipmentRuntimeStatus) => void): void {
    this.stateChangeCallbacks.set(equipmentId, callback);
  }

  /**
   * 获取设备当前状态
   */
  getStatus(equipmentId: string): EquipmentRuntimeStatus {
    return this.runtimes.get(equipmentId)?.status ?? 'offline';
  }

  /**
   * 获取设备完整运行时数据
   */
  getRuntime(equipmentId: string): EquipmentRuntime | undefined {
    return this.runtimes.get(equipmentId);
  }

  /**
   * 手动设置设备状态
   */
  setStatus(equipmentId: string, status: EquipmentRuntimeStatus): void {
    const runtime = this.runtimes.get(equipmentId);
    if (runtime && runtime.status !== status) {
      runtime.status = status;
      runtime.timestamp = new Date().toISOString();

      if (status === 'running') {
        runtime.oee = 85 + Math.random() * 10;
        runtime.output = Math.floor(Math.random() * 100);
      } else {
        runtime.oee = 0;
        runtime.output = 0;
      }

      this.notifyStatusChange(equipmentId, status);
    }
  }

  /**
   * 模拟设备状态随机变化（每 10-30 秒）
   * 用于演示动画效果
   */
  simulateRandomStateChanges(): void {
    this.transitionSeed++;

    // 每个周期（10秒）有 20% 概率发生状态变化
    if (this.transitionSeed % 100 !== 0) return;

    for (const eq of this.equipmentList) {
      const runtime = this.runtimes.get(eq.id);
      if (!runtime) continue;

      const rand = Math.random();

      // 0.1 概率状态变化
      if (rand < 0.1) {
        const nextStatus = this.getNextStatus(runtime.status);
        this.setStatus(eq.id, nextStatus);
      }
    }
  }

  /**
   * 获取下一个状态（状态转移）
   */
  private getNextStatus(current: EquipmentRuntimeStatus): EquipmentRuntimeStatus {
    const transitions: Record<EquipmentRuntimeStatus, EquipmentRuntimeStatus[]> = {
      running: ['idle', 'fault'],
      idle: ['running', 'fault'],
      fault: ['idle'],
      offline: ['idle'],
    };

    const options = transitions[current];
    return options[Math.floor(Math.random() * options.length)];
  }

  /**
   * 通知状态变更回调
   */
  private notifyStatusChange(equipmentId: string, status: EquipmentRuntimeStatus): void {
    const callback = this.stateChangeCallbacks.get(equipmentId);
    if (callback) {
      callback(status);
    }
  }

  /**
   * 模拟所有设备（在 requestAnimationFrame 循环中调用）
   */
  simulate(): void {
    this.simulateRandomStateChanges();

    // 更新运行时数据
    for (const [, runtime] of this.runtimes) {
      if (runtime.status === 'running' && runtime.oee !== undefined && runtime.output !== undefined) {
        runtime.oee = Math.max(70, runtime.oee - 0.1 + Math.random() * 0.3);
        runtime.output = Math.floor(runtime.output + (Math.random() - 0.5) * 5);
      }

      if (runtime.battery !== undefined) {
        runtime.battery = Math.max(0, runtime.battery - 0.001);
      }
    }
  }

  /**
   * 获取所有设备状态概览
   */
  getStatusOverview(): Record<EquipmentRuntimeStatus, number> {
    const summary: Record<EquipmentRuntimeStatus, number> = {
      running: 0,
      idle: 0,
      fault: 0,
      offline: 0,
    };

    for (const runtime of this.runtimes.values()) {
      summary[runtime.status]++;
    }

    return summary;
  }
}
