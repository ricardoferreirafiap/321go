"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.RequestLoggingMiddleware = void 0;
const common_1 = require("@nestjs/common");
let RequestLoggingMiddleware = class RequestLoggingMiddleware {
    logger = new common_1.Logger('HTTP');
    use(req, res, next) {
        const { method, originalUrl, ip } = req;
        const startedAt = Date.now();
        const sourceSuffix = this.buildSourceSuffix(req);
        const requestIdSuffix = this.buildRequestIdSuffix(req);
        const documentSuffix = this.buildDocumentAnalysisSuffix(req);
        this.logger.log(`[${method}] ${originalUrl}${requestIdSuffix}${sourceSuffix}${documentSuffix} - ${ip || 'unknown-ip'} started`);
        res.on('finish', () => {
            const duration = Date.now() - startedAt;
            this.logger.log(`[${method}] ${originalUrl}${requestIdSuffix}${sourceSuffix} - ${res.statusCode} (${duration}ms)`);
        });
        res.on('close', () => {
            if (!res.writableEnded) {
                const duration = Date.now() - startedAt;
                this.logger.warn(`[${method}] ${originalUrl}${requestIdSuffix}${sourceSuffix} - closed before completion (${duration}ms)`);
            }
        });
        next();
    }
    buildRequestIdSuffix(req) {
        const value = req.header('x-request-id');
        if (!value) {
            return '';
        }
        return ` requestId=${String(value).trim().slice(0, 80)}`;
    }
    buildSourceSuffix(req) {
        if (!this.isAiChatRoute(req)) {
            return '';
        }
        const source = this.extractSource(req.body);
        return ` source=${source || 'not-informed'}`;
    }
    isAiChatRoute(req) {
        return (req.method === 'POST' &&
            /\/api\/ai(?:\/(chat|documentos\/analisar|wonderful\/(documentos\/analisar|conversacional)))?\/?$/i.test(String(req.originalUrl || '')));
    }
    buildDocumentAnalysisSuffix(req) {
        if (req.method !== 'POST' || !/\/api\/ai\/wonderful\/documentos\/analisar\/?$/i.test(String(req.originalUrl || ''))) {
            return '';
        }
        const body = req.body && typeof req.body === 'object' ? req.body : {};
        const attachments = Array.isArray(body.arquivos) ? body.arquivos : [];
        const attachmentCharacterCounts = attachments.map((attachment) => {
            if (!attachment || typeof attachment !== 'object') {
                return 0;
            }
            const content = attachment.conteudo;
            return typeof content === 'string' ? content.length : 0;
        });
        return ` documentAnalysis={contentLength:${req.header('content-length') || 'unknown'},parsedBytes:${Buffer.byteLength(JSON.stringify(body))},hasPrompt:${typeof body.prompt === 'string'},attachmentCount:${attachments.length},attachmentCharacters:[${attachmentCharacterCounts.join(',')}]}`;
    }
    extractSource(body) {
        if (!body || typeof body !== 'object') {
            return '';
        }
        const source = body.source;
        return String(source || '')
            .trim()
            .slice(0, 120);
    }
};
exports.RequestLoggingMiddleware = RequestLoggingMiddleware;
exports.RequestLoggingMiddleware = RequestLoggingMiddleware = __decorate([
    (0, common_1.Injectable)()
], RequestLoggingMiddleware);
//# sourceMappingURL=request-logging.middleware.js.map