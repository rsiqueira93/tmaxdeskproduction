# 03. Engenharia de Backend

O backend do **Tmax Desk Enterprise** é implementado em **TypeScript** e executado sob o runtime do **Node.js**. Ele utiliza o microframework **Express** para roteamento de endpoints e controle de requisições HTTP, estruturando uma API robusta, rápida e altamente escalável.

---

## 🚀 Ponto de Entrada (`server.ts`)

O arquivo principal de boot é o `server.ts` localizado na raiz do projeto. Suas responsabilidades incluem:

1.  **Inicialização de Servidor:** Escuta na porta padrão `3000` (conforme exigências operacionais da infraestrutura do contêiner) vinculando ao host público `0.0.0.0`.
2.  **Configuração de Parser JSON:** Estabiliza limites de carregamento via `express.json({ limit: '10mb' })` para permitir o recebimento seguro de anexos em formato Base64 ou grandes payloads de atualização de banco de dados.
3.  **Configurações de Segurança e Cabeçalhos:** Middleware Express que analisa cabeçalhos de identidade `X-User-Email` e `X-User-Type` para estabelecer o contexto de segurança de cada requisição individual.
4.  **Serviço Estático de Anexos:** Disponibiliza acesso público controlado aos arquivos salvos localmente na pasta `./uploads/attachments/` mapeando o prefixo `/uploads/attachments` na URL.
5.  **Rotas de API:** Registra sub-roteadores especializados para isolamento de contextos (`/api/auth`, `/api/tickets`, `/api/companies`).
6.  **Seeding Automático:** Durante a subida do servidor, executa o método `dbService.seedIfNeeded()` para preencher os esquemas básicos caso o banco de dados PostgreSQL esteja vazio.

### 📎 Mecanismo de Upload e Controle de Arquivos
O upload de anexos de chamados é processado pelo middleware **Multer**, configurado com regras rígidas de segurança diretamente no servidor:

*   **Destino Físico:** Armazenamento em disco na pasta de upload (`uploads/attachments`), criando o diretório automaticamente de forma síncrona na subida caso ele não exista.
*   **Nomeamento Seguro de Arquivos:** Substitui o nome original do arquivo por um padrão sanitizado para evitar colisões e caminhos maliciosos: `attach-{timestamp}-{random-id}{extensao}`.
*   **Limitação de Tamanho:** Restrição severa de tamanho máximo do arquivo configurada para **20 MB** (`fileSize: 20 * 1024 * 1024`), evitando ataques de negação de serviço (DoS) por esgotamento de disco.
*   **Filtro de Extensões Permitidas:** Bloqueia o upload de arquivos de script ou executáveis executando um filtro estrito sobre as seguintes extensões: `.jpg`, `.jpeg`, `.png`, `.gif`, `.bmp`, `.webp`, `.pdf`, `.doc`, `.docx`, `.xls`, `.xlsx`, `.txt`, `.csv`.

---

## 🎮 Camada de Controladores (Controller Layer)

Os controladores em `src/controllers/*` isolam o protocolo HTTP da lógica de negócios. Eles recebem as requisições (`Request`), realizam a sanitização e validação preliminar e chamam as funções do Service Layer, devolvendo respostas padronizadas em formato JSON.

### 1. `auth.controller.ts`
*   **`login(req, res)`**: Realiza a autenticação de clientes/contatos. Compara o e-mail e a senha em texto claro (conforme banco de dados legado) retornando as propriedades do usuário caso as credenciais correspondam.
*   **`adminLogin(req, res)`**: Realiza a autenticação de analistas e administradores corporativos. Busca o agente correspondente nas tabelas de banco de dados.
*   **`logout(req, res)`**: Registra o encerramento de conexões de sessão destruindo cookies ou finalizando estados em conformidade de segurança.

### 2. `company.controller.ts`
*   **`getCompanies(req, res)`**: Retorna a listagem de empresas cadastradas no sistema utilizando o repositório integrado.
*   **`createCompany(req, res)`**: Permite a criação ou alteração de dados cadastrais de uma empresa (apenas para administradores).
*   **`deleteCompany(req, res)`**: Exclui logicamente ou fisicamente uma empresa do banco de dados relacional.

### 3. `ticket.controller.ts`
*   **`getTickets(req, res)`**: Retorna os chamados. Aplica filtros automáticos de escopo com base no e-mail do agente que requisitou a busca.
*   **`createTicket(req, res)`**: Cria um chamado no banco de dados. Valida o e-mail do solicitante, associa a empresa, gera id serial incremental e despacha evento de criação.
*   **`createTicketWithAttachments(req, res)`**: Processa o recebimento físico de anexos recebidos via Multipart Form (Multer) e associa os registros correspondentes na tabela `ticketAttachments` vinculados ao chamado principal.
*   **`deleteTicket(req, res)`**: Exclui um ticket individual caso o solicitante atenda às permissões descritas no `permissionService`.
*   **`bulkDelete(req, res)`**: Executa a exclusão em massa de múltiplos tickets. Permissão exclusiva para o grupo de Administradores Globais.

---

## 🛠️ Camada de Serviços (Service Layer)

A lógica corporativa está encapsulada em serviços injetados globalmente em `src/services/*`.

| Serviço | Arquivo correspondente | Responsabilidade Técnica Principal |
| :--- | :--- | :--- |
| **`AttachmentService`** | `attachment.service.ts` | Gerencia provedores de armazenamento de arquivos anexados. Suporta por design múltiplos adaptadores (Local, AWS S3 e Google Cloud Storage). |
| **`AuditService`** | `audit.service.ts` | Centraliza a gravação e saída formatada de logs de ações administrativas de segurança no console e arquivos. |
| **`CategoryService`** | `category.service.ts` | Gerencia os cadastros de grupos de atendimento, categorias globais e campos customizados de tickets. |
| **`CompanyService`** | `company.service.ts` | Gerencia empresas e mapeamento bidirecional relacional e legado com categorias. |
| **`ConfigService`** | `config.service.ts` | Abstração para variáveis de ambiente, provendo credenciais estruturadas de SMTP, Upload, IA Gemini e SLAs. |
| **`DashboardService`** | `dashboard.service.ts` | Calcula os KPIs de painel (chamados ativos, média de SLA, chamados por status) e gerencia configurações visuais de marca (*branding*). |
| **`DbService`** | `db.service.ts` | Facade para compilação unificada do snapshot do banco de dados (`getFullDb`) e salvamento de atualizações (`syncFullDb`). |
| **`EmailService`** | `email.service.ts` | Motor de e-mails via Nodemailer. Suporta SMTP corporativo customizado e e-mails temporários de simulação via Ethereal. |
| **`EventService`** | `event.service.ts` | Barramento de eventos interno (`EventEmitter`) para execução assíncrona de efeitos colaterais pós-ações. |
| **`NotificationService`** | `notification.service.ts` | Distribui notificações multi-canal disparando envios via e-mail, webhooks do Microsoft Teams ou integrações com WhatsApp. |
| **`PermissionService`** | `permission.service.ts` | Motor de autorização central do sistema. Valida permissões de visualização, alteração, exclusão e acesso administrativo. |
| **`StatisticsService`** | `statistics.service.ts` | Gera analíticos agregados avançados de produtividade de agentes e resolução de problemas técnicos de suporte. |
| **`UserService`** | `user.service.ts` | Controla cadastros, validação, verificação de dados de contatos e agentes. |

---

## 🗄️ Camada de Repositórios (Repository Layer)

O arquivo `src/repositories/db.repository.ts` expõe a classe `DbRepository`. Ele encapsula as interações puras com o banco de dados usando o **Drizzle ORM**. Suas funções traduzem operações reativas em comandos SQL parametrizados que garantem proteção automática contra ataques de SQL Injection.

*   **Padrão de Retorno Transacional:** Métodos que salvam ou removem registros de tabelas relacionais retornam os dados escritos através do modificador `.returning()` do PostgreSQL.
*   **Resolução de Conflitos (`onConflictDoUpdate`):** O salvamento em lote de sincronização de estado utiliza inserções do tipo UPSERT via PostgreSQL, atualizando os dados existentes caso chaves primárias ou índices únicos (ex: e-mail) já existam.
*   **Tratamento de Cascata Explicito:** Para evitar falhas de restrição de integridade referencial (*foreign key violations*), o repositório força a remoção manual de dados de tabelas filhas (ex: respostas de chamados e anexos) antes de permitir a exclusão do ticket pai no banco de dados.
