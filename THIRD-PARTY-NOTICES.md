# 第三方组件声明 / Third-Party Notices

本项目包含以下第三方组件，在此按其许可要求保留声明。

## 1. archify 图表运行时（内嵌于 `diagrams/*.html`）

`diagrams/` 下的 7 张交互图表页面内嵌了 [archify](https://github.com/tt-a1i) 生成的图表运行时代码，基于 MIT 许可，原始版权声明如下：

```
MIT License

Copyright (c) 2026 tt-a1i (Archify)
Copyright (c) 2025 Cocoon AI (original "architecture-diagram-generator")
```

（完整 MIT 许可文本见本仓库 [LICENSE](LICENSE)，两者使用同一许可证。）

## 2. JetBrains Mono 字体（可选加载）

7 张图表页面会尝试从 Google Fonts 加载 [JetBrains Mono](https://www.jetbrains.com/lp/mono/) 字体，采用 **SIL Open Font License 1.1** 授权。加载为非阻塞式，加载失败（如离线）时自动回退到系统等宽字体，不影响任何功能。
