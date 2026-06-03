declare module 'koa' {
  export default class Koa {
    use(middleware: any): this;
    listen(port: number, callback?: () => void): any;
  }
}

declare module '@koa/router' {
  import { Context } from 'koa';
  
  export default class Router {
    constructor(options?: any);
    get(path: string, middleware: (ctx: Context) => void): this;
    post(path: string, middleware: (ctx: Context) => void): this;
    delete(path: string, middleware: (ctx: Context) => void): this;
    routes(): any;
    allowedMethods(): any;
  }
}

declare module '@koa/cors' {
  export default function cors(options?: any): any;
}

declare module '@koa/bodyparser' {
  export default function bodyParser(options?: any): any;
}

declare module '@koa/multer' {
  export default function multer(options?: any): any;
}

declare module 'koa' {
  export interface Context {
    body: any;
    status: number;
    query: any;
    params: any;
    file?: {
      buffer: Buffer;
      originalname: string;
      mimetype: string;
    };
  }
} 