import { afterEach } from "vitest";
import { cleanup } from "@testing-library/react";

// 每个用例结束后卸载 React 树，避免 jsdom 里的节点串味
afterEach(() => {
  cleanup();
});
