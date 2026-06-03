// 人脸识别服务演示脚本
const demo = async () => {
  console.log('🎭 人脸识别服务演示');
  console.log('==================\n');
  
  const baseURL = 'http://localhost:3000';
  
  try {
    // 1. 检查服务状态
    console.log('1️⃣ 检查服务状态...');
    const healthResponse = await fetch(`${baseURL}/health`);
    const healthData = await healthResponse.json();
    console.log('   ✅ 服务状态:', healthData.status);
    console.log('   📅 时间戳:', healthData.timestamp);
    
    // 2. 查看API文档
    console.log('\n2️⃣ 查看API文档...');
    const docsResponse = await fetch(`${baseURL}/api/docs`);
    const docsData = await docsResponse.json();
    console.log('   📚 API名称:', docsData.name);
    console.log('   🔢 版本:', docsData.version);
    console.log('   📝 描述:', docsData.description);
    console.log('   📁 支持的文件类型:', docsData.fileTypes.join(', '));
    console.log('   📏 最大文件大小:', docsData.maxFileSize);
    
    // 3. 查看当前所有人脸
    console.log('\n3️⃣ 查看当前所有人脸...');
    const facesResponse = await fetch(`${baseURL}/api/v2/faces`);
    const facesData = await facesResponse.json();
    console.log('   👥 当前人脸数量:', facesData.faces.length);
    
    // 4. 测试用户ID验证
    console.log('\n4️⃣ 测试用户ID验证...');
    try {
      const invalidUserResponse = await fetch(`${baseURL}/api/v2/faces/invalid-user-id-with-special-chars!`);
      const invalidUserData = await invalidUserResponse.json();
      console.log('   ❌ 无效用户ID测试:', invalidUserData.error);
    } catch (error) {
      console.log('   ❌ 无效用户ID测试: 请求失败');
    }
    
    // 5. 测试多用户查询
    console.log('\n5️⃣ 测试多用户查询...');
    const multiUserResponse = await fetch(`${baseURL}/api/v2/faces?user$=user1,user2,user3`);
    const multiUserData = await multiUserResponse.json();
    console.log('   👥 多用户查询结果:', multiUserData.faces.length, '个人脸');
    
    console.log('\n🎉 演示完成！');
    console.log('\n💡 下一步可以尝试:');
    console.log('   • 使用 curl 上传图片文件');
    console.log('   • 查看 INSTALL.md 了解详细用法');
    console.log('   • 运行 bun run test 进行API测试');
    
  } catch (error) {
    console.error('❌ 演示失败:', error.message);
    console.log('💡 请确保服务器正在运行: bun run dev');
  }
};

demo(); 