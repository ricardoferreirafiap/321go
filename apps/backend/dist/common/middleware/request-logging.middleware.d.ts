import { NestMiddleware } from '@nestjs/common';
import { NextFunction, Request, Response } from 'express';
export declare class RequestLoggingMiddleware implements NestMiddleware {
    private readonly logger;
    use(req: Request, res: Response, next: NextFunction): void;
    private buildRequestIdSuffix;
    private buildSourceSuffix;
    private isAiChatRoute;
    private buildDocumentAnalysisSuffix;
    private extractSource;
}
