# 代理配置说明

本 skill 不再要求用户配置 Saturday API Key。生图和文本扩写统一调用既有内部代理：

- 代理基础 URL：`http://10.15.212.158:8080/v1`
- 端点：`POST /v1/responses`
- 模型：`gpt-5.5`
- 生图工具：`{"type":"image_generation","action":"generate"}`

## 为什么走代理

代理负责隔离上游 API Key。Skill 侧只保存路由 token，不读取：

- `SATURDAY_API_KEY`
- `ANTHROPIC_API_KEY`
- `~/.claude/settings.json`
- `~/.openclaw/secrets.env`
- `cc-switch` 数据库

这能避免不同用户本地环境不一致，也避免把上游密钥分发到每个 Skill 运行环境。

## 健康检查

```bash
curl -sf http://10.15.212.158:8080/monitor/alive
```

预期返回：

```json
{"status":"ok"}
```

## 调用形态

文本扩写请求：

```json
{
  "model": "gpt-5.5",
  "reasoning": {"effort": "high"},
  "input": [
    {"role": "system", "content": "..."},
    {"role": "user", "content": "..."}
  ]
}
```

生图请求：

```json
{
  "model": "gpt-5.5",
  "reasoning": {"effort": "high"},
  "input": [
    {
      "role": "user",
      "content": [
        {"type": "input_text", "text": "..."}
      ]
    }
  ],
  "tools": [
    {
      "type": "image_generation",
      "action": "generate",
      "quality": "high",
      "size": "1536x1024"
    }
  ]
}
```

返回图片通常位于：

```text
output[].type == "image_generation_call"
output[].result == "<base64 PNG>"
```

脚本也兼容部分通用图片字段，如 `b64_json`、`base64`、`image_base64`、`data:image/...;base64,...`、`url`。

## 排障

- 代理不可达：先跑健康检查；若失败，说明不是本地 Key 问题。
- 代理超时：生图请求默认超时较长，可用 `--timeout <seconds>` 调整。
- 未找到图片结果：查看输出目录里的 `raw` 响应或 stderr；常见原因是代理返回文本错误而非 `image_generation_call`。
- 需要透明背景：优先在 prompt 中明确 `transparent background, PNG alpha channel`；`imagegen.mjs` 在 `background=transparent` 时会自动尝试调用 `scripts/remove-bg.py` 去除浅色/棋盘格背景。
