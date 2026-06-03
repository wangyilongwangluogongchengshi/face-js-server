// 测试模型加载
import { FaceService } from '../src/services/face-service.js';

async function testModelLoading() {
  console.log('🧪 测试模型加载...');
  
  try {
    const faceService = FaceService.getInstance();
    
    console.log('📥 开始初始化FaceService...');
    await faceService.initialize();
    
    console.log('✅ 模型加载成功！');
    console.log('💡 现在可以启动服务: bun run dev');
    
  } catch (error) {
    console.error('❌ 模型加载失败:', error.message);
    console.log('💡 请检查模型文件是否存在: ls -la models/');
  }
}

testModelLoading(); 