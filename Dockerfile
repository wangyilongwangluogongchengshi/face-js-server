# 使用 Bun Alpine 镜像进行构建
# FROM docker.genee.cn/oven/bun:alpine AS builder
FROM oven/bun:1.2.2-alpine AS builder

# 配置阿里云的apk镜像源
RUN sed -i 's/dl-cdn.alpinelinux.org/mirrors.aliyun.com/g' /etc/apk/repositories

# 安装基本构建工具（Sharp通常不需要额外的图像库）
RUN apk add --no-cache \
    build-base \
    python3 \
    make \
    g++

# 设置工作目录
WORKDIR /app

# 复制 package.json 和 bun.lock
COPY package.json bunfig.toml bun.lock ./

# 复制 scripts 目录（用于 postinstall 脚本）
COPY models ./models
COPY scripts/download-models.js ./scripts/

# 安装依赖
RUN bun install

# 复制源代码
COPY . .

# 构建应用
RUN bun run build

# 保持容器运行以便复制文件
CMD ["tail", "-f", "/dev/null"]