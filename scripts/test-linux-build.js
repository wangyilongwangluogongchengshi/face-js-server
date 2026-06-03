#!/usr/bin/env bun

import fs from 'fs/promises';
import path from 'path';

async function testLinuxBuild() {
    try {
        console.log('🧪 测试Linux构建版本...');
        
        const distDir = path.join(process.cwd(), 'dist');
        
        // 检查dist目录是否存在
        try {
            await fs.access(distDir);
            console.log('✅ dist目录存在');
        } catch (error) {
            console.error('❌ dist目录不存在，请先运行构建命令');
            return;
        }
        
        // 检查必要文件
        const requiredFiles = [
            'index.js',
            'package.json',
            'README.md'
        ];
        
        for (const file of requiredFiles) {
            try {
                await fs.access(path.join(distDir, file));
                console.log(`✅ ${file} 存在`);
            } catch (error) {
                console.error(`❌ ${file} 不存在`);
                return;
            }
        }
        
        // 检查models目录
        try {
            const modelsDir = path.join(distDir, 'models');
            await fs.access(modelsDir);
            const modelFiles = await fs.readdir(modelsDir);
            console.log(`✅ models目录存在，包含 ${modelFiles.length} 个文件`);
        } catch (error) {
            console.error('❌ models目录不存在');
            return;
        }
        
        // 检查faces目录
        try {
            const facesDir = path.join(distDir, 'faces');
            await fs.access(facesDir);
            console.log('✅ faces目录存在');
        } catch (error) {
            console.log('⚠️ faces目录不存在，将在运行时创建');
        }
        
        // 检查node_modules目录（包含Sharp原生依赖）
        try {
            const nodeModulesDir = path.join(distDir, 'node_modules');
            await fs.access(nodeModulesDir);
            const sharpDir = path.join(nodeModulesDir, 'sharp');
            await fs.access(sharpDir);
            console.log('✅ node_modules目录存在，包含Sharp原生依赖');
        } catch (error) {
            console.log('⚠️ node_modules目录或Sharp依赖不存在');
        }
        
        // 检查package.json内容
        try {
            const packagePath = path.join(distDir, 'package.json');
            const packageContent = await fs.readFile(packagePath, 'utf-8');
            const packageJson = JSON.parse(packageContent);
            
            console.log('✅ package.json 格式正确');
            console.log(`   项目名称: ${packageJson.name}`);
            console.log(`   版本: ${packageJson.version}`);
            console.log(`   主文件: ${packageJson.main}`);
        } catch (error) {
            console.error('❌ package.json 格式错误:', error.message);
        }
        
        // 检查README.md内容
        try {
            const readmePath = path.join(distDir, 'README.md');
            const readmeContent = await fs.readFile(readmePath, 'utf-8');
            
            if (readmeContent.includes('Linux AMD64')) {
                console.log('✅ README.md 包含正确的平台信息');
            } else {
                console.log('⚠️ README.md 可能缺少平台信息');
            }
        } catch (error) {
            console.error('❌ 无法读取README.md');
        }
        
        // 计算文件大小
        try {
            const indexJsPath = path.join(distDir, 'index.js');
            const stats = await fs.stat(indexJsPath);
            const sizeInMB = (stats.size / (1024 * 1024)).toFixed(2);
            console.log(`📦 主程序文件大小: ${sizeInMB} MB`);
        } catch (error) {
            console.error('❌ 无法获取文件大小');
        }
        
        console.log('\n🎉 Linux构建版本测试完成！');
        console.log('✅ 所有必要文件都存在');
        console.log('✅ 构建产物可以用于部署');
        console.log('\n📋 部署步骤:');
        console.log('1. 将 dist/ 目录内的所有内容上传到Linux服务器的目标目录');
        console.log('2. 确保服务器已安装Bun');
        console.log('3. 在目标目录运行: bun run index.js');
        
    } catch (error) {
        console.error('❌ 测试失败:', error.message);
    }
}

testLinuxBuild();
