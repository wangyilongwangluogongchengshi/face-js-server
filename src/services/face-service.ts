import { Logger } from '../utils/logger.js';
import { Validator } from '../utils/validator.js';
import * as tf from '@tensorflow/tfjs';
import * as wasm from '@tensorflow/tfjs-backend-wasm';
import * as faceapi from '@vladmandic/face-api/dist/face-api.node-wasm.js';
import sharp from 'sharp';
import path from 'path';
import fs from 'fs/promises';

type FaceData = Array<{ face: string; desc: any }>;

const modelsPath = path.join(process.cwd(), 'models');
// 支持通过环境变量指定faces目录路径
const facesDir = process.env.FACES_DIR || path.join(process.cwd(), 'faces');

wasm.setWasmPaths(`file://${modelsPath}/wasm/`);

// 内存存储用户人脸数据（生产环境应该使用数据库）
const userFaces = new Map<string, FaceData>();

async function fileExists(path: string): Promise<boolean> {
    try {
        await fs.access(path);
        return true;
    } catch {
        return false;
    }
}

export class FaceService {
    private static instance: FaceService;
    private isInitialized = false;

    private constructor() {
        Logger.info('FaceService 初始化完成');
        // 异步初始化faces目录
        this.ensureFacesDirectory().catch((error) => {
            Logger.error('初始化faces目录失败', error);
        });
    }

    public static getInstance(): FaceService {
        if (!FaceService.instance) {
            FaceService.instance = new FaceService();
        }
        return FaceService.instance;
    }

    async initialize(): Promise<void> {
        if (this.isInitialized) return;

        try {
            Logger.info('配置TensorFlow.js后端...');

            await tf.setBackend('wasm');
            await tf.ready();

            Logger.info('开始加载Tiny Face Detector模型...');

            // 获取模型文件的绝对路径
            Logger.info('模型路径', { modelsPath });

            // 从文件系统加载Tiny Face Detector模型
            await faceapi.nets.tinyFaceDetector.loadFromUri(`file://${modelsPath}`);
            await faceapi.nets.faceLandmark68Net.loadFromUri(`file://${modelsPath}`);
            await faceapi.nets.faceRecognitionNet.loadFromUri(`file://${modelsPath}`);

            this.isInitialized = true;
            Logger.info('✅ Tiny Face Detector模型加载完成');
        } catch (error) {
            Logger.error('❌ Tiny Face Detector模型加载失败', error);
            throw error;
        }
    }

    async detectFace(imageBuffer: Buffer, type: string): Promise<string> {
        try {
            Logger.info('开始人脸检测', { bufferSize: imageBuffer.length });

            // 验证文件大小
            if (!Validator.isValidFileSize(imageBuffer)) {
                throw new Error('文件大小超过限制（最大10MB）');
            }

            // 确保模型已加载
            if (!this.isInitialized) {
                await this.initialize();
            }

            Logger.info('使用face-api进行人脸检测...');

            // 将Buffer转换为Tensor
            const tensor = await this.bufferToTensor(imageBuffer);

            // 检测人脸
            const detections = await faceapi.detectAllFaces(
                tensor,
                new faceapi.TinyFaceDetectorOptions({
                    inputSize: 224,
                    scoreThreshold: 0.5,
                }),
            );

            Logger.info('人脸检测结果', { detectionCount: detections.length });

            if (detections.length === 0) {
                throw new Error('未检测到人脸');
            }

            // 选择最大的人脸
            const largestFace = detections.reduce((largest, current) => {
                const currentArea = current.box.width * current.box.height;
                const largestArea = largest.box.width * largest.box.height;
                return currentArea > largestArea ? current : largest;
            });

            Logger.info('选择最大人脸', {
                box: largestFace.box,
                score: largestFace.score,
            });

            // 检查人脸尺寸
            const originalWidth = largestFace.box.width;
            const originalHeight = largestFace.box.height;

            Logger.info('检测到人脸尺寸', {
                originalWidth,
                originalHeight,
            });

            // 如果人脸宽度小于120，不予提取
            if (originalWidth < 120) {
                throw new Error(`人脸宽度过小 (${originalWidth}px)，最小要求120px`);
            }

            // 如果人脸宽度大于240，缩放到240
            let targetWidth = originalWidth;
            let targetHeight = originalHeight;

            if (originalWidth > 240) {
                const scale = 240 / originalWidth;
                targetWidth = 240;
                targetHeight = Math.round(originalHeight * scale);
                Logger.info('人脸尺寸过大，进行缩放', {
                    scale,
                    targetWidth,
                    targetHeight,
                });
            }

            // 调整人脸尺寸，确保宽度是4的倍数
            const adjustedWidth = Math.ceil(targetWidth / 4) * 4;
            const adjustedHeight = Math.ceil(targetHeight / 4) * 4;

            Logger.info('最终调整后的人脸尺寸', {
                originalWidth,
                originalHeight,
                targetWidth,
                targetHeight,
                adjustedWidth,
                adjustedHeight,
            });

            // 使用Sharp提取人脸区域
            const faceBase64 = await this.cropFaceWithSharp(
                imageBuffer,
                largestFace.box,
                adjustedWidth,
                adjustedHeight,
                type as any,
            );

            Logger.info('人脸检测完成');

            return faceBase64;
        } catch (error) {
            Logger.error('人脸检测失败', error);
            throw error;
        }
    }

    // 辅助方法：将Buffer转换为Tensor
    private async bufferToTensor(buffer: Buffer): Promise<any> {
        try {
            // 使用Sharp处理图像
            const image = sharp(buffer);
            const metadata = await image.metadata();

            Logger.info('图像元数据', {
                width: metadata.width,
                height: metadata.height,
                format: metadata.format,
            });

            // 转换为RGB格式并获取原始像素数据
            const rgbBuffer = await image.removeAlpha().raw().toBuffer();

            // 转换为Tensor
            const tensor = tf.tensor3d(new Uint8Array(rgbBuffer), [metadata.height!, metadata.width!, 3]);

            return tensor;
        } catch (error) {
            Logger.error('Buffer转Tensor失败', error);
            throw new Error('图像处理失败');
        }
    }

    // 使用Sharp裁剪人脸区域
    private async cropFaceWithSharp(
        imageBuffer: Buffer,
        box: { x: number; y: number; width: number; height: number },
        targetWidth: number,
        targetHeight: number,
        type: 'base64' | 'buffer',
    ): Promise<string> {
        try {
            Logger.info('使用Sharp裁剪人脸区域', {
                box,
                targetWidth,
                targetHeight,
            });

            // 获取图像元数据以进行边界检查
            const image = sharp(imageBuffer);
            const metadata = await image.metadata();

            Logger.info('图像尺寸信息', {
                imageWidth: metadata.width,
                imageHeight: metadata.height,
                cropBox: box,
            });

            // 边界检查：确保裁剪区域不超出图像边界
            const maxX = metadata.width! - box.width;
            const maxY = metadata.height! - box.height;

            const adjustedBox = {
                left: Math.round(Math.max(0, Math.min(box.x, maxX))),
                top: Math.round(Math.max(0, Math.min(box.y, maxY))),
                width: Math.round(Math.min(box.width, metadata.width! - Math.max(0, Math.min(box.x, maxX)))),
                height: Math.round(Math.min(box.height, metadata.height! - Math.max(0, Math.min(box.y, maxY)))),
            };

            Logger.info('调整后的裁剪区域', {
                originalBox: box,
                adjustedBox: adjustedBox,
            });

            // 检查调整后的区域是否有效
            if (adjustedBox.width <= 0 || adjustedBox.height <= 0) {
                throw new Error(`无效的裁剪区域: ${adjustedBox.width}x${adjustedBox.height}`);
            }

            // 使用Sharp裁剪人脸区域
            const faceBuffer = await sharp(imageBuffer)
                .extract(adjustedBox)
                .resize(targetWidth, targetHeight, {
                    fit: 'fill',
                    kernel: sharp.kernel.lanczos3,
                })
                .jpeg({
                    quality: 80,
                    progressive: true,
                })
                .toBuffer();

            // 转换为base64
            const base64 = `data:image/jpeg;base64,${faceBuffer.toString('base64')}`;

            Logger.info('人脸裁剪完成', {
                originalSize: `${box.width}x${box.height}`,
                adjustedSize: `${adjustedBox.width}x${adjustedBox.height}`,
                targetSize: `${targetWidth}x${targetHeight}`,
                outputSize: faceBuffer.length,
            });
            if (type == 'buffer') {
                return faceBuffer as any;
            }

            return base64;
        } catch (error) {
            Logger.error('人脸裁剪失败', error);
            throw new Error(`人脸裁剪失败: ${error instanceof Error ? error.message : '未知错误'}`);
        }
    }

    private base64ToBuffer(base64: string): Buffer {
        const pureBase64 = base64.replace(/^data:image\/\w+;base64,/, '');
        return Buffer.from(pureBase64, 'base64');
    }

    //获取人脸描述特征值
    async getFaceDescriptor(buffer: Buffer) {
        if (!this.isInitialized) {
            await this.initialize();
        }

        const tensor = await this.bufferToTensor(buffer);

        const result = await faceapi
            .detectSingleFace(
                tensor,
                new faceapi.TinyFaceDetectorOptions({
                    inputSize: 224,
                }),
            )
            .withFaceLandmarks()
            .withFaceDescriptor();

        tensor.dispose();

        if (!result) {
            throw new Error('未检测到人脸');
        }

        return result.descriptor;
    }

    async euclideanDistanceAndSimilarity(
        buffer1: Buffer,
        buffer2: Buffer,
    ): Promise<{ distance: number; similarity: number }> {
        const [description1, description2] = await Promise.all([
            this.getFaceDescriptor(buffer1),
            this.getFaceDescriptor(buffer2),
        ]);
        const distance = faceapi.euclideanDistance(description1, description2);
        const similarity = Math.max(0, Math.min(100, (1 - distance) * 100));
        return { distance, similarity };
    }

    //对比两张人脸
    async compareTwoFaces(
        buffer1: Buffer,
        buffer2: Buffer,
    ): Promise<{ distance: number; similarity: number; isMatch: boolean }> {
        Logger.info('开始对比两张人脸图');
        const face1 = await this.detectFace(buffer1, 'buffer');
        const face2 = await this.detectFace(buffer2, 'buffer');
        const { distance, similarity } = await this.euclideanDistanceAndSimilarity(
            face1 as unknown as Buffer,
            face2 as unknown as Buffer,
        );
        return {
            distance,
            similarity,
            isMatch: similarity > 55,
        };
    }
    // 从底库检索 人脸匹配项
    async compareFaces(
        targetFaceBuffer: Buffer,
        threshold: number = 55,
    ): Promise<{
        bestMatch: { user: string; similarity: number } | null;
    }> {
        Logger.info('开始人脸对比', { threshold });

        // 1. 检测并提取目标人脸
        const targetFaceImage = await this.detectFace(targetFaceBuffer, 'buffer');

        const allFaces = await this.getAllFaces();
        Logger.info('获取到的人脸总数', { count: allFaces.length });

        if (allFaces.length === 0) {
            Logger.warn('没有可对比的人脸数据');
            return { bestMatch: null };
        }

        // 3. 对比所有人脸
        const matchesResults = await Promise.all(
            allFaces.map(async ({ user, faceData }) => {
                const buffer = this.base64ToBuffer(faceData.face);
                const { distance, similarity } = await this.euclideanDistanceAndSimilarity(
                    targetFaceImage as unknown as Buffer,
                    buffer,
                );
                if (similarity > threshold) {
                    return {
                        user,
                        originFace: faceData.face,
                        similarity,
                    };
                }
                return null;
            }),
        );

        const matches = matchesResults.filter(
            (m): m is { user: string; similarity: number; originFace: string } => m !== null,
        );

        matches.sort((a, b) => b.similarity - a.similarity);

        const bestMatch = matches.length > 0 ? matches[0] : null;
        Logger.info('人脸对比完成', {
            matchCount: matches.length,
            bestMatch: bestMatch
                ? {
                      user: bestMatch.user,
                      similarity: bestMatch.similarity.toFixed(2) + '%',
                  }
                : null,
        });
        return { bestMatch };
    }

    // 从底库检索 人脸匹配项
    async compareFaces2(
        targetFaceBuffer: Buffer,
        threshold: number = 55,
    ): Promise<{
        bestMatch: { user: string; similarity: number } | null;
    }> {
        Logger.info('开始人脸对比', { threshold });

        // 1. 检测并提取目标人脸
        const targetFaceImage = await this.detectFace(targetFaceBuffer, 'buffer');
        const targetDesc = await this.getFaceDescriptor(targetFaceImage as unknown as Buffer);
        

        const allFaces = await this.getAllFaces();
        Logger.info('获取到的人脸总数', { count: allFaces.length });

        if (allFaces.length === 0) {
            Logger.warn('没有可对比的人脸数据');
            return { bestMatch: null };
        }

        // 3. 对比所有人脸
        const matchesResults = await Promise.all(
            allFaces.map(async ({ user, faceData }) => {
                const desc = faceData.desc;
                const distance = faceapi.euclideanDistance(targetDesc, Object.values(desc));
                const similarity = Math.max(0, Math.min(100, (1 - distance) * 100));
                if (similarity > threshold) {
                    return {
                        user,
                        originFace: faceData.face,
                        similarity,
                    };
                }
                return null;
            }),
        );

        const matches = matchesResults.filter(
            (m): m is { user: string; similarity: number; originFace: string } => m !== null,
        );

        matches.sort((a, b) => b.similarity - a.similarity);

        const bestMatch = matches.length > 0 ? matches[0] : null;
        Logger.info('人脸对比完成', {
            matchCount: matches.length,
            bestMatch: bestMatch
                ? {
                      user: bestMatch.user,
                      similarity: bestMatch.similarity.toFixed(2) + '%',
                  }
                : null,
        });
        return { bestMatch };
    }

    async addUserFace(user: string, imageBuffer: Buffer): Promise<FaceData> {
        Logger.info('添加用户人脸', { user });

        // 验证用户ID
        if (!Validator.isValidUserId(user)) {
            throw new Error('无效的用户ID格式');
        }

        const faceBase64 = await this.detectFace(imageBuffer, 'base64');

        const sharpImageBuffer = await this.base64ToBuffer(faceBase64);

        const descriptors = await this.getFaceDescriptor(sharpImageBuffer);


        // 从文件加载现有的人脸数据
        const currentData = await this.loadUserFacesFromFile(user);
        // 添加新的人脸
        // faces.push(faceBase64);
        // descriptorDatas.push(descriptors);
        currentData.push({
            face: faceBase64,
            desc: descriptors,
        });

        // 保存到文件
        await this.saveUserFacesToFile(user, currentData);
        // 更新内存缓存
        userFaces.set(user, currentData);
        Logger.info('用户人脸添加成功', { user, faceCount: currentData.length });
        return currentData;
    }

    async getUserFaces(user: string): Promise<FaceData> {
        Logger.info('获取用户人脸', { user });
        // 如果内存中有缓存，直接返回
        if (userFaces.has(user)) {
            const userData = userFaces.get(user)!;
            Logger.info('用户人脸获取完成（内存缓存）', { user, faceCount: userData.length });
            return userData;
        }
        // 从文件加载
        const currentData = await this.loadUserFacesFromFile(user);
        // 更新内存缓存
        userFaces.set(user, currentData);
        Logger.info('用户人脸获取完成（文件加载）', { user, faceCount: currentData.length });
        return currentData;
    }

    async getAllFaces(users?: string[]): Promise<Array<{ user: string; faceData: { face: string; desc: any } }>> {
        Logger.info('获取所有人脸', { users });

        const result: Array<{ user: string; faceData: { face: string; desc: any } }> = [];

        if (users && users.length > 0) {
            // 验证用户ID
            for (const user of users) {
                if (!Validator.isValidUserId(user)) {
                    throw new Error(`无效的用户ID格式: ${user}`);
                }
            }

            // 获取指定用户的人脸
            for (const user of users) {
                const faces = await this.getUserFaces(user);
                for (const face of faces) {
                    result.push({ user, faceData: face });
                }
            }
        } else {
            // 获取所有用户的人脸
            // 首先扫描faces目录获取所有用户
            const userFiles = await this.getAllUserFiles();
            for (const user of userFiles) {
                const faces = await this.getUserFaces(user);
                for (const face of faces) {
                    result.push({ user, faceData: face });
                }
            }
        }

        Logger.info('所有人脸获取完成', { totalFaces: result.length });
        return result;
    }

    async removeUserFaces(user: string): Promise<boolean> {
        Logger.info('删除用户人脸', { user });

        // 验证用户ID
        if (!Validator.isValidUserId(user)) {
            throw new Error('无效的用户ID格式');
        }

        // 删除文件
        const fileSuccess = await this.deleteUserFaceFile(user);
        // 删除内存缓存
        const memorySuccess = userFaces.delete(user);
        const success = fileSuccess && memorySuccess;
        Logger.info('用户人脸删除完成', { user, success, fileSuccess, memorySuccess });
        return success;
    }

    // 确保faces目录存在
    private async ensureFacesDirectory(): Promise<void> {
        try {
            await fs.access(facesDir);
        } catch {
            await fs.mkdir(facesDir, { recursive: true });
            Logger.info('创建faces目录', { facesDir });
        }
    }

    // 获取用户人脸文件路径
    private getUserFaceFilePath(user: string): string {
        return path.join(facesDir, `${user}.faces`);
    }

    // 从文件加载用户人脸数据
    private async loadUserFacesFromFile(user: string): Promise<
        Array<{
            face: string;
            desc: any;
        }>
    > {
        try {
            const filePath = this.getUserFaceFilePath(user);
            const data = await fs.readFile(filePath, 'utf-8');
            const faces = JSON.parse(data);

            if (!Array.isArray(faces)) {
                Logger.warn('用户人脸文件格式错误，重置为空数组', { user, filePath });
                return [];
            }
            return faces;
        } catch (error) {
            if ((error as any).code === 'ENOENT') {
                // 文件不存在，返回空数组
                Logger.error('文件不存在', { user, error });
                return [];
            }
            return [];
        }
    }

    // 保存用户人脸数据到文件
    private async saveUserFacesToFile(
        user: string,
        faces: Array<{
            face: string;
            desc: any;
        }>,
    ): Promise<void> {
        try {
            const filePath = this.getUserFaceFilePath(user);
            const data = JSON.stringify(faces, null, 2);
            await fs.writeFile(filePath, data, 'utf-8');

            Logger.info('用户人脸数据保存成功', { user, faceCount: faces.length, filePath });
        } catch (error) {
            Logger.error('保存用户人脸数据失败', { user, error });
            throw new Error('保存用户人脸数据失败');
        }
    }

    // 获取所有用户文件
    private async getAllUserFiles(): Promise<string[]> {
        try {
            const files = await fs.readdir(facesDir);
            const userFiles = files.filter((file) => file.endsWith('.faces')).map((file) => file.replace('.faces', ''));
            Logger.info('获取所有用户文件', { userCount: userFiles.length });
            return userFiles;
        } catch (error) {
            Logger.error('读取faces目录失败', { error });
            return [];
        }
    }

    // 删除用户人脸文件
    private async deleteUserFaceFile(user: string): Promise<boolean> {
        try {
            const filePath = this.getUserFaceFilePath(user);
            await fs.unlink(filePath);
            Logger.info('用户人脸文件删除成功', { user, filePath });
            return true;
        } catch (error) {
            if ((error as any).code === 'ENOENT') {
                // 文件不存在，认为删除成功
                return true;
            }
            Logger.error('删除用户人脸文件失败', { user, error });
            return false;
        }
    }
}
