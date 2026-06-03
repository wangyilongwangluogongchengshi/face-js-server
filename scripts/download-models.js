// 下载Tiny Face Detector模型文件并复制WASM文件
import { mkdir, writeFile, copyFile, readdir } from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';

// const MODEL_BASE_URL = 'https://cdn.jsdelivr.net/gh/vladmandic/face-api@master/model';
// 或者使用 unpkg CDN
const MODEL_BASE_URL = 'https://unpkg.com/@vladmandic/face-api@1.7.15/model';
const MODELS_DIR = './models';
const WASM_DIR = path.join(MODELS_DIR, 'wasm');

const models = [
    {
        name: 'tiny_face_detector_model-weights_manifest.json',
        url: `${MODEL_BASE_URL}/tiny_face_detector_model-weights_manifest.json`,
    },
    {
        name: 'tiny_face_detector_model.bin',
        url: `${MODEL_BASE_URL}/tiny_face_detector_model.bin`,
    },
];

async function downloadModel(model) {
    try {
        console.log(`📥 下载模型: ${model.name}`);
        const response = await fetch(model.url);

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        const buffer = await response.arrayBuffer();
        const filePath = path.join(MODELS_DIR, model.name);
        await writeFile(filePath, Buffer.from(buffer));
        console.log(`✅ 下载完成: ${model.name}`);
    } catch (error) {
        console.error(`❌ 下载失败: ${model.name}`, error.message);
    }
}

async function copyWasmFiles() {
    try {
        console.log('📁 开始复制WASM文件...');
        
        // 获取node_modules中tfjs-backend-wasm的路径
        const tfjsWasmPath = path.join(process.cwd(), 'node_modules', '@tensorflow', 'tfjs-backend-wasm', 'dist');
        
        if (!existsSync(tfjsWasmPath)) {
            throw new Error(`WASM目录不存在: ${tfjsWasmPath}`);
        }
        
        // 创建WASM目录
        if (!existsSync(WASM_DIR)) {
            await mkdir(WASM_DIR, { recursive: true });
            console.log(`📁 创建WASM目录: ${WASM_DIR}`);
        }
        
        // 读取WASM目录中的所有文件
        const wasmFiles = await readdir(tfjsWasmPath);
        
        // 只过滤出.wasm文件
        const targetFiles = wasmFiles.filter(file => file.endsWith('.wasm'));
        
        console.log(`📋 找到 ${targetFiles.length} 个WASM文件`);
        
        // 复制每个WASM文件
        for (const file of targetFiles) {
            const sourcePath = path.join(tfjsWasmPath, file);
            const targetPath = path.join(WASM_DIR, file);
            
            await copyFile(sourcePath, targetPath);
            console.log(`✅ 复制完成: ${file}`);
        }
        
        console.log('🎉 WASM文件复制完成！');
    } catch (error) {
        console.error('❌ 复制WASM文件失败:', error.message);
        throw error;
    }
}

async function main() {
    try {
        // 创建模型目录
        if (!existsSync(MODELS_DIR)) {
            await mkdir(MODELS_DIR, { recursive: true });
            console.log(`📁 创建目录: ${MODELS_DIR}`);
        }

        console.log('🚀 开始下载Tiny Face Detector模型...\n');

        // 下载所有模型文件
        for (const model of models) {
            if (existsSync(path.join(MODELS_DIR, model.name))) {
                console.log(`✅ 模型已存在: ${model.name}`);
                continue;
            }
            await downloadModel(model);
        }

        console.log('\n📁 开始处理WASM文件...\n');

        // 复制WASM文件
        await copyWasmFiles();

        console.log('\n🎉 所有文件处理完成！');
        console.log('💡 现在可以启动服务: bun run dev');
    } catch (error) {
        console.error('❌ 处理过程出错:', error);
    }
}

main();
