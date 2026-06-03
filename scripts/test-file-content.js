// 测试用户人脸文件内容
import { FaceService } from '../src/services/face-service.js';
import { readFileSync } from 'fs';
import path from 'path';

async function testFileContent() {
  console.log('🧪 测试用户人脸文件内容...');
  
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
      const testUser = 'demo_user';
      console.log('👤 测试用户:', testUser);
      
      console.log('🔍 添加用户人脸...');
      await faceService.addUserFace(testUser, imageBuffer);
      
      // 验证文件内容
      const facesDir = path.join(process.cwd(), 'faces');
      const userFaceFile = path.join(facesDir, `${testUser}.faces`);
      console.log('📁 用户人脸文件路径:', userFaceFile);
      
      // 检查文件是否存在并读取内容
      const fs = await import('fs/promises');
      try {
        const stats = await fs.stat(userFaceFile);
        console.log('✅ 用户人脸文件创建成功，大小:', stats.size, 'bytes');
        
        // 读取文件内容
        const fileContent = await fs.readFile(userFaceFile, 'utf-8');
        console.log('📄 文件内容预览:');
        console.log('--- 文件开始 ---');
        console.log(fileContent.substring(0, 500) + '...');
        console.log('--- 文件结束 ---');
        
        // 解析JSON
        const faces = JSON.parse(fileContent);
        console.log('📊 解析结果:');
        console.log('- 数据类型:', Array.isArray(faces) ? 'Array' : typeof faces);
        console.log('- 数组长度:', faces.length);
        console.log('- 第一个元素类型:', typeof faces[0]);
        console.log('- 第一个元素长度:', faces[0].length);
        console.log('- 第一个元素前缀:', faces[0].substring(0, 50) + '...');
        
        // 验证base64格式
        if (faces[0].startsWith('data:image/')) {
          console.log('✅ 第一个元素是有效的base64图片格式');
        } else {
          console.log('❌ 第一个元素不是有效的base64图片格式');
        }
        
        // 测试从文件重新加载
        console.log('🔄 测试从文件重新加载...');
        const retrievedFaces = await faceService.getUserFaces(testUser);
        console.log('✅ 重新加载成功，数量:', retrievedFaces.length);
        console.log('✅ 数据一致性:', retrievedFaces.length === faces.length);
        
        // 清理测试文件
        console.log('🧹 清理测试文件...');
        await faceService.removeUserFaces(testUser);
        console.log('✅ 测试文件已清理');
        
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

testFileContent(); 