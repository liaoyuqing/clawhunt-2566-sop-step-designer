/** 附件 / 人员：TDesign Upload；预览态禁用，只展示入口与条数上限。 */
import { Upload } from "tdesign-react";

export interface UploadFieldProps {
  label: string;
  max?: number;
  disabled?: boolean;
  text?: string;
  /** 计数单位，附件用「个附件」，人员用「人」 */
  unit?: string;
}

export function UploadField({ label, max = 5, disabled, text, unit = "个附件" }: UploadFieldProps) {
  return (
    <div className="upload-field" data-upload-label={label}>
      <Upload
        disabled={disabled}
        max={max}
        draggable={false}
        accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg,.zip"
      >
        <span className="upload-field__text">{text ?? "点击或拖拽文件到此处"}</span>
      </Upload>
      <span className="upload-field__meta">最多 {max} {unit}</span>
    </div>
  );
}
