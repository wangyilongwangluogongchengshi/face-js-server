// 简单的API测试脚本
const testAPI = async () => {
  const baseURL = 'http://localhost:3000';
  
  try {
    // 测试健康检查
    console.log('🧪 测试健康检查...');
    const healthResponse = await fetch(`${baseURL}/health`);
    const healthData = await healthResponse.json();
    console.log('✅ 健康检查:', healthData);
    
    // 测试API文档
    console.log('\n🧪 测试API文档...');
    const docsResponse = await fetch(`${baseURL}/api/docs`);
    const docsData = await docsResponse.json();
    console.log('✅ API文档:', docsData.name, 'v' + docsData.version);
    
    // 测试获取所有人脸（应该为空）
    console.log('\n🧪 测试获取所有人脸...');
    const facesResponse = await fetch(`${baseURL}/api/v2/faces`);
    const facesData = await facesResponse.json();
    console.log('✅ 所有人脸:', facesData);
    
    // 测试获取指定用户人脸（应该为空）
    console.log('\n🧪 测试获取指定用户人脸...');
    const userFacesResponse = await fetch(`${baseURL}/api/v2/faces/testuser`);
    const userFacesData = await userFacesResponse.json();
    console.log('✅ 用户人脸:', userFacesData);
    
    // 测试获取多个用户人脸
    console.log('\n🧪 测试获取多个用户人脸...');
    const multiUserResponse = await fetch(`${baseURL}/api/v2/faces?user$=user1,user2,user3`);
    const multiUserData = await multiUserResponse.json();
    console.log('✅ 多用户人脸:', multiUserData);
    
    console.log('\n🎉 所有测试完成！');
    console.log('💡 提示：要测试文件上传功能，请使用curl命令，参考INSTALL.md文件');
    
  } catch (error) {
    console.error('❌ 测试失败:', error.message);
    console.log('💡 请确保服务器正在运行 (bun run dev)');
  }
};

testAPI(); 