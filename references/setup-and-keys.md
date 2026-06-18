# 代理配置说明

本 skill 不再依赖单一内部代理。生图和文本扩写通过环境变量选择后端，支持以下两种：

## 后端一：OpenAI GPT Image 2（默认）

```bash
export OPENAI_API_KEY="sk-..."
export IMAGE_BACKEND="openai"  # 默认值，可不设
```

### 文本扩写

文本扩写（两阶段的第一步）调用 OpenAI Chat Completions API：

```json
POST https://api.openai.com/v1/chat/completions
{
  "model": "gpt-4o",
  "messages": [
    {"role": "system", "content": "..."},
    {"role": "user", "content": "..."}
  ]
}
```

### 生图

生图调用 OpenAI Images API（gpt-image-2 模型）：

```json
POST https://api.openai.com/v1/images/generations
{
  "model": "gpt-image-2",
  "prompt": "...",
  "n": 1,
  "size": "1536x1024",
  "quality": "high",
  "output_format": "b64_json"
}
```

返回图片位于 `response.data[0].b64_json`（Base64 编码的 PNG）。

### 尺寸约束（gpt-image-2）

- 最大边缘长度 ≤ 3840px
- 两条边缘都必须是 16px 的倍数
- 长边与短边比例 ≤ 3:1
- 总像素数：655,360 ~ 8,294,400

### 质量档位

| quality | 费用（参考） | 适用场景 |
|---------|------------|---------|
| `auto` | 系统自动判断 | 默认推荐 |
| `low` | ~$0.04/张 | 快速预览、草图 |
| `medium` | ~$0.10/张 | 标准生产 |
| `high` | ~$0.19/张 | 高清印刷、专业级 |

## 后端二：Seedance 2.0

```bash
export SEEDANCE_API_KEY="your-seedance-api-key"
export SEEDANCE_BASE_URL="https://api.seedance.ai/v1"  # 按实际服务地址配置
export IMAGE_BACKEND="seedance"
```

### 预期 API 格式

Seedance 2.0 图像生成请求格式：

```json
POST {SEEDANCE_BASE_URL}/images/generations
{
  "model": "seedance-2.0",
  "prompt": "...",
  "n": 1,
  "size": "1536x1024",
  "quality": "high"
}
```

返回格式参考 OpenAI 兼容格式，含 `data[0].b64_json` 字段。

> 注：Seedance 2.0 的详细 API 参数以官方文档为准。
> 如果 Seedance 使用 OpenAI 兼容格式，则无需修改任何代码。
> 若格式不同，请在 `lib.mjs` 的 `BACKENDS.seedance` 配置中覆盖请求构建函数。

## 健康检查

```bash
# OpenAI
curl -sf https://api.openai.com/v1/models \
  -H "Authorization: Bearer $OPENAI_API_KEY" | head -c 200

# Seedance（按实际服务地址）
curl -sf ${SEEDANCE_BASE_URL}/models \
  -H "Authorization: Bearer $SEEDANCE_API_KEY" | head -c 200
```

## 排障

- **401 Unauthorized**：检查 API Key 是否正确设置
- **429 Too Many Requests**：触发速率限制，等待后重试
- **尺寸不支持**：gpt-image-2 要求尺寸被 16 整除，比例 ≤ 3:1
- **超时**：生图请求时间较长，可用 `--timeout <seconds>` 增加超时
- **未找到图片结果**：查看 stderr 中的错误信息
- **透明背景**：gpt-image-2 不支持 `transparent` 背景输出；用 `remove-bg.py` 后处理
