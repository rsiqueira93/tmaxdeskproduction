# 02. Arquitetura do Sistema

O **Tmax Desk Enterprise** adota uma arquitetura full-stack monolítica modularizada e em camadas (*N-Tier Architecture*), combinando a robustez de um backend estruturado em Node.js com TypeScript e a reatividade de uma interface frontend em tempo real de alto desempenho.

---

## 📐 Visão de Alto Nível das Camadas

A divisão de responsabilidades do sistema garante que a lógica de negócios, a interface com o usuário e o acesso ao banco de dados permaneçam desacoplados.

```
       ┌────────────────────────────────────────────────────────┐
       │                 CAMADA DE APRESENTAÇÃO                 │
       │     Navegador (HTML5 / Tailwind CSS / React Engine)    │
       └───────────────────────────┬────────────────────────────┘
                                   │ HTTPS (JSON) & SSE
                                   ▼
       ┌────────────────────────────────────────────────────────┐
       │                  CAMADA DE CONTROLE                    │
       │    Roteadores Express & Controladores (Controllers)    │
       └───────────────────────────┬────────────────────────────┘
                                   │ Chamadas de Métodos
                                   ▼
       ┌────────────────────────────────────────────────────────┐
       │                  CAMADA DE SERVIÇOS                    │
       │         Serviços de Negócio (Services Layer)           │
       └───────────────────────────┬────────────────────────────┘
                                   │ Operações ORM
                                   ▼
       ┌────────────────────────────────────────────────────────┐
       │                 CAMADA DE PERSISTÊNCIA                 │
       │   DbRepository & Drizzle ORM (Modelos e Relacionamentos)│
       └───────────────────────────┬────────────────────────────┘
                                   │ SQL Queries
                                   ▼
       ┌────────────────────────────────────────────────────────┐
       │                   BANCO DE DADOS                       │
       │                 PostgreSQL Database                    │
       └────────────────────────────────────────────────────────┘
```

### Detalhamento Técnico das Camadas

1.  **Camada de Apresentação (Frontend):** Composta por `index.html` e `src/app.ts`. O arquivo `index.html` contém o esqueleto completo da interface estática otimizada com Tailwind CSS, enquanto o `src/app.ts` atua como o cérebro dinâmico do cliente, gerenciando estados em memória, capturando eventos do DOM, despachando atualizações de dados via requisições HTTP e processando as renderizações parciais do documento HTML.
2.  **Camada de Controle (Controllers & Routes):** Estruturada em rotas Express (`src/routes/*`) e manipuladores de requisições (`src/controllers/*`). Os controladores validam as requisições recebidas do cliente (headers, payloads), verificam parâmetros básicos e delegam o processamento da regra de negócio para os serviços correspondentes.
3.  **Camada de Serviços (Services Layer):** Coração lógico do sistema (`src/services/*`). Serviços específicos encapsulam regras de negócio puras de cada domínio (ex: `permissionService` para verificação de permissões, `ticketService` para abertura e acompanhamento de chamados, `emailService` para entrega de e-mails, `notificationService` para barramento de webhook externo).
4.  **Camada de Persistência (Repositories):** Representada por `src/repositories/db.repository.ts`. Este repositório abstrai as consultas SQL diretas utilizando Drizzle ORM, permitindo o isolamento da escrita e leitura do banco de dados relacional PostgreSQL.

---

## 🔄 Fluxo de Sincronização e Tempo Real (State Sync)

Em vez de requisições AJAX granulares para cada pequena ação do painel administrativo, o sistema opera em um modelo de **Sincronização de Estado Consolidado**.

1.  **Carregamento Inicial (Snapshot):** Ao efetuar o login, o cliente consome o endpoint `/api/db`. O backend compila todo o banco de dados relevante para o usuário conectado (filtrando empresas e tickets conforme suas permissões em tempo de execução) e retorna um snapshot JSON completo.
2.  **Salvamento e Sincronização (Sync Payload):** Toda vez que o usuário altera dados no frontend (ex: reatribui um ticket, edita um perfil ou adiciona uma resposta), a alteração é feita no estado local em memória e enviada de forma assíncrona ao backend via requisição POST no endpoint `/api/db`.
3.  **Filtragem de Segurança (Write-Sanitization):** O backend recebe o estado modificado, descarta tabelas administrativas e dados restritos para os quais o usuário não tem permissão de escrita, realiza a fusão com os dados existentes e persiste as alterações no PostgreSQL através do `dbService`.
4.  **Notificação e Sinalização (SSE - Server-Sent Events):** Assim que a persistência é concluída com sucesso, o backend dispara um evento sinalizador `db_updated` através de conexões ativas do Server-Sent Events em `/api/events`. Os clientes conectados escutam esse evento e automaticamente disparam um novo GET `/api/db` em background para atualizar suas telas em tempo real.

```mermaid
sequenceDiagram
    participant C as Cliente (Navegador)
    participant B as Backend (Express)
    participant DB as Banco de Dados (PostgreSQL)

    Note over C,B: Carregamento Inicial
    C->>B: GET /api/db (Headers de Identificação)
    B->>DB: Busca tabelas associadas com filtros
    DB-->>B: Retorna dados relacionais
    B-->>C: Retorna Snapshot Filtrado JSON
    
    Note over C,B: Conexão Tempo Real
    C->>B: GET /api/events (SSE Connection)
    B-->>C: Canal de Eventos Ativo (connected)

    Note over C,B: Ações e Atualizações
    C->>C: Alteração de dados em memória
    C->>B: POST /api/db (JSON Payload com alterações)
    B->>B: Sanitiza e valida permissões de escrita
    B->>DB: Atualiza tabelas (onConflictDoUpdate)
    DB-->>B: Confirmação de escrita
    B-->>C: Retorna status de Sucesso
    B->>C: SSE Broadcast: "db_updated"
    C->>B: GET /api/db (Background Refresh)
    B-->>C: Retorna Snapshot atualizado
```

---

## ⚡ Arquitetura Baseada em Eventos (Event-Driven)

Para manter o acoplamento do sistema o mais baixo possível, processos de suporte secundários como envio de e-mails, alertas no Teams e logs de auditoria são executados de forma assíncrona baseados em eventos internos.

O arquivo `src/services/event.service.ts` atua como o barramento de eventos interno (`EventEmitter` do Node.js). O sistema despacha eventos usando as seguintes definições estruturais:

### Tipos de Eventos Suportados (`AppEventType`)
*   `TICKET_CREATED`: Disparado quando um novo chamado é registrado no banco de dados.
*   `TICKET_UPDATED`: Disparado ao modificar prioridade, categoria ou agente responsável de um chamado.
*   `TICKET_REPLIED`: Disparado quando uma nova mensagem/resposta é anexada ao histórico do ticket.
*   `TICKET_RESOLVED`: Disparado quando o status do chamado transiciona para "Resolvido" (`resolved`).
*   `TICKET_CLOSED`: Disparado quando o status transiciona para "Encerrado" (`closed`).
*   `USER_LOGIN`: Registrado para fins de auditoria de acessos de agentes e administradores.

### Fluxo de Registro de Side-Effects
Ao iniciar a aplicação, o `eventService` registra ouvintes padrão (`registerDefaultHandlers()`) que reagem aos eventos disparando ações periféricas:
1.  **Ouvinte de Notificações:** Escuta `TICKET_CREATED`, `TICKET_REPLIED` e `TICKET_RESOLVED` para disparar os provedores de e-mail SMTP, card de atualização no canal do Teams ou mensagem via API do WhatsApp.
2.  **Ouvinte de Auditoria:** Escuta alterações críticas para alimentar o `auditService`, registrando as interações administrativas no console do servidor para inspeção imediata.
