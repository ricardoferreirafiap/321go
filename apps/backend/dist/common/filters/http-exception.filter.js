"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.HttpExceptionFilter = void 0;
const common_1 = require("@nestjs/common");
let HttpExceptionFilter = class HttpExceptionFilter {
    logger = new common_1.Logger('EXCEPTION');
    catch(exception, host) {
        const ctx = host.switchToHttp();
        const req = ctx.getRequest();
        const res = ctx.getResponse();
        const status = exception instanceof common_1.HttpException
            ? exception.getStatus()
            : common_1.HttpStatus.INTERNAL_SERVER_ERROR;
        const message = exception instanceof common_1.HttpException
            ? exception.getResponse()
            : 'Erro interno do servidor';
        const responseBody = {
            statusCode: status,
            path: req.originalUrl,
            method: req.method,
            timestamp: new Date().toISOString(),
            code: typeof message === 'object' && message && 'code' in message
                ? message.code
                : undefined,
            error: typeof message === 'string' ? message : message?.message || message,
        };
        const sourceSuffix = this.buildSourceSuffix(req);
        this.logger.error(`[${req.method}] ${req.originalUrl}${sourceSuffix} - ${status} - ${JSON.stringify(responseBody)}`, exception instanceof Error ? exception.stack : undefined);
        res.status(status).json(responseBody);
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
            /\/api\/ai(?:\/(chat|documentos\/analisar|wonderful\/conversacional))?\/?$/i.test(String(req.originalUrl || '')));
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
exports.HttpExceptionFilter = HttpExceptionFilter;
exports.HttpExceptionFilter = HttpExceptionFilter = __decorate([
    (0, common_1.Catch)()
], HttpExceptionFilter);
//# sourceMappingURL=http-exception.filter.js.map