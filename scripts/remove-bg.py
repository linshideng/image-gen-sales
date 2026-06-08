#!/usr/bin/env python3
"""把图片的浅色背景抠成透明（logo/图标常用）。

将所有浅色像素（R,G,B 都超过阈值）的 alpha 置 0，
对环形/镂空 logo 也有效（内外浅色区域都会被抠掉）。

用法:
    python remove-bg.py input.png [output.png] [threshold]

参数:
    input.png    输入图片
    output.png   输出路径（省略则原地覆盖）
    threshold    浅色判定阈值，默认 215（0-255，越大越严格）

依赖: pillow, numpy
"""
import sys
from PIL import Image
import numpy as np

if len(sys.argv) < 2:
    print(__doc__)
    sys.exit(1)

input_path = sys.argv[1]
output_path = sys.argv[2] if len(sys.argv) > 2 else input_path
threshold = int(sys.argv[3]) if len(sys.argv) > 3 else 215

img = Image.open(input_path).convert('RGBA')
data = np.array(img)

r, g, b = data[:, :, 0], data[:, :, 1], data[:, :, 2]
bg_mask = (r > threshold) & (g > threshold) & (b > threshold)

data[bg_mask, 3] = 0

result = Image.fromarray(data)
result.save(output_path)
print(f'Done! Transparent pixels: {bg_mask.sum()} / {bg_mask.size}')
print(f'Output: {output_path}')
