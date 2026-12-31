/**
 * 受限表达式解析与求值。
 *
 * 不执行任意 JavaScript，支持：
 * - 字面量：数字、字符串、true / false / null / undefined、数组
 * - 变量与路径：a、a.b、a[0]、a.length
 * - 运算符：+ - * / %，=== !== == != < <= > >=，&& || !，三元 ?:
 * - 函数：内置白名单函数，以及少量字符串/数字方法
 */

type TokenType = "num" | "str" | "ident" | "op" | "eof";

interface Token {
  type: TokenType;
  value: string;
  pos: number;
}

type ExprNode =
  | { type: "literal"; value: unknown }
  | { type: "identifier"; name: string }
  | { type: "array"; items: ExprNode[] }
  | { type: "unary"; operator: string; argument: ExprNode }
  | {
      type: "binary";
      operator: string;
      left: ExprNode;
      right: ExprNode;
    }
  | {
      type: "conditional";
      test: ExprNode;
      consequent: ExprNode;
      alternate: ExprNode;
    }
  | {
      type: "member";
      object: ExprNode;
      property: string;
      computed: boolean;
      propertyNode?: ExprNode;
    }
  | { type: "call"; callee: ExprNode; args: ExprNode[] };

export class ExpressionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ExpressionError";
  }
}

const twoCharOps = ["===", "!==", "==", "!=", "<=", ">=", "&&", "||"];
const oneCharOps = "+-*/%<>!?:()[],.";

const BLOCKED_KEYS = new Set([
  "__proto__",
  "prototype",
  "constructor",
  "__defineGetter__",
  "__defineSetter__",
  "__lookupGetter__",
  "__lookupSetter__",
]);

function tokenize(source: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < source.length) {
    const ch = source[i];
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }
    if (ch === '"' || ch === "'") {
      const quote = ch;
      let value = "";
      let closed = false;
      i += 1;
      while (i < source.length) {
        const current = source[i];
        if (current === "\\") {
          const next = source[i + 1];
          if (next === undefined) throw new ExpressionError("unterminated string");
          if (next === "n") value += "\n";
          else if (next === "t") value += "\t";
          else value += next;
          i += 2;
          continue;
        }
        if (current === quote) {
          closed = true;
          i += 1;
          break;
        }
        value += current;
        i += 1;
      }
      if (!closed) throw new ExpressionError("unterminated string");
      tokens.push({ type: "str", value, pos: i });
      continue;
    }
    if (/[0-9]/.test(ch) || (ch === "." && /[0-9]/.test(source[i + 1] ?? ""))) {
      const start = i;
      while (i < source.length && /[0-9]/.test(source[i])) i += 1;
      if (source[i] === ".") {
        i += 1;
        while (i < source.length && /[0-9]/.test(source[i])) i += 1;
      }
      const raw = source.slice(start, i);
      const num = Number(raw);
      if (!Number.isFinite(num)) throw new ExpressionError("invalid number");
      tokens.push({ type: "num", value: raw, pos: start });
      continue;
    }
    if (/[A-Za-z_$]/.test(ch)) {
      const start = i;
      while (i < source.length && /[\w$]/.test(source[i])) i += 1;
      tokens.push({ type: "ident", value: source.slice(start, i), pos: start });
      continue;
    }
    const three = source.slice(i, i + 3);
    if (three === "===" || three === "!==") {
      tokens.push({ type: "op", value: three, pos: i });
      i += 3;
      continue;
    }
    const two = source.slice(i, i + 2);
    if (twoCharOps.includes(two)) {
      tokens.push({ type: "op", value: two, pos: i });
      i += 2;
      continue;
    }
    if (oneCharOps.includes(ch)) {
      tokens.push({ type: "op", value: ch, pos: i });
      i += 1;
      continue;
    }
    throw new ExpressionError(`unexpected character: ${ch}`);
  }
  tokens.push({ type: "eof", value: "", pos: source.length });
  return tokens;
}

const binaryPrecedence: Record<string, number> = {
  "||": 1,
  "&&": 2,
  "===": 3,
  "!==": 3,
  "==": 3,
  "!=": 3,
  "<": 4,
  "<=": 4,
  ">": 4,
  ">=": 4,
  "+": 5,
  "-": 5,
  "*": 6,
  "/": 6,
  "%": 6,
};

class Parser {
  private tokens: Token[];
  private index = 0;

  constructor(source: string) {
    this.tokens = tokenize(source);
  }

  private peek(): Token {
    return this.tokens[this.index];
  }

  private next(): Token {
    const token = this.tokens[this.index];
    this.index += 1;
    return token;
  }

  private matchOp(value: string): boolean {
    const token = this.peek();
    if (token.type === "op" && token.value === value) {
      this.index += 1;
      return true;
    }
    return false;
  }

  private expectOp(value: string) {
    if (!this.matchOp(value)) {
      throw new ExpressionError(`expected '${value}'`);
    }
  }

  parse(): ExprNode {
    if (this.peek().type === "eof") {
      throw new ExpressionError("empty expression");
    }
    const node = this.parseExpression(0);
    if (this.peek().type !== "eof") {
      throw new ExpressionError(`unexpected token: ${this.peek().value}`);
    }
    return node;
  }

  private parseExpression(minPrec: number): ExprNode {
    let left = this.parseUnary();
    for (;;) {
      const token = this.peek();
      if (token.type === "op" && token.value === "?" && minPrec <= 0) {
        this.next();
        const consequent = this.parseExpression(0);
        this.expectOp(":");
        const alternate = this.parseExpression(0);
        left = { type: "conditional", test: left, consequent, alternate };
        continue;
      }
      if (token.type !== "op") break;
      const prec = binaryPrecedence[token.value];
      if (prec === undefined || prec < minPrec) break;
      this.next();
      const right = this.parseExpression(prec + 1);
      left = {
        type: "binary",
        operator: token.value,
        left,
        right,
      };
    }
    return left;
  }

  private parseUnary(): ExprNode {
    const token = this.peek();
    if (
      token.type === "op" &&
      (token.value === "!" || token.value === "-" || token.value === "+")
    ) {
      this.next();
      return {
        type: "unary",
        operator: token.value,
        argument: this.parseUnary(),
      };
    }
    return this.parsePostfix(this.parsePrimary());
  }

  private parsePostfix(initial: ExprNode): ExprNode {
    let node = initial;
    for (;;) {
      if (this.matchOp(".")) {
        const property = this.next();
        if (property.type !== "ident") {
          throw new ExpressionError("expected property name");
        }
        if (BLOCKED_KEYS.has(property.value)) {
          throw new ExpressionError("forbidden property");
        }
        if (this.matchOp("(")) {
          const args = this.parseArgs();
          node = {
            type: "call",
            callee: {
              type: "member",
              object: node,
              property: property.value,
              computed: false,
            },
            args,
          };
        } else {
          node = {
            type: "member",
            object: node,
            property: property.value,
            computed: false,
          };
        }
        continue;
      }
      if (this.matchOp("[")) {
        const propertyNode = this.parseExpression(0);
        this.expectOp("]");
        node = {
          type: "member",
          object: node,
          property: "",
          computed: true,
          propertyNode,
        };
        continue;
      }
      if (this.matchOp("(")) {
        const args = this.parseArgs();
        node = { type: "call", callee: node, args };
        continue;
      }
      break;
    }
    return node;
  }

  private parseArgs(): ExprNode[] {
    const args: ExprNode[] = [];
    if (this.matchOp(")")) return args;
    for (;;) {
      args.push(this.parseExpression(0));
      if (this.matchOp(")")) break;
      this.expectOp(",");
    }
    return args;
  }

  private parsePrimary(): ExprNode {
    const token = this.next();
    if (token.type === "num") {
      return { type: "literal", value: Number(token.value) };
    }
    if (token.type === "str") {
      return { type: "literal", value: token.value };
    }
    if (token.type === "ident") {
      if (token.value === "true") return { type: "literal", value: true };
      if (token.value === "false") return { type: "literal", value: false };
      if (token.value === "null") return { type: "literal", value: null };
      if (token.value === "undefined") {
        return { type: "literal", value: undefined };
      }
      return { type: "identifier", name: token.value };
    }
    if (token.type === "op" && token.value === "(") {
      const expr = this.parseExpression(0);
      this.expectOp(")");
      return expr;
    }
    if (token.type === "op" && token.value === "[") {
      const items: ExprNode[] = [];
      if (this.matchOp("]")) return { type: "array", items };
      for (;;) {
        items.push(this.parseExpression(0));
        if (this.matchOp("]")) break;
        this.expectOp(",");
      }
      return { type: "array", items };
    }
    throw new ExpressionError(
      token.type === "eof"
        ? "unexpected end of expression"
        : `unexpected token: ${token.value}`
    );
  }
}

export type ExpressionFunction = (...args: unknown[]) => unknown;

const formatNumber = (value: unknown, digits: number = 0): string => {
  const num = Number(value);
  if (!Number.isFinite(num)) return String(value ?? "");
  const fixed = num.toFixed(Math.max(0, Math.min(10, Math.round(digits))));
  const [intPart, decimalPart] = fixed.split(".");
  const sign = intPart.startsWith("-") ? "-" : "";
  const digitsOnly = sign ? intPart.slice(1) : intPart;
  const grouped = digitsOnly.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${sign}${grouped}${decimalPart ? `.${decimalPart}` : ""}`;
};

/** 内置安全函数白名单 */
export const EXPRESSION_FUNCTIONS: Record<string, ExpressionFunction> = {
  abs: (value) => Math.abs(Number(value)),
  round: (value, digits = 0) => {
    const base = 10 ** Math.max(0, Math.min(10, Math.round(Number(digits))));
    return Math.round(Number(value) * base) / base;
  },
  floor: (value) => Math.floor(Number(value)),
  ceil: (value) => Math.ceil(Number(value)),
  min: (...args) => Math.min(...args.map((item) => Number(item))),
  max: (...args) => Math.max(...args.map((item) => Number(item))),
  clamp: (value, min, max) =>
    Math.min(Number(max), Math.max(Number(min), Number(value))),
  len: (value) => {
    if (typeof value === "string" || Array.isArray(value)) return value.length;
    if (value && typeof value === "object") return Object.keys(value).length;
    return 0;
  },
  int: (value) => {
    const num = parseInt(String(value ?? ""), 10);
    return Number.isFinite(num) ? num : 0;
  },
  float: (value) => {
    const num = parseFloat(String(value ?? ""));
    return Number.isFinite(num) ? num : 0;
  },
  str: (value) => (value == null ? "" : String(value)),
  bool: (value) => toBoolean(value),
  upper: (value) => String(value ?? "").toUpperCase(),
  lower: (value) => String(value ?? "").toLowerCase(),
  trim: (value) => String(value ?? "").trim(),
  concat: (...args) => args.map((item) => (item == null ? "" : String(item))).join(""),
  formatNumber,
  fixed: (value, digits = 2) =>
    Number(value).toFixed(Math.max(0, Math.min(10, Math.round(Number(digits))))),
  if: (condition, consequent, alternate) =>
    toBoolean(condition) ? consequent : alternate,
  now: () => Date.now(),
};

const ALLOWED_METHODS = new Set([
  "toFixed",
  "toUpperCase",
  "toLowerCase",
  "trim",
  "includes",
  "indexOf",
  "join",
  "slice",
]);

export function toBoolean(value: unknown): boolean {
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value !== 0 && !Number.isNaN(value);
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    if (normalized === "" || normalized === "false" || normalized === "0") {
      return false;
    }
    return true;
  }
  return Boolean(value);
}

interface EvalContext {
  scope: Record<string, unknown>;
  functions: Record<string, ExpressionFunction>;
}

const lookup = (scope: Record<string, unknown>, name: string): unknown => {
  if (BLOCKED_KEYS.has(name)) return undefined;
  if (Object.prototype.hasOwnProperty.call(scope, name)) {
    return scope[name];
  }
  return undefined;
};

const readProperty = (object: unknown, key: string): unknown => {
  if (object == null) return undefined;
  if (BLOCKED_KEYS.has(key)) return undefined;
  if (typeof object === "string" || Array.isArray(object)) {
    if (key === "length") return object.length;
    if (/^\d+$/.test(key)) {
      return (object as unknown as Record<string, unknown>)[key];
    }
    if (ALLOWED_METHODS.has(key)) {
      return (object as unknown as Record<string, unknown>)[key];
    }
    return undefined;
  }
  if (typeof object === "number" && ALLOWED_METHODS.has(key)) {
    return (object as unknown as Record<string, unknown>)[key];
  }
  if (typeof object === "object") {
    return (object as Record<string, unknown>)[key];
  }
  return undefined;
};

const looseEqual = (left: unknown, right: unknown): boolean => {
  if (left === right) return true;
  if (left == null && right == null) return true;
  if (typeof left === "boolean" || typeof right === "boolean") {
    return Boolean(left) === Boolean(right) && left !== null && right !== null;
  }
  if (
    (typeof left === "number" && typeof right === "string") ||
    (typeof left === "string" && typeof right === "number")
  ) {
    return Number(left) === Number(right);
  }
  return false;
};

function evaluateNode(node: ExprNode, ctx: EvalContext): unknown {
  switch (node.type) {
    case "literal":
      return node.value;
    case "identifier":
      return lookup(ctx.scope, node.name);
    case "array":
      return node.items.map((item) => evaluateNode(item, ctx));
    case "unary": {
      const value = evaluateNode(node.argument, ctx);
      if (node.operator === "!") return !toBoolean(value);
      if (node.operator === "-") return -Number(value);
      return Number(value);
    }
    case "binary": {
      if (node.operator === "&&") {
        const left = evaluateNode(node.left, ctx);
        return toBoolean(left) ? evaluateNode(node.right, ctx) : left;
      }
      if (node.operator === "||") {
        const left = evaluateNode(node.left, ctx);
        return toBoolean(left) ? left : evaluateNode(node.right, ctx);
      }
      const left = evaluateNode(node.left, ctx);
      const right = evaluateNode(node.right, ctx);
      switch (node.operator) {
        case "+":
          if (typeof left === "string" || typeof right === "string") {
            return `${left ?? ""}${right ?? ""}`;
          }
          return Number(left) + Number(right);
        case "-":
          return Number(left) - Number(right);
        case "*":
          return Number(left) * Number(right);
        case "/":
          return Number(right) === 0 ? NaN : Number(left) / Number(right);
        case "%":
          return Number(right) === 0 ? NaN : Number(left) % Number(right);
        case "===":
          return left === right;
        case "!==":
          return left !== right;
        case "==":
          return looseEqual(left, right);
        case "!=":
          return !looseEqual(left, right);
        case "<":
          return left < right;
        case "<=":
          return left <= right;
        case ">":
          return left > right;
        case ">=":
          return left >= right;
        default:
          throw new ExpressionError(`unsupported operator: ${node.operator}`);
      }
    }
    case "conditional":
      return toBoolean(evaluateNode(node.test, ctx))
        ? evaluateNode(node.consequent, ctx)
        : evaluateNode(node.alternate, ctx);
    case "member": {
      const object = evaluateNode(node.object, ctx);
      const key = node.computed
        ? String(evaluateNode(node.propertyNode as ExprNode, ctx) ?? "")
        : node.property;
      return readProperty(object, key);
    }
    case "call": {
      const args = node.args.map((arg) => evaluateNode(arg, ctx));
      if (node.callee.type === "identifier") {
        const fn = ctx.functions[node.callee.name];
        if (!fn) throw new ExpressionError(`unknown function: ${node.callee.name}`);
        return fn(...args);
      }
      if (node.callee.type === "member") {
        const target = evaluateNode(node.callee.object, ctx);
        const method = node.callee.property;
        if (!ALLOWED_METHODS.has(method)) {
          throw new ExpressionError(`unsupported method: ${method}`);
        }
        const fn = readProperty(target, method);
        if (typeof fn !== "function") {
          throw new ExpressionError(`not a function: ${method}`);
        }
        return (fn as (...values: unknown[]) => unknown).apply(target, args);
      }
      throw new ExpressionError("unsupported call target");
    }
    default:
      return undefined;
  }
}

export interface ExpressionResult {
  ok: boolean;
  value?: unknown;
  error?: string;
}

/** 解析并求值，异常转为结果对象，调用方不会因表达式错误中断 */
export function tryEvaluateExpression(
  source: string,
  scope: Record<string, unknown> = {},
  extraFunctions?: Record<string, ExpressionFunction>
): ExpressionResult {
  try {
    const ast = new Parser(source).parse();
    const value = evaluateNode(ast, {
      scope: scope ?? {},
      functions: { ...EXPRESSION_FUNCTIONS, ...(extraFunctions ?? {}) },
    });
    return { ok: true, value };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

/** 求值，失败返回 undefined */
export function evaluateExpression(
  source: string,
  scope: Record<string, unknown> = {},
  extraFunctions?: Record<string, ExpressionFunction>
): unknown {
  return tryEvaluateExpression(source, scope, extraFunctions).value;
}

export interface ExpressionValidation {
  ok: boolean;
  error?: string;
  dependencies: string[];
}

/** 校验表达式并提取变量依赖（用于提示与静态检查） */
export function validateExpression(source: string): ExpressionValidation {
  const dependencies = new Set<string>();
  try {
    const ast = new Parser(source).parse();
    collectDependencies(ast, dependencies);
    return { ok: true, dependencies: Array.from(dependencies) };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : String(error),
      dependencies: [],
    };
  }
}

function collectDependencies(node: ExprNode, dependencies: Set<string>) {
  switch (node.type) {
    case "identifier":
      if (!BLOCKED_KEYS.has(node.name)) dependencies.add(node.name);
      break;
    case "array":
      node.items.forEach((item) => collectDependencies(item, dependencies));
      break;
    case "unary":
      collectDependencies(node.argument, dependencies);
      break;
    case "binary":
      collectDependencies(node.left, dependencies);
      collectDependencies(node.right, dependencies);
      break;
    case "conditional":
      collectDependencies(node.test, dependencies);
      collectDependencies(node.consequent, dependencies);
      collectDependencies(node.alternate, dependencies);
      break;
    case "member":
      collectDependencies(node.object, dependencies);
      if (node.propertyNode) collectDependencies(node.propertyNode, dependencies);
      break;
    case "call":
      if (node.callee.type === "identifier") {
        // 函数名不计入变量依赖
      } else {
        collectDependencies(node.callee, dependencies);
      }
      node.args.forEach((arg) => collectDependencies(arg, dependencies));
      break;
    default:
      break;
  }
}
