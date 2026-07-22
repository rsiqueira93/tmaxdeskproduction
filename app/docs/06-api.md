# 06. Catálogo de APIs e Endpoints

O **Tmax Desk Enterprise** expõe uma API RESTful completa e documentada para permitir a comunicação robusta e segura entre o cliente frontend e os serviços internos executados pelo servidor Express.

---

## 🔒 Contexto e Cabeçalhos de Segurança (Identity Headers)

Todas as requisições enviadas para as rotas protegidas da API (com exceção dos endpoints de login) devem obrigatoriamente incluir os cabeçalhos de identificação do usuário logado para fins de validação e isolamento lógico de escopo de dados:

```http
X-User-Email: analista@tmax.com.br
X-User-Type: admin
```

*   **`X-User-Email`**: Contém o e-mail completo do usuário autenticado.
*   **`X-User-Type`**: Identifica o perfil do solicitante. Deve ser preenchido estritamente com `admin` para analistas/agentes e com `user` para clientes/contatos externos.

---

## 🔑 Endpoints de Autenticação (`/api/auth`)

### 1. Autenticar Cliente (Contato Externo)
*   **Rota:** `POST /api/auth/login`
*   **Acesso:** Público

#### Exemplo de Requisição (JSON Payload)
```json
{
  "email": "contato@filtrosbrasil.com.br",
  "pass": "senha123"
}
```

#### Exemplo de Resposta de Sucesso (HTTP 200 OK)
```json
{
  "id": "c1f73450-482a-4bc5-85db-73b2a59a72d3",
  "name": "João Silva",
  "title": "Supervisor PCP",
  "company": "Filtros Brasil",
  "email": "contato@filtrosbrasil.com.br",
  "phone": "(11) 99999-1122",
  "color": "#3b82f6",
  "avatar": ""
}
```

---

### 2. Autenticar Analista (Agente ou Admin)
*   **Rota:** `POST /api/auth/admin-login`
*   **Acesso:** Público

#### Exemplo de Requisição (JSON Payload)
```json
{
  "email": "roberta@mastersae.com.br",
  "pass": "123"
}
```

#### Exemplo de Resposta de Sucesso (HTTP 200 OK)
```json
{
  "id": "a9d724a0-73f1-4db3-98fe-89cb12ea43b1",
  "name": "Roberta Alonso",
  "email": "roberta@mastersae.com.br",
  "role": "agent",
  "group": "MASTERSAE",
  "company": "Filtros Brasil",
  "companiesPermitted": "Filtros Brasil",
  "color": "#8b5cf6",
  "avatar": "",
  "active": true
}
```

---

### 3. Encerrar Sessão
*   **Rota:** `POST /api/auth/logout`
*   **Acesso:** Público

---

## 🔄 Sincronização de Estado Unificado (`/api/db`)

### 1. Obter Snapshot Completo Filtrado
Este endpoint compila as tabelas de dados do sistema, aplicando dinamicamente regras de restrição baseadas nos cabeçalhos `X-User-Email` e `X-User-Type` recebidos.
*   **Rota:** `GET /api/db`
*   **Acesso:** Protegido

#### Exemplo de Resposta (HTTP 200 OK)
```json
{
  "contacts": [],
  "agents": [],
  "groups": ["Administradores", "Agentes"],
  "categories": ["E-mails/Problema", "Problema com a Internet"],
  "categoriesByCompany": {
    "Filtros Brasil": ["E-mails/Problema", "Problema com a Internet"]
  },
  "tickets": [
    {
      "id": 104,
      "title": "Falha na conexão VPN",
      "desc": "Não consigo conectar no servidor de arquivos a partir de casa.",
      "status": "progress",
      "priority": "high",
      "cat": "Problema com a VPN",
      "created": "2026-07-04T10:15:30.000Z",
      "updated": "2026-07-04T12:00:00.000Z",
      "contactId": "c1f73450-482a-4bc5-85db-73b2a59a72d3",
      "agent": "a9d724a0-73f1-4db3-98fe-89cb12ea43b1"
    }
  ],
  "brand": {
    "name": "Tmax Desk Enterprise",
    "logo": ""
  },
  "ticketFields": []
}
```

---

### 2. Sincronizar Alterações (UPSERT / Sync)
Submete modificações de dados ocorridas no navegador. O backend sanitiza o payload baseando-se nas permissões do remetente, executa operações transacionais de fusão e persiste os dados.
*   **Rota:** `POST /api/db`
*   **Acesso:** Protegido

---

## ⚡ Canal de Eventos em Tempo Real (`/api/events`)

O sistema adota uma conexão persistente baseada em **Server-Sent Events (SSE)** para sincronizar atualizações em segundo plano sem a necessidade de requisições de polling repetidas.

*   **Rota:** `GET /api/events`
*   **Acesso:** Protegido
*   **Protocolo:** Mantém o canal HTTP aberto enviando cabeçalhos de fluxo de texto:
    ```http
    Content-Type: text/event-stream
    Cache-Control: no-cache, no-transform
    Connection: keep-alive
    X-Accel-Buffering: no
    ```

### Mensagens Enviadas pelo Canal SSE

1.  **Conexão Estabelecida:** Ao conectar, o backend envia a confirmação:
    ```
    data: connected
    ```
2.  **Sinalização de Mudanças no Banco:** Disparado pelo servidor a todos os clientes conectados sempre que um POST de sincronização é efetuado com sucesso por qualquer usuário:
    ```
    data: db_updated
    ```
3.  **Heartbeat (Keep-Alive):** Para evitar que balanceadores de carga ou firewalls de rede (como o Google Cloud Run) encerrem conexões ociosas, o backend envia um comentário de keep-alive a cada **15 segundos**:
    ```
    : heartbeat
    ```

---

## 🎫 Endpoints de Chamados (`/api/tickets`)

### 1. Obter Lista de Tickets
*   **Rota:** `GET /api/tickets`
*   **Acesso:** Protegido

---

### 2. Criar Chamado
*   **Rota:** `POST /api/tickets`
*   **Acesso:** Protegido

---

### 3. Criar Chamado com Anexos Físicos
Recebe payloads de formulário no formato Multipart Form (`multipart/form-data`) para transferência e gravação física de arquivos associados.
*   **Rota:** `POST /api/tickets/upload`
*   **Acesso:** Protegido
*   **Parâmetros Multipart:**
    *   `title`: Assunto do ticket.
    *   `desc`: Detalhes em texto do chamado.
    *   `cat`: Categoria selecionada.
    *   `priority`: Urgência (`low`, `normal`, `high`, `urgent`).
    *   `contactId`: UUID do contato solicitante.
    *   `attachments`: Arquivo físico (ou vetor de arquivos).

---

### 4. Excluir Chamado Individual
*   **Rota:** `DELETE /api/tickets/:id`
*   **Acesso:** Protegido (Administradores)

---

### 5. Exclusão de Chamados em Lote
*   **Rota:** `POST /api/tickets/bulk-delete`
*   **Acesso:** Protegido (Exclusivo Administradores Globais)

#### Exemplo de Payload JSON
```json
{
  "ids": [104, 105, 106]
}
```

---

## 🏢 Endpoints de Empresas (`/api/companies`)

*   `GET /api/companies`: Retorna a listagem de empresas ativas.
*   `POST /api/companies`: Cria uma nova corporação.
*   `DELETE /api/companies/:id`: Exclui uma empresa a partir do ID.

---

## 🏥 Verificação de Integridade (Health Check)

Retorna o estado operacional e o tempo atual do servidor.
*   **Rota:** `GET /api/health`
*   **Acesso:** Público
*   **Resposta:**
    ```json
    {
      "status": "ok",
      "time": "2026-07-04T15:22:11.000Z"
    }
    ```
