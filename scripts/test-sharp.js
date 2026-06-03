#!/usr/bin/env bun

import sharp from 'sharp';
import fs from 'fs/promises';
import path from 'path';

async function testSharp() {
    try {
        console.log('🧪 测试Sharp图像处理功能...');
        
        const testImagePath = path.join(process.cwd(), 'test-face.jpg');
        
        // 检查测试图片是否存在
        try {
            await fs.access(testImagePath);
            console.log('✅ 测试图片存在');
        } catch (error) {
            console.error('❌ 测试图片不存在:', testImagePath);
            return;
        }
        
        // 读取图片
        const imageBuffer = await fs.readFile(testImagePath);
        console.log('✅ 图片读取成功，大小:', imageBuffer.length, 'bytes');
        
        // 获取图片元数据
        const image = sharp(imageBuffer);
        const metadata = await image.metadata();
        console.log('✅ 图片元数据:', {
            width: metadata.width,
            height: metadata.height,
            format: metadata.format,
            channels: metadata.channels
        });
        
        // 测试转换为RGB
        const rgbBuffer = await image
            .removeAlpha()
            .raw()
            .toBuffer();
        console.log('✅ RGB转换成功，大小:', rgbBuffer.length, 'bytes');
        
        // 测试裁剪功能
        const cropBox = {
            left: 100,
            top: 100,
            width: 200,
            height: 200
        };
        
        const croppedBuffer = await sharp(imageBuffer)
            .extract(cropBox)
            .jpeg({ quality: 80 })
            .toBuffer();
        console.log('✅ 裁剪功能正常，裁剪后大小:', croppedBuffer.length, 'bytes');
        
        // 测试调整大小
        const resizedBuffer = await sharp(imageBuffer)
            .resize(240, 240, {
                fit: 'fill',
                kernel: sharp.kernel.lanczos3
            })
            .jpeg({ quality: 80 })
            .toBuffer();
        console.log('✅ 调整大小功能正常，调整后大小:', resizedBuffer.length, 'bytes');
        
        // 测试转换为base64
        const base64 = `data:image/jpeg;base64,${croppedBuffer.toString('base64')}`;
        console.log('✅ Base64转换成功，长度:', base64.length);
        
        console.log('🎉 Sharp图像处理功能测试完成！');
        
    } catch (error) {
        console.error('❌ Sharp测试失败:', error);
        console.error('错误详情:', error.message);
        if (error.stack) {
            console.error('错误堆栈:', error.stack);
        }
    }
}

testSharp();
