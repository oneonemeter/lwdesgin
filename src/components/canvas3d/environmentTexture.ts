import type { Scene } from "@babylonjs/core/scene";
import { CubeTextureCreateFromImages } from "@babylonjs/core/Materials/Textures/cubeTexture";

/** 生成六面渐变环境贴图，供模型反射使用。 */
export function createEnvironmentTexture(scene: Scene) {
  const size = 64;
  const faces = ["px", "nx", "py", "ny", "pz", "nz"].map((face) => {
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) return "";
    const gradient = ctx.createLinearGradient(0, 0, 0, size);
    if (face === "py") {
      gradient.addColorStop(0, "#f4f9ff");
      gradient.addColorStop(1, "#a8c8ff");
    } else if (face === "ny") {
      gradient.addColorStop(0, "#070b12");
      gradient.addColorStop(1, "#02040a");
    } else {
      gradient.addColorStop(0, "#9fc2ff");
      gradient.addColorStop(0.52, "#2b4d80");
      gradient.addColorStop(1, "#070c16");
    }
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
    return canvas.toDataURL("image/png");
  });
  return CubeTextureCreateFromImages(faces, scene);
}
