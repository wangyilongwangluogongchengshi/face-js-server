import Koa from 'koa';
import Router from '@koa/router';
import cors from '@koa/cors';
import bodyParser from '@koa/bodyparser';
import multer from '@koa/multer';
import { FaceService } from './services/face-service';
import { Logger } from './utils/logger';
import { Validator } from './utils/validator';

const app = new Koa();
const router = new Router();
const upload = multer();
const faceService = FaceService.getInstance();

// 中间件
app.use(cors());
app.use(bodyParser());

// 健康检查
router.get('/health', (ctx: any) => {
    ctx.body = { status: 'ok', timestamp: new Date().toISOString() };
});

// API文档
router.get('/api/docs', (ctx: any) => {
    ctx.body = {
        name: '人脸识别服务 API',
        version: '2.0.0',
        description: '基于Koa的人脸识别服务',
        endpoints: [
            {
                method: 'GET',
                path: '/health',
                description: '健康检查',
            },
            {
                method: 'GET',
                path: '/api/v2/faces',
                description: '获取所有人脸或指定用户的人脸',
                query: {
                    user$: '可选，用户ID列表，用逗号分隔',
                },
            },
            {
                method: 'GET',
                path: '/api/v2/faces/:user',
                description: '获取指定用户的人脸',
            },
            {
                method: 'POST',
                path: '/api/v2/face',
                description: '上传图片获取人脸摘要',
                body: {
                    file: '图片文件（multipart/form-data）',
                },
            },
            {
                method: 'POST',
                path: '/api/v2/face/:user',
                description: '为指定用户添加人脸',
                body: {
                    file: '图片文件（multipart/form-data）',
                },
            },
            {
                method: 'DELETE',
                path: '/api/v2/face/:user',
                description: '删除指定用户的所有人脸',
            },
        ],
        fileTypes: ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'],
        maxFileSize: '10MB',
    };
});

// 3. GET /api/v2/faces - 获取所有人脸或指定用户的人脸
router.get('/api/v2/faces', async (ctx: any) => {
    try {
        const { user$ } = ctx.query;

        let users: string[] | undefined;
        if (user$) {
            users = user$.split(',').map((u: string) => u.trim());
        }

        const faces = await faceService.getAllFaces(users);

        ctx.body = {
            faces,
        };
    } catch (error) {
        Logger.error('获取人脸失败', error);
        ctx.status = 500;
        ctx.body = { error: '获取人脸失败' };
    }
});

// 4. GET /api/v2/faces/:user - 获取指定用户的人脸
router.get('/api/v2/faces/:user', async (ctx: any) => {
    try {
        const { user } = ctx.params;
        const faces = await faceService.getUserFaces(user);

        ctx.body = {
            faces,
        };
    } catch (error) {
        Logger.error('获取用户人脸失败', error);
        ctx.status = 500;
        ctx.body = { error: '获取用户人脸失败' };
    }
});

// 5. POST /api/v2/face - 上传图片获取人脸摘要
(router as any).post('/api/v2/face', upload.single('file'), async (ctx: any) => {
    try {
        const file = ctx.file;

        if (!file) {
            ctx.status = 400;
            ctx.body = { error: '请上传图片文件' };
            return;
        }

        // 验证文件类型
        if (!Validator.isValidImageFile(file)) {
            ctx.status = 400;
            ctx.body = { error: '不支持的文件类型，请上传图片文件（JPEG、PNG、GIF、WebP）' };
            return;
        }

        Logger.info('处理人脸检测请求', {
            filename: file.originalname,
            size: Validator.getFileSizeInMB(file.buffer),
        });

        const face = await faceService.compareFaces(file.buffer);

        ctx.body = {
            face,
        };
    } catch (error) {
        Logger.error('人脸检测失败', error);
        ctx.status = 400;
        ctx.body = { error: error instanceof Error ? error.message : '人脸检测失败' };
    }
});

// 6. POST /api/v2/face/:user - 为指定用户添加人脸
(router as any).post('/api/v2/face/:user', upload.single('file'), async (ctx: any) => {
    try {
        const { user } = ctx.params;
        const file = ctx.file;

        if (!file) {
            ctx.status = 400;
            ctx.body = { error: '请上传图片文件' };
            return;
        }

        // 验证文件类型
        if (!Validator.isValidImageFile(file)) {
            ctx.status = 400;
            ctx.body = { error: '不支持的文件类型，请上传图片文件（JPEG、PNG、GIF、WebP）' };
            return;
        }

        Logger.info('处理用户人脸添加请求', {
            user,
            filename: file.originalname,
            size: Validator.getFileSizeInMB(file.buffer),
        });

        const faces = await faceService.addUserFace(user, file.buffer);
        ctx.body = {
            success: true,
            faces: faces,
        };
    } catch (error) {
        Logger.error('添加用户人脸失败', error);
        ctx.status = 400;
        ctx.body = { error: error instanceof Error ? error.message : '添加用户人脸失败' };
    }
});

(router as any).post('/api/v2/userByFace', upload.single('file'), async (ctx: any) => {
    try {
        const file = ctx.file;

        if (!file) {
            ctx.status = 400;
            ctx.body = { error: '请上传图片文件' };
            return;
        }

        // 验证文件类型
        if (!Validator.isValidImageFile(file)) {
            ctx.status = 400;
            ctx.body = { error: '不支持的文件类型，请上传图片文件（JPEG、PNG、GIF、WebP）' };
            return;
        }

        Logger.info('处理人脸检测请求', {
            filename: file.originalname,
            size: Validator.getFileSizeInMB(file.buffer),
        });
        
        //从系统中已有的人脸 去对比
        const res = await faceService.compareFaces2(file.buffer);

        ctx.body = res;
    } catch (error) {
        Logger.error('人脸检测失败', error);
        ctx.status = 400;
        ctx.body = { error: error instanceof Error ? error.message : '人脸检测失败' };
    }
});

(router as any).post(
    '/api/v2/userVsUser',
    upload.fields([
        { name: 'file1', maxCount: 1 },
        { name: 'file2', maxCount: 1 },
    ]),
    async (ctx: any) => {
        try {
            const files = ctx.files as any;

            if (!files || !files.file1 || !files.file2) {
                ctx.status = 400;
                ctx.body = { error: '请上传两张图片文件（file1 和 file2）' };
                return;
            }

            const file1 = files.file1[0];
            const file2 = files.file2[0];

            // 验证文件类型
            if (!Validator.isValidImageFile(file1) || !Validator.isValidImageFile(file2)) {
                ctx.status = 400;
                ctx.body = { error: '不支持的文件类型，请上传图片文件（JPEG、PNG、GIF、WebP）' };
                return;
            }

            Logger.info('处理用户vs用户人脸对比请求', {
                file1: file1.originalname,
                file2: file2.originalname,
            });
            const compareRes = await faceService.compareTwoFaces(file1.buffer, file2.buffer);
            
            ctx.body = compareRes;
        } catch (error) {
            Logger.error('人脸检测失败', error);
            ctx.status = 400;
            ctx.body = { error: error instanceof Error ? error.message : '人脸检测失败' };
        }
    },
);

// 7. DELETE /api/v2/face/:user - 删除指定用户的所有人脸
router.delete('/api/v2/face/:user', async (ctx: any) => {
    try {
        const { user } = ctx.params;
        const success = faceService.removeUserFaces(user);

        if (!success) {
            ctx.status = 404;
            ctx.body = { error: '用户不存在' };
            return;
        }

        ctx.body = {
            success: true,
        };
    } catch (error) {
        Logger.error('删除用户人脸失败', error);
        ctx.status = 500;
        ctx.body = { error: '删除用户人脸失败' };
    }
});

app.use(router.routes());
app.use(router.allowedMethods());

const PORT = parseInt(process.env.PORT || '3000', 10);

app.listen(PORT, () => {
    Logger.info(`🚀 人脸识别服务启动成功，端口: ${PORT}`);
    Logger.info(`📖 API文档: http://localhost:${PORT}/api/docs`);
});
