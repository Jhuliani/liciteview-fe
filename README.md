# LiciteView — Frontend Angular 17

Painel para pesquisa e análise de licitações públicas (PNCP), com:

- 🔍 Pesquisa com todos os filtros do PNCP
- 📄 Resumo do edital (gerado pelo pipeline IA)
- 📊 Análise de viabilidade (semáforo verde/amarelo/vermelho)
- 💬 Chat sobre o edital (RAG via Qdrant + LangChain)
- 📦 Cadastro de produtos/fornecedor

> Stack: **Angular 17** (standalone components, signals) + **PrimeNG 17** + **SCSS**

---

## Como rodar

```bash
# 1. Instalar dependências
npm install

# 2. Subir em modo dev
npm start
# (equivale a: ng serve --open)

# 3. Build de produção
npm run build
```

A aplicação sobe em `http://localhost:4200`.

**Credenciais demo:** qualquer email/senha entram. O `AuthService` está mockado (`src/app/core/services/auth.service.ts`).

---

## Estrutura

```
src/
  index.html               ← inclui data-style="enterprise" no <body>
  main.ts                  ← bootstrapApplication (standalone)
  styles.scss              ← tokens (cores, type, raios) + overrides PrimeNG
  app/
    app.component.ts       ← root component (apenas RouterOutlet)
    app.config.ts          ← providers globais (router, animations, http)
    app.routes.ts          ← rotas + authGuard
    core/
      models/              ← Licitacao, Produto, Analise (TypeScript interfaces)
      services/
        auth.service.ts        ← login mock (substituir por chamada real)
        licitacao.service.ts   ← search/byId/resumo (chama o FastAPI no futuro)
        produto.service.ts     ← CRUD local (signal-based)
        analise.service.ts     ← pipeline IA simulado (Observable com etapas)
        mock-data.ts           ← dados de exemplo
    layout/
      app-shell.component.ts   ← sidebar + topbar + <router-outlet>
    features/
      auth/
        login.component.ts
        register.component.ts
      pesquisa/
        pesquisa.component.ts  ← filtros + resultados (cards/tabela)
      edital/
        edital.component.ts        ← container com p-tabView
        resumo-tab.component.ts
        viabilidade-tab.component.ts  ← semáforo + pipeline + métricas
        chat-tab.component.ts
      produtos/
        produtos-list.component.ts
        produto-form.component.ts
  assets/
    logo-liciteview.png
```

---

## Design tokens

Todos os tokens (cores, tipografia, raios, sombras) estão em `src/styles.scss`, no bloco `:root`:

```scss
:root {
  --graphite: #3D4146;
  --cyan: #16A8DD;          /* cor primária — também sobrescreve via Tweaks */
  --navy: #2C3E5A;
  --gray: #9CA1A5;
  /* ... */
}
```

O modo **Enterprise** (ativado por `data-style="enterprise"` no `<body>`) sobrescreve raios, badges e callouts — esse é o visual padrão. Para voltar ao visual original, troque para `data-style="atual"` no `index.html`.

**Tema escuro:** `data-theme="dark"` no `<body>`.

**Densidade da tabela:** `data-density="compact"` no `<body>`.

---

## Integração com o backend (próximos passos)

Os services atualmente retornam `Observable` com `of(mock).pipe(delay(...))`. Para conectar ao FastAPI:

```ts
// src/app/core/services/licitacao.service.ts
import { HttpClient } from '@angular/common/http';

constructor(private http: HttpClient) {}

search(filters: SearchFilters): Observable<Licitacao[]> {
  return this.http.get<Licitacao[]>('/api/licitacoes/search', { params: filters as any });
}
```

Para o pipeline IA assíncrono (Celery + Redis), substitua a simulação em `analise.service.ts` por polling ou WebSocket/SSE:

```ts
analyze(l: Licitacao, produtoId: string): Observable<...> {
  // POST inicia a tarefa
  // GET /api/licitacoes/:id/analise/status faz polling a cada 1s
  // ou conecte via /ws/analise/:taskId para receber etapas em tempo real
}
```

---

## Telas implementadas

| Tela | Rota | Componente |
|---|---|---|
| Login | `/login` | `LoginComponent` |
| Cadastro | `/register` | `RegisterComponent` |
| Pesquisa | `/pesquisa` | `PesquisaComponent` |
| Detalhe do edital | `/edital/:id` | `EditalComponent` (+ 3 sub-tabs) |
| Lista de produtos | `/produtos` | `ProdutosListComponent` |
| Cadastro de produto | `/produtos/novo` | `ProdutoFormComponent` |

---

## PrimeNG

Tema base: `lara-light-blue` (importado no `angular.json`). Os overrides em `styles.scss` ajustam os componentes ao visual Enterprise. Componentes usados:

- `p-button`, `p-inputText`, `p-password`, `p-checkbox`, `p-radioButton`
- `p-dropdown` (com `[filter]="true"` para busca dentro do dropdown)
- `p-table` (resultados em modo tabela, produtos)
- `p-tabView` (abas do edital)
- `p-selectButton` (toggle cards/tabela)
- `p-inputNumber`, `p-inputTextarea`
- `p-progressSpinner`

---

## Notas

- **Strict mode + OnPush** em todos os componentes
- **Signals** usados para estado reativo (em vez de Subjects/BehaviorSubjects onde possível)
- **withComponentInputBinding()** habilitado — o `id` da rota chega ao `EditalComponent` via `@Input()`
- **Lazy loading** em todas as rotas via `loadComponent`
