# 05. Banco de Dados e Esquema Relacional

O **Tmax Desk Enterprise** utiliza um banco de dados relacional **PostgreSQL** de alta integridade. O acesso, manipulação e modelagem do banco de dados são realizados de forma moderna utilizando o **Drizzle ORM** com TypeScript.

---

## 🏛️ Configuração do Drizzle ORM

O esquema de banco de dados é declarado de forma tipada e segura no arquivo `src/db/schema.ts`. O Drizzle ORM é configurado para realizar consultas assíncronas de forma nativa e compilar migrações estruturais que geram alterações físicas no banco PostgreSQL de forma incremental, sem degradação ou perda de dados de produção.

---

## 🗃️ Detalhamento das Tabelas do Banco de Dados

### 1. Empresas (`companies`)
Representa as corporações parceiras cadastradas.
*   **Nome Físico:** `companies`
*   **Chave Primária:** `id` (UUID, autogerado)

| Campo | Tipo PostgreSQL | Restrições / Indexadores | Descrição / Observação |
| :--- | :--- | :--- | :--- |
| `id` | `uuid` | `PRIMARY KEY`, `DEFAULT gen_random_uuid()` | Identificador único da empresa. |
| `name` | `varchar(255)` | `NOT NULL`, `UNIQUE` | Razão social ou nome fantasia comercial. |
| `active` | `boolean` | `NOT NULL`, `DEFAULT true` | Sinaliza se a empresa está ativa no painel. |

---

### 2. Contatos / Clientes (`contacts`)
Representa os clientes finais que abrem chamados para suporte corporativo.
*   **Nome Físico:** `contacts`
*   **Chave Primária:** `id` (UUID, autogerado)

| Campo | Tipo PostgreSQL | Restrições / Indexadores | Descrição / Observação |
| :--- | :--- | :--- | :--- |
| `id` | `uuid` | `PRIMARY KEY`, `DEFAULT gen_random_uuid()` | Identificador único do contato. |
| `name` | `varchar(255)` | `NOT NULL` | Nome completo do cliente. |
| `title` | `varchar(255)` | `NULL` | Cargo ou setor de atuação do contato. |
| `company` | `varchar(255)` | `NULL` | Nome de fantasia da empresa associada. |
| `email` | `varchar(255)` | `NOT NULL`, `UNIQUE` | E-mail de login e notificações. |
| `phone` | `varchar(50)` | `NULL` | Telefone ou WhatsApp de contato direto. |
| `pass` | `varchar(255)` | `NOT NULL` | Senha de login criptografada em BCrypt. |
| `color` | `varchar(50)` | `NULL` | Código de cor hexadecimal para avatar visual. |
| `avatar` | `text` | `NULL` | Link ou conteúdo Base64 da imagem de perfil. |

---

### 3. Agentes / Analistas (`agents`)
Membros da equipe interna de suporte ou administradores de TI da Tmax.
*   **Nome Físico:** `agents`
*   **Chave Primária:** `id` (UUID, autogerado)

| Campo | Tipo PostgreSQL | Restrições / Indexadores | Descrição / Observação |
| :--- | :--- | :--- | :--- |
| `id` | `uuid` | `PRIMARY KEY`, `DEFAULT gen_random_uuid()` | Identificador único do agente técnico. |
| `name` | `varchar(255)` | `NOT NULL` | Nome completo do analista de suporte. |
| `email` | `varchar(255)` | `NOT NULL`, `UNIQUE` | E-mail de login, notificações e contexto. |
| `pass` | `varchar(255)` | `NOT NULL` | Senha de acesso criptografada em BCrypt. |
| `role` | `varchar(50)` | `NOT NULL`, `DEFAULT 'agent'` | Papel de permissão (`admin` ou `agent`). |
| `group` | `varchar(255)` | `NULL` | Grupo de atendimento ao qual está alocado. |
| `company` | `varchar(255)` | `NULL` | Empresa primária de vínculo do analista. |
| `companiesPermitted` | `text` | `NULL` | Lista de empresas permitidas (valores separados por vírgula). |
| `lastSeen` | `varchar(255)` | `NULL` | Registro temporal do último login realizado. |
| `color` | `varchar(50)` | `NULL` | Cor hexadecimal para designação visual. |
| `avatar` | `text` | `NULL` | URL ou Base64 da imagem de perfil do analista. |
| `active` | `boolean` | `NOT NULL`, `DEFAULT true` | Determina se o analista está ativo para atendimento. |

---

### 4. Grupos de Atendimento (`groups`)
Classificações lógicas para alocação de analistas de suporte.
*   **Nome Físico:** `groups`
*   **Chave Primária:** `id` (UUID, autogerado)

| Campo | Tipo PostgreSQL | Restrições / Indexadores | Descrição / Observação |
| :--- | :--- | :--- | :--- |
| `id` | `uuid` | `PRIMARY KEY`, `DEFAULT gen_random_uuid()` | Identificador único do grupo de suporte. |
| `name` | `varchar(255)` | `NOT NULL`, `UNIQUE` | Nome de identificação do grupo. |
| `active` | `boolean` | `NOT NULL`, `DEFAULT true` | Sinaliza se o grupo está operante no momento. |

---

### 5. Categorias de Atendimento (`categories`)
Classificação primária do escopo ou problema técnico do chamado.
*   **Nome Físico:** `categories`
*   **Chave Primária:** `id` (UUID, autogerado)

| Campo | Tipo PostgreSQL | Restrições / Indexadores | Descrição / Observação |
| :--- | :--- | :--- | :--- |
| `id` | `uuid` | `PRIMARY KEY`, `DEFAULT gen_random_uuid()` | Identificador único da categoria de chamados. |
| `name` | `varchar(255)` | `NOT NULL`, `UNIQUE` | Descrição exaustiva da categoria de incidentes. |
| `active` | `boolean` | `NOT NULL`, `DEFAULT true` | Indica se a categoria está disponível para seleção. |

---

### 6. Relacionamento de Categorias por Empresa (Relacional x Legado)

O sistema suporta duas tabelas para mapear quais categorias de chamados estão disponíveis para seleção por parte dos clientes de cada empresa. Isso assegura retrocompatibilidade absoluta com integrações de dados anteriores ao processo de normalização relacional.

#### Tabela Relacional Normalizada (`company_categories`)
*   **Nome Físico:** `company_categories`
*   **Chave Primária:** Composta (`company_id` + `category_id`)

| Campo | Tipo PostgreSQL | Restrições / Indexadores | Descrição / Observação |
| :--- | :--- | :--- | :--- |
| `companyId` | `uuid` | `FOREIGN KEY` referenciando `companies(id)` | Identificador da empresa correspondente. |
| `categoryId` | `uuid` | `FOREIGN KEY` referenciando `categories(id)` | Identificador da categoria correspondente. |

#### Tabela Legada Desnormalizada (`categories_by_company`)
*   **Nome Físico:** `categories_by_company`
*   **Chave Primária:** `id` (Serial, auto-incremento)

| Campo | Tipo PostgreSQL | Restrições / Indexadores | Descrição / Observação |
| :--- | :--- | :--- | :--- |
| `id` | `serial` | `PRIMARY KEY` | Chave de incremento legado. |
| `company` | `varchar(255)` | `NOT NULL` | Nome texto bruto da empresa associada. |
| `category` | `varchar(255)` | `NOT NULL` | Nome texto bruto da categoria mapeada. |
| `active` | `boolean` | `NOT NULL`, `DEFAULT true` | Status lógico de ativação. |

---

### 7. Chamados / Solicitações (`tickets`)
Guarda as informações cruciais de abertura de incidentes e requisições de serviço.
*   **Nome Físico:** `tickets`
*   **Chave Primária:** `id` (Serial, auto-incremento para facilitação de controle humano)

| Campo | Tipo PostgreSQL | Restrições / Indexadores | Descrição / Observação |
| :--- | :--- | :--- | :--- |
| `id` | `serial` | `PRIMARY KEY` | Número incremental do chamado. |
| `title` | `varchar(255)` | `NOT NULL` | Breve assunto descritivo do problema técnico. |
| `desc` | `text` | `NOT NULL` | Detalhamento completo da solicitação inicial. |
| `status` | `varchar(50)` | `NOT NULL` | Status (`open`, `progress`, `resolved`, `closed`). |
| `priority` | `varchar(50)` | `NOT NULL` | Grau de impacto (`low`, `normal`, `high`, `urgent`). |
| `cat` | `varchar(255)` | `NOT NULL` | Nome texto da categoria selecionada. |
| `created` | `varchar(100)` | `NOT NULL` | Timestamp ISO da abertura do ticket. |
| `updated` | `varchar(100)` | `NULL` | Timestamp ISO da última alteração de estado. |
| `contactId` | `uuid` | `FOREIGN KEY` referenciando `contacts(id)` | Identificador do cliente solicitante. |
| `agent` | `uuid` | `FOREIGN KEY` referenciando `agents(id)`, `NULL` | Identificador do analista alocado para atendimento. |

---

### 8. Histórico de Respostas / Acompanhamento (`replies`)
Interações, respostas e notas inseridas no decorrer do atendimento do chamado.
*   **Nome Físico:** `replies`
*   **Chave Primária:** `id` (UUID, autogerado)

| Campo | Tipo PostgreSQL | Restrições / Indexadores | Descrição / Observação |
| :--- | :--- | :--- | :--- |
| `id` | `uuid` | `PRIMARY KEY`, `DEFAULT gen_random_uuid()` | Identificador da resposta. |
| `ticketId` | `integer` | `FOREIGN KEY` referenciando `tickets(id)` | Identificador do chamado associado. |
| `author` | `varchar(255)` | `NOT NULL` | Nome legível em texto do autor do comentário. |
| `role` | `varchar(50)` | `NOT NULL` | Papel do autor (`agent` ou `user`). |
| `text` | `text` | `NOT NULL` | Mensagem ou resposta do autor do comentário. |
| `date` | `varchar(100)` | `NOT NULL` | Timestamp ISO do momento da resposta. |

---

### 9. Anexos de Chamados (`ticket_attachments`)
Controle e indexação de arquivos anexados nos chamados ou em suas respostas.
*   **Nome Físico:** `ticket_attachments`
*   **Chave Primária:** `id` (Serial, auto-incremento)

| Campo | Tipo PostgreSQL | Restrições / Indexadores | Descrição / Observação |
| :--- | :--- | :--- | :--- |
| `id` | `serial` | `PRIMARY KEY` | Chave única incremental do anexo. |
| `ticketId` | `integer` | `FOREIGN KEY` referenciando `tickets(id)` | Identificador do chamado que contém o anexo. |
| `fileName` | `varchar(255)` | `NOT NULL` | Nome original do arquivo (ex: `relatorio.pdf`). |
| `fileUrl` | `text` | `NOT NULL` | URL completa ou caminho para acesso físico do anexo. |
| `fileSize` | `integer` | `NOT NULL` | Tamanho físico do anexo gravado em bytes. |
| `uploadedAt` | `varchar(100)` | `NOT NULL` | Timestamp ISO de gravação no servidor. |

---

## 🔗 Integridade Referencial e Estrutura de Chaves

*   **Chaves Estruturadas (UUID):** Para evitar varreduras maliciosas ou vazamento estatístico de dados de contatos, agentes, empresas e categorias, o sistema adota UUIDs como identificadores únicos primários.
*   **Chave Pragmática (Serial/Integer):** Chamados (`tickets`) e anexos (`ticketAttachments`) utilizam chaves numéricas sequenciais de auto-incremento. No caso dos tickets, isso facilita a comunicação entre usuários e suporte (ex: "Consulte o chamado nº 1042").
*   **Deleção em Cascata Controlada:** As relações de banco de dados são monitoradas pelo Drizzle ORM. Operações destrutivas acionam remoções lógicas ou em lote sequenciais explícitas no repositório backend, garantindo que o PostgreSQL permaneça livre de registros órfãos ou inconsistentes.
