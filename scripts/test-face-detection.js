// 测试人脸检测功能
import { FaceService } from '../src/services/face-service.js';
import { readFileSync } from 'fs';
import path from 'path';

async function testFaceDetection() {
  console.log('🧪 测试人脸检测功能...');
  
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
      
      console.log('🔍 开始人脸检测...');
      const faceBase64 = await faceService.detectFace(imageBuffer);
      
      console.log('✅ 人脸检测成功！');
      console.log('📊 返回的base64长度:', faceBase64.length);
      console.log('🎯 返回的base64前缀:', faceBase64.substring(0, 50) + '...');
      
      // 验证返回的是否为有效的base64图片
      if (faceBase64.startsWith('data:image/')) {
        console.log('✅ 返回格式正确：有效的base64图片');
      } else {
        console.log('❌ 返回格式错误：不是有效的base64图片');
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

testFaceDetection(); 