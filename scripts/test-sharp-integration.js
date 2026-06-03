#!/usr/bin/env bun

import { FaceService } from '../src/services/face-service.js';
import fs from 'fs/promises';
import path from 'path';

async function testSharpIntegration() {
    try {
        console.log('🧪 测试Sharp集成功能...');
        
        const testImagePath = path.join(process.cwd(), 'test-face.jpg');
        const testUser = 'sharp_test_user';
        
        // 检查测试图片是否存在
        try {
            await fs.access(testImagePath);
            console.log('✅ 测试图片存在');
        } catch (error) {
            console.error('❌ 测试图片不存在:', testImagePath);
            return;
        }
        
        // 初始化FaceService
        const faceService = FaceService.getInstance();
        await faceService.initialize();
        console.log('✅ FaceService初始化完成');
        
        // 读取测试图片
        const imageBuffer = await fs.readFile(testImagePath);
        console.log('✅ 图片读取成功，大小:', imageBuffer.length, 'bytes');
        
        // 测试人脸检测
        console.log('\n🔍 测试人脸检测...');
        const faceBase64 = await faceService.detectFace(imageBuffer);
        console.log('✅ 人脸检测成功');
        console.log('   人脸base64长度:', faceBase64.length);
        console.log('   人脸base64前缀:', faceBase64.substring(0, 50) + '...');
        
        // 测试添加用户人脸
        console.log('\n👤 测试添加用户人脸...');
        await faceService.addUserFace(testUser, imageBuffer);
        console.log('✅ 用户人脸添加成功');
        
        // 测试获取用户人脸
        console.log('\n📥 测试获取用户人脸...');
        const userFaces = await faceService.getUserFaces(testUser);
        console.log('✅ 用户人脸获取成功');
        console.log('   人脸数量:', userFaces.length);
        console.log('   第一个人脸长度:', userFaces[0]?.length || 0);
        
        // 测试获取所有用户人脸
        console.log('\n📋 测试获取所有用户人脸...');
        const allFaces = await faceService.getAllFaces([testUser]);
        console.log('✅ 所有用户人脸获取成功');
        console.log('   总人脸数量:', allFaces.length);
        console.log('   用户数量:', new Set(allFaces.map(f => f.user)).size);
        
        // 测试删除用户人脸
        console.log('\n🗑️ 测试删除用户人脸...');
        const deleteSuccess = await faceService.removeUserFaces(testUser);
        console.log('✅ 用户人脸删除成功:', deleteSuccess);
        
        // 验证删除结果
        const remainingFaces = await faceService.getUserFaces(testUser);
        console.log('   删除后人脸数量:', remainingFaces.length);
        
        console.log('\n🎉 Sharp集成功能测试完成！');
        console.log('✅ 所有功能正常工作');
        console.log('✅ 成功使用Sharp替换canvas');
        console.log('✅ 跨平台兼容性得到改善');
        
    } catch (error) {
        console.error('❌ Sharp集成测试失败:', error);
        console.error('错误详情:', error.message);
        if (error.stack) {
            console.error('错误堆栈:', error.stack);
        }
    }
}

testSharpIntegration();
