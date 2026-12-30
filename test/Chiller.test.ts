import { describe, expect, it } from "vitest";
import { resolveChillerState } from "/@/components/canvas3d/modelTypes";
import {
  CHILLER_DEFAULT_VIEW,
  CHILLER_VIEW_LIMITS,
  normalizeChillerViewPitch,
  normalizeChillerViewYaw,
} from "/@/components/canvas3d/chillerModel";
import {
  getChillerState,
  readChillerSettings,
} from "/@/plugins/3d/chiller/settings";

describe("chiller 3D model", () => {
  it("开关、报警、故障三个属性相互独立，报警优先于故障", () => {
    expect(
      resolveChillerState({ power: false, alarm: false, fault: false })
    ).toBe("off");
    expect(resolveChillerState({ power: true, alarm: false, fault: false })).toBe(
      "on"
    );
    // 开关关闭时仍可显示报警、故障
    expect(resolveChillerState({ power: false, alarm: true, fault: false })).toBe(
      "alarm"
    );
    expect(resolveChillerState({ power: false, alarm: false, fault: true })).toBe(
      "fault"
    );
    expect(resolveChillerState({ power: true, alarm: false, fault: true })).toBe(
      "fault"
    );
    // 报警优先于故障
    expect(resolveChillerState({ power: true, alarm: true, fault: true })).toBe(
      "alarm"
    );
    expect(resolveChillerState({ power: false, alarm: true, fault: true })).toBe(
      "alarm"
    );
  });

  it("readChillerSettings 输出 chiller 预设与三个独立布尔属性", () => {
    const settings = readChillerSettings({
      power: true,
      alarm: false,
      fault: true,
      modelScale: 2,
    });
    expect(settings.preset).toBe("chiller");
    expect(settings.url).toBe("");
    expect(settings.power).toBe(true);
    expect(settings.alarm).toBe(false);
    expect(settings.fault).toBe(true);
    expect(settings.scale).toBe(2);
    expect(settings.autoRotate).toBe(false);

    expect(getChillerState({ power: true, alarm: false, fault: true })).toBe(
      "fault"
    );
    expect(getChillerState(undefined)).toBe("off");
  });

  it("视角归一化：默认视角、水平环绕与俯仰限制", () => {
    expect(normalizeChillerViewYaw(undefined)).toBe(CHILLER_DEFAULT_VIEW.yaw);
    expect(normalizeChillerViewPitch(undefined)).toBe(
      CHILLER_DEFAULT_VIEW.pitch
    );
    expect(normalizeChillerViewYaw(200)).toBe(-160);
    expect(normalizeChillerViewYaw(-200)).toBe(160);
    expect(normalizeChillerViewYaw(360)).toBe(0);
    expect(normalizeChillerViewPitch(120)).toBe(CHILLER_VIEW_LIMITS.pitch[1]);
    expect(normalizeChillerViewPitch(-120)).toBe(CHILLER_VIEW_LIMITS.pitch[0]);
    expect(normalizeChillerViewPitch(Number.NaN)).toBe(
      CHILLER_DEFAULT_VIEW.pitch
    );
  });

  it("readChillerSettings 输出记忆的视角，非法值回退默认视角", () => {
    const defaults = readChillerSettings({});
    expect(defaults.viewYaw).toBe(CHILLER_DEFAULT_VIEW.yaw);
    expect(defaults.viewPitch).toBe(CHILLER_DEFAULT_VIEW.pitch);

    const custom = readChillerSettings({ viewYaw: 70.5, viewPitch: -15 });
    expect(custom.viewYaw).toBe(70.5);
    expect(custom.viewPitch).toBe(-15);

    const fallback = readChillerSettings({
      viewYaw: "bad" as unknown as number,
      viewPitch: null as unknown as number,
    });
    expect(fallback.viewYaw).toBe(CHILLER_DEFAULT_VIEW.yaw);
    expect(fallback.viewPitch).toBe(CHILLER_DEFAULT_VIEW.pitch);
  });
});
