import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import zh from "/@/locale/lang/zh-cn";
import en from "/@/locale/lang/en";
import locale from "/@/locale/index";

const placeholders = (value: string) =>
  [...value.matchAll(/\{[^}]+\}/g)].map((match) => match[0]).sort();

describe("locale", () => {
  it("English locale contains every Chinese locale key", () => {
    const zhKeys = Object.keys(zh);
    const enKeys = Object.keys(en);

    expect(enKeys).toEqual(zhKeys);
    expect(enKeys.length).toBeGreaterThan(0);
  });

  it("English values contain no Chinese text and preserve placeholders", () => {
    const cjk = /[\u3400-\u9fff]/;

    for (const [key, zhValue] of Object.entries(zh)) {
      const enValue = en[key as keyof typeof en];
      expect(enValue, key).toBeTruthy();
      expect(cjk.test(enValue), key).toBe(false);
      expect(placeholders(enValue), key).toEqual(placeholders(zhValue));
    }
  });

  it("source files do not contain hardcoded Chinese strings", () => {
    const sourceRoot = path.resolve(process.cwd(), "src");
    const files: string[] = [];
    const walk = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          if (entry.name === "locale") continue;
          walk(fullPath);
        } else if (/\.(ts|tsx)$/.test(entry.name)) {
          files.push(fullPath);
        }
      }
    };
    walk(sourceRoot);

    const cjk = /[\u3400-\u9fff]/;
    const hits: string[] = [];
    for (const file of files) {
      const source = fs.readFileSync(file, "utf8");
      const sf = ts.createSourceFile(
        file,
        source,
        ts.ScriptTarget.Latest,
        true,
        file.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS
      );

      const visit = (node: ts.Node) => {
        if (
          (ts.isStringLiteral(node) ||
            ts.isNoSubstitutionTemplateLiteral(node)) &&
          cjk.test(node.text)
        ) {
          hits.push(path.relative(sourceRoot, file));
        }
        if (ts.isJsxText(node) && cjk.test(node.getText(sf))) {
          hits.push(path.relative(sourceRoot, file));
        }
        if (
          (node.kind === ts.SyntaxKind.TemplateHead ||
            node.kind === ts.SyntaxKind.TemplateMiddle ||
            node.kind === ts.SyntaxKind.TemplateTail) &&
          cjk.test((node as ts.LiteralLikeNode).text)
        ) {
          hits.push(path.relative(sourceRoot, file));
        }
        ts.forEachChild(node, visit);
      };
      visit(sf);
    }

    expect([...new Set(hits)]).toEqual([]);
  });

  it("notifies subscribers when the language changes", () => {
    const instance = locale.intl();
    const seen: string[] = [];
    const unsubscribe = instance.subscribe(() => {
      seen.push(instance.getLang());
    });
    instance.use("en");
    unsubscribe();
    instance.use("zh-CN");
    expect(seen).toEqual(["en"]);
    expect(instance.getLang()).toBe("zh-CN");
  });
});
