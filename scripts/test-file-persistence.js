// 测试用户人脸数据的文件持久化功能
import { FaceService } from '../src/services/face-service.js';
import { readFileSync } from 'fs';
import path from 'path';

async function testFilePersistence() {
  console.log('🧪 测试用户人脸数据文件持久化功能...');
  
  try {
    const faceService = FaceService.getInstance();
    
    console.log('📥 开始初始化FaceService...');
    await faceService.initialize();
    
    console.log('✅ 模型加载成功！');
    
    // 读取测试图片
    const testImagePath = path.join(process.cwd(), 'test-face.jpg');
    console.log('📷 读取测试图片:', testImagePath);
    
    try {
      const imageBuffer = readFileSync(testImagePath);
      console.log('✅ 图片读取成功，大小:', imageBuffer.length, 'bytes');
      
      // 测试添加用户人脸
      const testUser = 'testuser123';
      console.log('👤 测试用户:', testUser);
      
      console.log('🔍 添加第一个用户人脸...');
      await faceService.addUserFace(testUser, imageBuffer);
      
      console.log('🔍 添加第二个用户人脸...');
      await faceService.addUserFace(testUser, imageBuffer);
      
      // 验证文件是否创建
      const facesDir = path.join(process.cwd(), 'faces');
      const userFaceFile = path.join(facesDir, `${testUser}.faces`);
      console.log('📁 用户人脸文件路径:', userFaceFile);
      
      // 检查文件是否存在
      const fs = await import('fs/promises');
      try {
        const stats = await fs.stat(userFaceFile);
        console.log('✅ 用户人脸文件创建成功，大小:', stats.size, 'bytes');
        
        // 读取文件内容
        const fileContent = await fs.readFile(userFaceFile, 'utf-8');
        const faces = JSON.parse(fileContent);
        console.log('📊 文件中的用户人脸数量:', faces.length);
        console.log('🎯 第一个face的base64前缀:', faces[0].substring(0, 50) + '...');
        
        // 测试获取用户人脸
        console.log('🔍 获取用户人脸...');
        const retrievedFaces = await faceService.getUserFaces(testUser);
        console.log('✅ 获取用户人脸成功，数量:', retrievedFaces.length);
        
        // 测试获取所有人脸
        console.log('🔍 获取所有人脸...');
        const allFaces = await faceService.getAllFaces();
        console.log('✅ 获取所有人脸成功，总数:', allFaces.length);
        
        // 测试删除用户人脸
        console.log('🗑️ 删除用户人脸...');
        const deleteSuccess = await faceService.removeUserFaces(testUser);
        console.log('✅ 删除用户人脸结果:', deleteSuccess);
        
        // 验证文件是否删除
        try {
          await fs.stat(userFaceFile);
          console.log('❌ 文件仍然存在');
        } catch (error) {
          if (error.code === 'ENOENT') {
            console.log('✅ 文件已成功删除');
          } else {
            console.log('❌ 检查文件删除状态时出错:', error.message);
          }
        }
        
      } catch (error) {
        console.error('❌ 检查用户人脸文件失败:', error.message);
      }
      
    } catch (imageError) {
      console.error('❌ 图片处理失败:', imageError.message);
      if (imageError.message.includes('ENOENT')) {
        console.log('💡 请确保 test-face.jpg 文件存在于项目根目录');
      }
    }
    
  } catch (error) {
    console.error('❌ 测试失败:', error.message);
  }
}

testFilePersistence(); 