# 人脸识别服务 `@genee/face-service`

基于Bun和TensorFlow.js的高性能人脸识别服务，支持人脸检测、提取和用户管理。

## ✨ 特性

- 🚀 **高性能**: 基于Bun运行时，启动速度快
- 🎯 **精准检测**: 使用Tiny Face Detector模型，检测准确率高
- 🖼️ **图像处理**: 集成Sharp库，支持多种图像格式
- 💾 **数据持久化**: 文件系统存储，简单可靠
- 🐳 **容器化**: 支持Docker和Docker Compose部署
- 🔧 **环境配置**: 支持环境变量自定义配置
- 📊 **健康检查**: 内置健康检查和API文档

## 🛠️ 技术栈

- **运行时**: Bun
- **框架**: Koa3 + @koa/router
- **图像处理**: Sharp (替换canvas，提升跨平台兼容性)
- **AI模型**: @vladmandic/face-api (Tiny Face Detector)
- **机器学习**: @tensorflow/tfjs-backend-wasm
- **文件上传**: @koa/multer
- **跨域支持**: @koa/cors
- **开发语言**: TypeScript

## 🚀 快速开始

### 安装依赖
```bash
# 克隆项目
git clone <repository-url>
cd face

# 安装依赖（会自动下载模型文件）
bun install
```

### 启动服务
```bash
# 开发模式
bun run dev

# 生产模式
bun run build
bun run start
```

### 环境变量配置
```bash
# 自定义端口和数据目录
PORT=8080 FACES_DIR=/data/faces bun run dev
```

## 📋 API接口

### 健康检查
```http
GET /health
```

### 人脸检测
```http
POST /api/v2/face
Content-Type: multipart/form-data

# 返回检测到的人脸base64数据
{
  "face": "data:image/jpeg;base64,..."
}
```

### 用户人脸管理
```http
# 添加用户人脸
POST /api/v2/face/:user
Content-Type: multipart/form-data

# 获取用户人脸
GET /api/v2/faces/:user

# 获取多用户人脸
GET /api/v2/faces?user$=user1,user2,user3

# 删除用户人脸
DELETE /api/v2/face/:user
```

### API文档
访问 `http://localhost:3000/api/docs` 查看完整的API文档。

## 🧪 测试

```bash
# 基础功能测试
bun run test:model-loading      # 测试模型加载
bun run test:api               # 测试API接口
bun run test:file-persistence  # 测试文件持久化

# Sharp集成测试
bun run test:sharp             # 测试Sharp基础功能
bun run test:sharp-integration # 测试Sharp完整集成

# 构建测试
bun run test:linux-build       # 测试Linux构建版本
```

## 🐳 部署

### Docker Compose部署（推荐）

```bash
# 1. 构建项目
bun run build:docker:linux

# 2. 启动服务
docker compose up -d

# 3. 查看日志
docker compose logs -f
```

### Docker构建

```bash
# 构建Linux AMD64版本（生产环境推荐）
bun run build:docker

# 传统Docker构建
docker build -t face-service .
```

### 本地部署

```bash
# 构建项目
bun run build

# 启动服务
bun run start
```

## ⚙️ 配置

### 环境变量

| 变量名 | 默认值 | 说明 |
|--------|--------|------|
| `PORT` | `3000` | 服务端口 |
| `FACES_DIR` | `./faces` | 人脸数据目录路径 |

### 配置示例

```bash
# 开发环境
PORT=8080 FACES_DIR=/tmp/faces bun run dev

# Docker环境
docker run -e PORT=8080 -e FACES_DIR=/app/data/faces \
  -v /host/data:/app/data face-service:latest

# Docker Compose
FACES_DIR=/data/faces PORT=8080 docker compose up -d
```

## 📁 项目结构

```
face/
├── src/                    # 源代码
│   ├── services/          # 业务逻辑
│   ├── utils/             # 工具函数
│   └── index.ts           # 入口文件
├── models/                # AI模型文件
├── faces/                 # 人脸数据目录（运行时创建）
├── dist/                  # 构建输出
├── scripts/               # 构建和测试脚本
├── compose.yml            # Docker Compose配置
├── Dockerfile             # Docker构建文件
├── Dockerfile.buildx      # Docker Buildx构建文件
└── package.json
```

## 🔧 构建说明

### Docker Buildx优势
- **多平台支持**: 支持linux/amd64、linux/arm64等架构
- **并行构建**: 多平台并行构建，提高效率
- **缓存优化**: 更好的构建缓存管理
- **国内加速**: 使用清华大学apk镜像源

### 构建产物
```bash
dist/
├── index.js              # 主程序文件
├── models/               # 模型文件
├── node_modules/         # 包含Sharp原生依赖
├── package.json          # 依赖配置
└── README.md            # 部署说明
```

## 📊 性能对比

| 特性 | Canvas | Sharp |
|------|--------|-------|
| 跨平台兼容性 | 需要编译原生模块 | ✅ 预编译，开箱即用 |
| 安装复杂度 | 高（需要系统依赖） | ✅ 低（npm install即可） |
| 处理速度 | 中等 | ✅ 更快 |
| 内存占用 | 较高 | ✅ 更低 |
| 功能丰富度 | 基础 | ✅ 丰富 |
| 维护成本 | 高 | ✅ 低 |

## 🚨 故障排除

### 常见问题

#### Sharp相关问题
```bash
# 重新安装Sharp
bun remove sharp && bun add sharp

# 强制重新安装
bun install --force
```

#### 模型下载失败
```bash
# 手动下载模型
bun run scripts/download-models.js
```

#### Docker构建失败
```bash
# 清理Docker缓存
docker system prune -a

# 重新构建
bun run build:docker:linux
```

#### 端口占用
```bash
# 使用自定义端口
PORT=8080 bun run dev
```

### 日志查看
```bash
# 查看应用日志
docker compose logs -f

# 查看健康状态
curl http://localhost:3000/health
```

## 📄 许可证

MIT License

## 🤝 贡献

欢迎提交Issue和Pull Request！

## 📞 支持

如有问题，请查看：
1. [安装指南](INSTALL.md)
