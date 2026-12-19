# Portal com Menu Superior

Projeto com frontend em Vite/React localizado em `apps/web`.

O frontend consome um backend HTTP local configurado por variáveis de ambiente.

## Rodar localmente (frontend)

1. Instale dependências:

```bash
npm install
```

2. Ajuste os arquivos `.env` na raiz e em `Backend/.env` conforme seu ambiente local.

3. Suba o frontend:

```bash
npm run dev:frontend
```

- Frontend: https://localhost:5173

Para testar o modo offline por outro dispositivo da rede, acesse o frontend com
`https://IP_DA_MAQUINA:5173` e aceite o certificado local antes de desconectar a rede.
Service Workers não são habilitados em endereços IP servidos por HTTP.

## Variáveis de ambiente

Use os arquivos de ambiente do frontend em `apps/web` como referência.

### Frontend (Vite)

- `VITE_API_URL`: URL base do backend HTTP, sem `/api` no final para o frontend consumir com prefixo de rota.
- `VITE_SOCKET_URL`: URL base do Socket.IO local.

Exemplo local:

```env
VITE_API_URL=http://localhost:3001
VITE_SOCKET_URL=http://localhost:3001
```

## Deploy

### Vercel (frontend)

Configure no projeto Vercel:

- `VITE_API_URL=https://SEU_BACKEND_REAL`
- `VITE_SOCKET_URL=https://SEU_BACKEND_REAL`

Importante: o rewrite do frontend não deve capturar `/api` para `index.html`.

### Backend local / hospedado

Configure no ambiente do backend:

- `FRONTEND_ORIGIN=https://SEU_FRONTEND.vercel.app`
- `FRONTEND_ORIGINS=https://SEU_FRONTEND.vercel.app,http://localhost:5173`
- `DATABASE_URL=...`
- `WONDERFUL_POLL_INTERVAL_MS`: intervalo padrao de polling da tarefa Wonderful (ms).
- `WONDERFUL_TIMEOUT_MS`: timeout padrao da tarefa Wonderful (ms).
- `WONDERFUL_MAX_ATTEMPTS`: opcional; se maior que zero, sobrescreve o calculo por timeout.
- `WONDERFUL_POLL_INTERVAL_MS_ITINERARY`: intervalo de polling para tarefas de roteiro.
- `WONDERFUL_TIMEOUT_MS_ITINERARY`: timeout para tarefas de roteiro, limitado a 20 minutos; o padrao e 20 minutos.
- `WONDERFUL_POLL_INTERVAL_MS_EXPERIENCES`: intervalo de polling para chamadas de experiencias.
- `WONDERFUL_TIMEOUT_MS_EXPERIENCES`: timeout para chamadas de experiencias.
- `WONDERFUL_POLL_INTERVAL_MS_VOUCHER`: intervalo de polling para chamadas de voucher/analise de documento.
- `WONDERFUL_TIMEOUT_MS_VOUCHER`: timeout para chamadas de voucher/analise de documento.
- O polling de roteiros consulta a mesma tarefa por ate 20 minutos; `WONDERFUL_MAX_ATTEMPTS` nao reduz esse prazo.
- `WONDERFUL_DOCUMENT_ANALYSIS_WEBHOOK_URL`: URL opcional de um webhook exclusivo da Wonderful para análise de arquivos de voucher. Se ausente, a rota `POST /api/ai/wonderful/documentos/analisar` reutiliza `WONDERFUL_WEBHOOK_URL`, mantendo o contexto separado pelo campo `tipoSolicitacao: analise_arquivos_voucher`.
- `WONDERFUL_DOCUMENT_ANALYSIS_WEBHOOK_SECRET`: opcional; segredo específico desse webhook. Se ausente, usa `WONDERFUL_WEBHOOK_SECRET`.

O webhook usado pela análise de arquivos espera os campos dentro do objeto `payload`:
`{"payload":{"tipoSolicitacao":"analise_arquivos_voucher","prompt":"...","arquivos":[]}}`.
Cada item de `arquivos` contém `nome`, `tipo` e `conteudo` como Data URL. O webhook deve
retornar uma tarefa compatível com a API de polling Wonderful já configurada no backend;
quando concluída, `resolution_summary` deve conter somente o objeto JSON solicitado no prompt.
Configure `WONDERFUL_DOCUMENT_ANALYSIS_WEBHOOK_URL` apenas se a análise usar um webhook
separado; caso contrário, a rota reutiliza `WONDERFUL_WEBHOOK_URL`.

O backend aceita corpos JSON de até 80 MB para acomodar até três anexos documentais. O limite
de requisição do proxy ou da plataforma que recebe chamadas do frontend também deve permitir
esse tamanho; os logs da rota registram apenas tamanhos e contagens, nunca o conteúdo dos arquivos.

Instruções recomendadas para essa variante: ao receber `tipoSolicitacao:
analise_arquivos_voucher`, analisar todos os anexos e preencher todas as chaves do JSON
definido em `prompt`, preservando seus nomes e tipos. Usar somente informações explícitas,
manter moedas e valores como aparecem nos documentos (exceto formatos pedidos no prompt),
usar valores vazios para dados ausentes ou conflitantes e retornar somente o objeto JSON,
sem roteiro, perguntas, Markdown ou texto adicional.

Para persistir anexos da seção **Vouchers / Ingressos** das experiências, aplique a migration
`20261216000000_add_experiencias_documentos` no banco antes de anexar novos arquivos.