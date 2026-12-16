export declare class AiDocumentAttachmentDto {
    nome: string;
    tipo: string;
    conteudo: string;
}
export declare class AiDocumentAnalysisRequestDto {
    prompt: string;
    arquivos: AiDocumentAttachmentDto[];
}
