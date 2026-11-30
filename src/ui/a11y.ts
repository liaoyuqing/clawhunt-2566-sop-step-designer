/**
 * 无障碍与测试钩子的统一入口。
 *
 * 背景（实测结论，非推测）：TDesign React 1.19 的组件对 React 18 的属性透传不一致——
 *   - Input / Textarea 会把 aria-label、data-testid 交给自己渲染的元素（Input 给外层的
 *     .t-input__wrap，Textarea 给真正的 textarea）；
 *   - InputNumber / Select / DatePicker 只认 inputProps，且摊到内部包裹节点上；
 *   - Switch / Radio.Group / Checkbox.Group 的根节点不吃 aria-label。
 * 为了让「每个控件都能被 getByTestId 找到、再在内部找到真正的可交互元素」，
 * 统一做法是：交互语义放在我们自己拥有的包装节点上，控件只负责渲染。
 * 这样测试与读屏都不依赖 TDesign 内部结构，升级到新版本也不会失效。
 */

/** 组容器（单选组、多选组）用的标签：role="group" + aria-label */
export function groupProps(label: string): { role: "group"; "aria-label": string } {
  return { role: "group", "aria-label": label };
}

/** 在容器里取第一个真正的可交互元素（input / textarea / button） */
export function interactorOf(host: HTMLElement | null): HTMLElement | null {
  if (!host) return null;
  return host.querySelector("input, textarea, button");
}
