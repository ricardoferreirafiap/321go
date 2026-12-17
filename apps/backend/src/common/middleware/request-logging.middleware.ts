import { Injectable, Logger, NestMiddleware } from '@nestjs/common';
import { NextFunction, Request, Response } from 'express';

@Injectable()
export class RequestLoggingMiddleware implements NestMiddleware {
  private readonly logger = new Logger('HTTP');

  use(req: Request, res: Response, next: NextFunction) {
    const { method, originalUrl, ip } = req;
    const startedAt = Date.now();
    const sourceSuffix = this.buildSourceSuffix(req);
    const requestIdSuffix = this.buildRequestIdSuffix(req);
    const documentSuffix = this.buildDocumentAnalysisSuffix(req);

    this.logger.log(
      `[${method}] ${originalUrl}${requestIdSuffix}${sourceSuffix}${documentSuffix} - ${ip || 'unknown-ip'} started`,
    );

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

  private buildRequestIdSuffix(req: Request): string {
    const value = req.header('x-request-id');
    if (!value) {
      return '';
    }

    return ` requestId=${String(value).trim().slice(0, 80)}`;
  }

  private buildSourceSuffix(req: Request): string {
    if (!this.isAiChatRoute(req)) {
      return '';
    }

    const source = this.extractSource(req.body);
    return ` source=${source || 'not-informed'}`;
  }

  private isAiChatRoute(req: Request): boolean {
    return (
      req.method === 'POST' &&
      /\/api\/ai(?:\/(chat|documentos\/analisar|wonderful\/(documentos\/analisar|conversacional)))?\/?$/i.test(
        String(req.originalUrl || ''),
      )
    );
  }

  private buildDocumentAnalysisSuffix(req: Request): string {
    if (req.method !== 'POST' || !/\/api\/ai\/wonderful\/documentos\/analisar\/?$/i.test(String(req.originalUrl || ''))) {
      return '';
    }

    const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
    const attachments = Array.isArray(body.arquivos) ? body.arquivos : [];
    const attachmentCharacterCounts = attachments.map((attachment) => {
      if (!attachment || typeof attachment !== 'object') {
        return 0;
      }

      const content = (attachment as Record<string, unknown>).conteudo;
      return typeof content === 'string' ? content.length : 0;
    });

    return ` documentAnalysis={contentLength:${req.header('content-length') || 'unknown'},parsedBytes:${Buffer.byteLength(
      JSON.stringify(body),
    )},hasPrompt:${typeof body.prompt === 'string'},attachmentCount:${attachments.length},attachmentCharacters:[${attachmentCharacterCounts.join(
      ',',
    )}]}`;
  }

  private extractSource(body: unknown): string {
    if (!body || typeof body !== 'object') {
      return '';
    }

    const source = (body as Record<string, unknown>).source;
    return String(source || '')
      .trim()
      .slice(0, 120);
  }
}
