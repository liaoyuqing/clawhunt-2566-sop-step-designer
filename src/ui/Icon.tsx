/**
 * 图标：统一走 tdesign-icons-react，尺寸与颜色跟随 TDesign 的 CSS 变量。
 * 图标只做装饰（aria-hidden），语义交给所在按钮的 aria-label。
 */
import type { ComponentType, SVGProps } from "react";
import {
  AddIcon,
  CheckCircleFilledIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  DeleteIcon,
  FileIcon,
  FolderIcon,
  ArrowDownIcon,
  ArrowUpIcon,
  SearchIcon,
  StarFilledIcon,
  TaskIcon,
  UsergroupIcon,
} from "tdesign-icons-react";

export type IconName =
  | "add"
  | "up"
  | "down"
  | "delete"
  | "search"
  | "star"
  | "member"
  | "file"
  | "folder"
  | "up_caret"
  | "down_caret"
  | "task"
  | "check";

const REGISTRY: Record<IconName, ComponentType<SVGProps<SVGSVGElement>>> = {
  add: AddIcon,
  up: ArrowUpIcon,
  down: ArrowDownIcon,
  delete: DeleteIcon,
  search: SearchIcon,
  star: StarFilledIcon,
  member: UsergroupIcon,
  file: FileIcon,
  folder: FolderIcon,
  up_caret: ChevronUpIcon,
  down_caret: ChevronDownIcon,
  task: TaskIcon,
  check: CheckCircleFilledIcon,
} as unknown as Record<IconName, ComponentType<SVGProps<SVGSVGElement>>>;

export interface IconProps {
  name: IconName;
  size?: number | string;
}

export function Icon({ name, size = "1em" }: IconProps) {
  const Component = REGISTRY[name];
  return <Component aria-hidden="true" focusable="false" style={{ fontSize: size }} />;
}
