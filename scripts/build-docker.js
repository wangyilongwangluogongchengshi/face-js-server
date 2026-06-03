#!/usr/bin/env bun

import { spawn } from 'child_process';
import { mkdir, rm } from 'fs/promises';
import path from 'path';

const DIST_DIR = path.join(process.cwd(), 'dist');
const BUILD_PLATFORM = 'linux/amd64';

async function runCommand(command, args, options = {}) {
    return new Promise((resolve, reject) => {
        console.log(`执行命令: ${command} ${args.join(' ')}`);

        const child = spawn(command, args, {
            stdio: 'inherit',
            ...options,
        });

        child.on('close', (code) => {
            if (code === 0) {
                resolve();
            } else {
                reject(new Error(`命令执行失败，退出码: ${code}`));
            }
        });

        child.on('error', (error) => {
            reject(error);
        });
    });
}

async function setupBuildx() {
    try {
        console.log('🔧 检查 Docker Buildx...');

        // 检查是否已启用 buildx
        try {
            await runCommand('docker', ['buildx', 'version']);
        } catch (error) {
            throw new Error('Docker Buildx 未安装或未启用');
        }

        // 检查默认builder状态
        console.log('🔍 检查默认构建器状态...');
        try {
            const { execSync } = await import('child_process');
            const builders = execSync('docker buildx ls --format json', { encoding: 'utf8' });
            const builderList = JSON.parse(builders);

            // 查找可用的builder
            const availableBuilder = builderList.find(
                (builder) =>
                    builder.status === 'running' && (builder.name === 'default' || builder.name === 'desktop-linux'),
            );

            if (availableBuilder) {
                console.log(`✅ 使用构建器: ${availableBuilder.name}`);
                return availableBuilder.name;
            } else {
                console.log('⚠️ 没有找到可用的构建器，使用默认构建器');
                return 'default';
            }
        } catch (error) {
            console.log('⚠️ 无法检查构建器状态，使用默认构建器');
            return 'default';
        }
    } catch (error) {
        console.error('❌ Docker Buildx 检查失败:', error.message);
        throw error;
    }
}

async function buildLinuxWithBuildx() {
    try {
        console.log('🚀 使用 Docker Buildx 构建 Linux AMD64 版本...');

        // 清理并创建输出目录
        try {
            await rm(DIST_DIR, { recursive: true, force: true });
        } catch (error) {
            // 目录不存在，忽略错误
        }
        await mkdir(DIST_DIR, { recursive: true });

        // 设置 buildx
        await setupBuildx();

        // 检查是否存在专门的buildx Dockerfile
        const dockerfilePath = 'Dockerfile';
        console.log(`📄 使用 Dockerfile: ${dockerfilePath}`);

        // 构建临时构建容器
        console.log('🐳 构建临时构建容器...');
        const buildArgs = [
            'buildx',
            'build',
            '--platform',
            BUILD_PLATFORM,
            '--tag',
            'face-service-builder:temp',
            '--load', // 加载到本地镜像
            '-f',
            dockerfilePath,
            '--target',
            'builder', // 只构建构建阶段
            '.',
        ];

        await runCommand('docker', buildArgs);

        // 创建容器并复制构建结果
        console.log('📦 从容器中提取构建结果...');
        const containerName = 'face-service-temp';

        try {
            // 停止并删除可能存在的容器
            await runCommand('docker', ['rm', '-f', containerName]);
        } catch (error) {
            // 容器不存在，忽略错误
        }

        // 创建容器
        await runCommand('docker', ['create', '--name', containerName, 'face-service-builder:temp']);

        // 复制构建结果
        await runCommand('docker', ['cp', `${containerName}:/app/dist/.`, DIST_DIR]);
        await runCommand('docker', ['cp', `${containerName}:/app/models`, DIST_DIR]);

        // 复制 package.json
        await runCommand('docker', ['cp', `${containerName}:/app/package.json`, DIST_DIR]);

        // 复制 Sharp 原生依赖
        console.log('📦 复制 Sharp 原生依赖...');
        try {
            // 创建 node_modules 目录
            await mkdir(path.join(DIST_DIR, 'node_modules'), { recursive: true });

            // 复制 Sharp 主模块
            await runCommand('docker', [
                'cp',
                `${containerName}:/app/node_modules/sharp`,
                path.join(DIST_DIR, 'node_modules/'),
            ]);

            // 复制 Sharp 平台特定依赖
            await runCommand('docker', [
                'cp',
                `${containerName}:/app/node_modules/@img`,
                path.join(DIST_DIR, 'node_modules/'),
            ]);

            console.log('✅ Sharp 原生依赖复制成功');
        } catch (error) {
            console.error('❌ Sharp 原生依赖复制失败:', error.message);
            console.log('💡 提示: 在生产环境中需要重新安装 Sharp 依赖');
        }

        // 清理容器和镜像
        await runCommand('docker', ['rm', containerName]);
        await runCommand('docker', ['rmi', 'face-service-builder:temp']);

        // 创建 README
        const readme = `# 人脸识别服务 - Linux AMD64 版本

## 部署说明

1. 确保目标服务器已安装 Bun
2. 上传此目录内的所有内容到服务器的目标目录
3. 在目标目录运行: \`bun run index.js\`

## 文件说明

- \`index.js\`: 主程序文件
- \`models/\`: 模型文件
- \`node_modules/\`: 包含 Sharp 原生依赖

## 端口

默认端口: 3000

可以通过环境变量 PORT 修改端口。

## 环境变量

- \`PORT\`: 服务端口（默认: 3000）
- \`FACES_DIR\`: 人脸数据目录路径（默认: ./faces）

## 系统要求

- Linux AMD64 架构
- Bun 运行时
- 至少 2GB 内存

## 依赖说明

- **Sharp图像处理**: 已包含 Linux AMD64 原生依赖
- **TensorFlow.js**: 使用WASM后端，无需额外依赖
- **其他依赖**: 纯JavaScript依赖，无需编译

## 构建信息

- 构建工具: Docker Buildx
- 目标平台: linux/amd64
- 构建时间: ${new Date().toISOString()}
- 使用的Dockerfile: ${dockerfilePath}
`;

        await Bun.write(path.join(DIST_DIR, 'README.md'), readme);

        console.log('✅ Linux AMD64 版本构建完成！');
        console.log(`📁 输出目录: ${DIST_DIR}`);
        console.log('🚀 在 Linux 服务器上运行: bun run index.js');
    } catch (error) {
        console.error('❌ 构建失败:', error.message);
        process.exit(1);
    }
}

buildLinuxWithBuildx();
