# Chrome AI 翻译

Chrome 浏览器翻译扩展，支持划词翻译和整页翻译，完全免费，无需 API Key。

## 功能

- **划词翻译**：选中页面文本后自动显示翻译气泡
- **整页翻译**：一键翻译整个页面，支持双语对照与恢复原文
- **快捷键**：Alt+T 触发整页翻译

## 安装

1. 打开 Chrome 浏览器，访问 `chrome://extensions/`
2. 开启「开发者模式」
3. 点击「加载已解压的扩展程序」
4. 选择本项目目录

## 设置

点击扩展图标，选择「设置」可配置：

- 源语言（支持自动检测）
- 目标语言

## 翻译服务

使用 [MyMemory](https://mymemory.translated.net/) 免费翻译 API，无需注册或配置，安装即用。匿名用户每日约 5000 字符；注册用户可获更高额度。

## 图标生成

如需重新生成图标：

```bash
pip install Pillow
python scripts/generate_icons.py
```

## TODO
功能可用，但是免费限额太小；未来有找到合适的免费翻译API，再做优化。
