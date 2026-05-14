# PPT AI 模板

这是一个给普通用户使用的 PPT 自动生成模板。用户只需要把资料放进 `resources/`，告诉 AI 要生成或修改 PPT；生成后的文件会输出到 `output/`。

详细规则统一见 `AGENTS.md`。

## 怎么用

1. 把要参考的 PDF、Word、图片、Excel、Logo 或 PPT 模板放进 `resources/`。
2. 打开 AI/Codex，让它读取这个文件夹。
3. 对 AI 说：

```text
请读取 resources 里的资料，按 AGENTS.md 生成一份 PPT，并完成预览检查。
```

4. 生成好的 PPT 会在 `output/`。

## 文件夹说明

- `resources/`：放用户资料。
- `output/`：放生成好的 PPT。
- `workspace/preview/`：AI 导出的每页预览图。
- `workspace/logs/`：环境检查和质量检查记录。
- `src/`：PPT 生成和验证代码。

## 继续修改 PPT

如果已经生成过 PPT，可以对 AI 说：

```text
请基于 output 里最新的 PPT 继续修改，并按 AGENTS.md 完成检查后输出新版本。
```

AI 会默认选择 `output/` 中时间最新的 `.pptx`。

## 首次使用

第一次在一台电脑上使用时，可以先对 AI 说：

```text
请按 AGENTS.md 检查当前电脑环境，缺什么就帮我处理，处理不了的再告诉我。
```

普通用户不需要学习或配置开发工具。环境没配好时，请交给安装者处理。

开发者维护模板时，可阅读 `src/README.md` 了解代码结构和规则落地方式。
