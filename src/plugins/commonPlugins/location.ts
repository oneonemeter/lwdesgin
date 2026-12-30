export function Location(val?: unknown): string {
    if (typeof val !== "string") return "center";
    if (val === "chart.position.left" || val === "left") return "left";
    if (val === "chart.position.right" || val === "right") return "right";
    if (val === "chart.position.center" || val === "center") return "center";
    return val || "center";
}

export function Reverse(val?: unknown): string | undefined {
    if (typeof val !== "string") return undefined;
    if (val === "chart.direction.left" || val === "left") return "left";
    return val;
}

export function ChartType(type?: unknown): string {
    if (typeof type !== "string") return "line";
    if (type === "chart.type.line" || type === "line") return "line";
    if (type === "chart.type.bar" || type === "bar") return "bar";
    if (type === "chart.type.pie" || type === "pie") return "pie";
    return type || "line";
}
