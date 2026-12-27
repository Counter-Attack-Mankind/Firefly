import { existsSync } from "node:fs";

/**
 * 构建产物根目录。
 *
 * 静态站点和 Workers 共用 dist，兼容旧版适配器生成的 dist/client。
 */
export function resolveSiteRoot(): string {
	return existsSync("dist/client") ? "dist/client" : "dist";
}
