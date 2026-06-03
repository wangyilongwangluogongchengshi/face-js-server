export class Validator {
  static isValidImageFile(file: any): boolean {
    if (!file) return false;
    
    const allowedMimeTypes = [
      'image/jpeg',
      'image/jpg', 
      'image/png',
      'image/gif',
      'image/webp'
    ];
    
    return allowedMimeTypes.includes(file.mimetype);
  }

  static isValidUserId(userId: string): boolean {
    // 用户ID验证规则：字母数字下划线，长度3-50
    return /^[a-zA-Z0-9_-]{3,50}$/.test(userId);
  }

  static getFileSizeInMB(buffer: Buffer): number {
    return buffer.length / (1024 * 1024);
  }

  static isValidFileSize(buffer: Buffer, maxSizeMB: number = 10): boolean {
    return this.getFileSizeInMB(buffer) <= maxSizeMB;
  }
} 