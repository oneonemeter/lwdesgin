/**
 * 将构建好的组件库打包为可下载的压缩包：
 * release/<name>-<version>.zip
 *
 * 压缩包内保留包结构（package.json、dist、README、LICENSE），
 * 解压后可直接作为本地依赖安装或查阅。
 */
import { readFile, readdir, mkdir, writeFile, stat } from "node:fs/promises";
import path from "node:path";
import JSZip from "jszip";

const root = path.resolve(import.meta.dirname, "..");

async function collectFiles(dir, base = dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await collectFiles(full, base)));
    } else if (entry.isFile()) {
      files.push(full);
    }
  }
  return files;
}

async function main() {
  const pkgPath = path.join(root, "package.json");
  const pkg = JSON.parse(await readFile(pkgPath, "utf8"));
  const distDir = path.join(root, "dist");

  try {
    await stat(path.join(distDir, "index.js"));
  } catch {
    console.error("未找到 dist/index.js，请先运行构建（npm run build）。");
    process.exit(1);
  }

  const zip = new JSZip();
  const prefix = pkg.name;
  const distFiles = await collectFiles(distDir);
  for (const file of distFiles) {
    const relative = path.relative(root, file).split(path.sep).join("/");
    zip.file(`${prefix}/${relative}`, await readFile(file));
  }

  for (const name of ["package.json", "README.md", "LICENSE"]) {
    const file = path.join(root, name);
    try {
      zip.file(`${prefix}/${name}`, await readFile(file));
    } catch {
      // 可选文件缺失时跳过
    }
  }

  const outDir = path.join(root, "release");
  await mkdir(outDir, { recursive: true });
  const outFile = path.join(outDir, `${prefix}-${pkg.version}.zip`);
  const content = await zip.generateAsync({
    type: "nodebuffer",
    compression: "DEFLATE",
    compressionOptions: { level: 9 },
  });
  await writeFile(outFile, content);

  const sizeKb = (content.length / 1024).toFixed(1);
  console.log(`已生成 ${path.relative(root, outFile)}（${sizeKb} KB，${distFiles.length} 个产物文件）`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
