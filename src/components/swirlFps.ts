export type SwirlFpsTier = 15 | 30 | 60;

export type CpuPressureState = 'nominal' | 'fair' | 'serious' | 'critical';

export interface BatteryState {
  charging: boolean;
  level: number;
}

export interface SwirlFpsProfile {
  ambientFps: SwirlFpsTier;
  boostFps: SwirlFpsTier;
}

export interface SwirlFpsInputs {
  finePointer: boolean;
  hardwareConcurrency?: number;
  deviceMemory?: number;
  battery?: BatteryState | null;
  cpuPressure?: CpuPressureState | null;
  isMainThreadFallback?: boolean;
}

export interface CpuBudgetGovernor {
  getCap: () => SwirlFpsTier;
  getEffectiveFps: (policyTargetFps: SwirlFpsTier) => SwirlFpsTier;
  recordFrame: (
    renderMs: number,
    policyTargetFps: SwirlFpsTier,
    nowMs: number
  ) => SwirlFpsTier;
  onResume: () => void;
  onResize: () => void;
}

export interface BatteryManagerLike {
  readonly charging: boolean;
  readonly level: number;
  addEventListener: (
    type: 'chargingchange' | 'levelchange',
    listener: () => void
  ) => void;
  removeEventListener: (
    type: 'chargingchange' | 'levelchange',
    listener: () => void
  ) => void;
}

export interface NetworkInformationLike {
  readonly saveData?: boolean;
  addEventListener?: (type: 'change', listener: () => void) => void;
  removeEventListener?: (type: 'change', listener: () => void) => void;
}

export type NavigatorWithCapabilities = Navigator & {
  connection?: NetworkInformationLike;
  deviceMemory?: number;
  getBattery?: () => Promise<BatteryManagerLike>;
};

export interface PressureRecordLike {
  readonly state: CpuPressureState;
}

export interface PressureObserverLike {
  observe: (
    source: 'cpu',
    options?: { sampleInterval?: number }
  ) => Promise<void>;
  disconnect: () => void;
}

export interface PressureObserverConstructorLike {
  new (callback: (records: PressureRecordLike[]) => void): PressureObserverLike;
}

export const CURSOR_BOOST_HOLD_MS = 700;

const EMA_ALPHA = 0.2;
const WARMUP_FRAMES = 5;
const RESIZE_WARMUP_FRAMES = 3;
const DOWNGRADE_BUDGET_RATIO = 0.15;
const UPGRADE_BUDGET_RATIO = 0.08;
const DOWNGRADE_STREAK_FRAMES = 15;
const UPGRADE_STREAK_FRAMES = 15;
const UPGRADE_COOLDOWN_MS = 8000;

export function fpsToFrameIntervalMs(fps: SwirlFpsTier): number {
  switch (fps) {
    case 60:
      return 15;
    case 30:
      return 30;
    case 15:
      return 62;
  }
}

function isPositiveFinite(n: number | undefined): n is number {
  return typeof n === 'number' && Number.isFinite(n) && n > 0;
}

function stepDown(fps: SwirlFpsTier): SwirlFpsTier {
  if (fps === 60) return 30;
  return 15;
}

function stepUp(fps: SwirlFpsTier): SwirlFpsTier {
  if (fps === 15) return 30;
  return 60;
}

export function resolveSwirlFpsProfile(
  inputs: SwirlFpsInputs
): SwirlFpsProfile {
  const lowBattery =
    inputs.battery != null &&
    !inputs.battery.charging &&
    Number.isFinite(inputs.battery.level) &&
    inputs.battery.level <= 0.2;
  const highCpuPressure =
    inputs.cpuPressure === 'serious' || inputs.cpuPressure === 'critical';
  const veryLowEndHardware =
    (isPositiveFinite(inputs.hardwareConcurrency) &&
      inputs.hardwareConcurrency <= 2) ||
    (isPositiveFinite(inputs.deviceMemory) && inputs.deviceMemory <= 2);

  if (lowBattery || highCpuPressure || veryLowEndHardware) {
    return { ambientFps: 15, boostFps: 15 };
  }

  const onBattery = inputs.battery != null && !inputs.battery.charging;
  const modestHardware =
    (isPositiveFinite(inputs.hardwareConcurrency) &&
      inputs.hardwareConcurrency <= 4) ||
    (isPositiveFinite(inputs.deviceMemory) && inputs.deviceMemory <= 4);

  if (
    !inputs.finePointer ||
    onBattery ||
    modestHardware ||
    Boolean(inputs.isMainThreadFallback)
  ) {
    return { ambientFps: 30, boostFps: 30 };
  }

  return { ambientFps: 30, boostFps: 60 };
}

export function createCpuBudgetGovernor(): CpuBudgetGovernor {
  let cap: SwirlFpsTier = 60;
  let emaRenderMs: number | null = null;
  let warmupRemaining = WARMUP_FRAMES;
  let overBudgetStreak = 0;
  let underBudgetStreak = 0;
  let lastTierChangeMs = 0;

  const getEffectiveFps = (policyTargetFps: SwirlFpsTier): SwirlFpsTier =>
    policyTargetFps < cap ? policyTargetFps : cap;

  const recordFrame = (
    renderMs: number,
    policyTargetFps: SwirlFpsTier,
    nowMs: number
  ): SwirlFpsTier => {
    const sample = Number.isFinite(renderMs) && renderMs > 0 ? renderMs : 0;

    if (warmupRemaining > 0) {
      warmupRemaining--;
      return getEffectiveFps(policyTargetFps);
    }

    emaRenderMs =
      emaRenderMs === null
        ? sample
        : emaRenderMs + EMA_ALPHA * (sample - emaRenderMs);

    const effectiveFps = getEffectiveFps(policyTargetFps);

    if (
      effectiveFps > 15 &&
      emaRenderMs / (1000 / effectiveFps) > DOWNGRADE_BUDGET_RATIO
    ) {
      overBudgetStreak++;
      underBudgetStreak = 0;
      if (overBudgetStreak >= DOWNGRADE_STREAK_FRAMES) {
        cap = stepDown(effectiveFps);
        overBudgetStreak = 0;
        underBudgetStreak = 0;
        lastTierChangeMs = nowMs;
        return getEffectiveFps(policyTargetFps);
      }
      return effectiveFps;
    }

    overBudgetStreak = 0;

    if (cap < 60 && nowMs - lastTierChangeMs >= UPGRADE_COOLDOWN_MS) {
      const nextTier = stepUp(cap);
      if (emaRenderMs / (1000 / nextTier) < UPGRADE_BUDGET_RATIO) {
        underBudgetStreak++;
        if (underBudgetStreak >= UPGRADE_STREAK_FRAMES) {
          cap = nextTier;
          underBudgetStreak = 0;
          overBudgetStreak = 0;
          lastTierChangeMs = nowMs;
        }
      } else {
        underBudgetStreak = 0;
      }
    }

    return getEffectiveFps(policyTargetFps);
  };

  const onResume = () => {
    warmupRemaining = WARMUP_FRAMES;
    overBudgetStreak = 0;
    underBudgetStreak = 0;
  };

  const onResize = () => {
    emaRenderMs = null;
    warmupRemaining = RESIZE_WARMUP_FRAMES;
    overBudgetStreak = 0;
    underBudgetStreak = 0;
  };

  return {
    getCap: () => cap,
    getEffectiveFps,
    recordFrame,
    onResume,
    onResize,
  };
}
