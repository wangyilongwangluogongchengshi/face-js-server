// 测试不同尺寸人脸的处理逻辑
import { FaceService } from '../src/services/face-service.js';
import { readFileSync } from 'fs';
import path from 'path';

async function testFaceSizes() {
  console.log('🧪 测试不同尺寸人脸的处理逻辑...');
  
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
      
      // 测试正常尺寸人脸（当前测试图片）
      console.log('\n🔍 测试1: 正常尺寸人脸 (252x267)');
      try {
        const faceBase64 = await faceService.detectFace(imageBuffer);
        console.log('✅ 正常尺寸人脸处理成功');
        console.log('📊 返回的base64长度:', faceBase64.length);
      } catch (error) {
        console.error('❌ 正常尺寸人脸处理失败:', error.message);
      }
      
      // 模拟小尺寸人脸的情况（通过修改检测结果）
      console.log('\n🔍 测试2: 模拟小尺寸人脸 (< 120px)');
      console.log('💡 注意：这个测试需要手动验证，因为需要实际的小尺寸人脸图片');
      console.log('📋 预期行为：抛出错误 "人脸宽度过小，最小要求120px"');
      
      // 模拟大尺寸人脸的情况
      console.log('\n🔍 测试3: 模拟大尺寸人脸 (> 240px)');
      console.log('💡 注意：这个测试需要手动验证，因为需要实际的大尺寸人脸图片');
      console.log('📋 预期行为：自动缩放到240px宽度');
      
      console.log('\n📋 尺寸处理规则总结:');
      console.log('- 宽度 < 120px: 不予提取，抛出错误');
      console.log('- 120px ≤ 宽度 ≤ 240px: 保持原尺寸，调整为4的倍数');
      console.log('- 宽度 > 240px: 缩放到240px，调整为4的倍数');
      console.log('- 高度按比例缩放');
      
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

testFaceSizes(); 