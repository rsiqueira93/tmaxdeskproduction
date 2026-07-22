# 01. Visão Geral do Sistema

O **Tmax Desk Enterprise** é um portal corporativo avançado de Help Desk e Service Desk integrado, projetado especificamente para gerenciar solicitações de suporte, incidentes e ordens de serviço de forma centralizada e ágil. Atualmente em produção, o sistema atende a um ecossistema ativo de empresas parceiras, proporcionando canais estruturados para que clientes finais (contatos) solicitem auxílio técnico e equipes de suporte (agentes e administradores) gerenciem e resolvam chamados dentro de acordos de nível de serviço (SLA) bem estabelecidos.

---

## 🎯 Objetivos de Negócio

O principal propósito do **Tmax Desk Enterprise** é modernizar e otimizar os fluxos de trabalho de suporte técnico da **Tmax Tecnologia**, oferecendo as seguintes capacidades principais:

1.  **Centralização de Atendimento:** Agrupar todos os canais de contato em uma plataforma única estruturada em banco de dados relacional.
2.  **Isolamento Multi-Empresa (Multi-Tenant Lógico):** Permitir a prestação de suporte de forma segregada a múltiplos clientes corporativos (como *Filtros Brasil*, *1º Tabelião*, *Saeki*, *Cosbrasil*), garantindo que um cliente nunca visualize dados ou interações de outro.
3.  **Monitoramento e Relatórios em Tempo Real:** Fornecer indicadores chave de desempenho (KPIs), volumetria de chamados por prioridade, categoria e status, além de métricas detalhadas de tempo de resolução e conformidade de SLA.
4.  **Automação e Comunicação Proativa:** Notificar clientes e analistas instantaneamente sobre a criação de chamados, encaminhamento de respostas ou alterações de status via múltiplos canais (E-mail SMTP, Microsoft Teams e WhatsApp).

---

## 🔍 Escopo Funcional da Plataforma

O sistema abrange três grandes painéis lógicos operando na mesma interface visual de forma dinâmica, dependendo dos privilégios do usuário logado:

### 1. Portal do Cliente (Contatos Externos)
*   **Abertura de Chamados:** Cadastro simplificado de solicitações associadas a uma empresa e categoria específica, com suporte a anexo de arquivos diversos de até 20 MB (imagens, PDFs, documentos de escritório, planilhas).
*   **Acompanhamento de Histórico:** Listagem cronológica dos chamados abertos pelo próprio usuário, exibindo o status atual, responsável técnico e mensagens de acompanhamento.
*   **Interatividade:** Envio e recebimento de respostas no próprio corpo do chamado em tempo real.
*   **Autogerenciamento de Conta:** Recursos para alteração de senha de acesso, atualização de dados cadastrais e foto de perfil.

### 2. Painel do Analista (Agentes e Supervisores)
*   **Fila de Chamados Dinâmica:** Grid interativo de chamados com filtragem automática com base em permissões regionais ou corporativas dos agentes.
*   **Atendimento e Triagem:** Ferramenta avançada para alteração rápida de status, reatribuição de responsáveis, reclassificação de prioridades e categorias, e registro de interações com formatação de texto.
*   **Notificação Integrada:** Emissão de alertas instantâneos a cada nova interação enviada pelos clientes nos tickets atribuídos.
*   **Exportação de Relatórios:** Geração de planilhas Excel estruturadas contendo o inventário completo de chamados e métricas de desempenho diretamente da interface de visualização.

### 3. Painel Administrativo (Administradores de TI)
*   **Gestão Cadastral Plena:** CRUDs integrados para controle de Empresas, Contatos de Clientes, Agentes de Suporte, Grupos de Atendimento e Categorias de Serviços.
*   **Parametrização de Sistema:** Ajuste detalhado das configurações de envio de e-mails (servidor SMTP corporativo ou modo de simulação/teste), configurações visuais de marca e logo (Custom Branding) e regras globais de notificações.
*   **Auditoria de Sistema:** Acesso opcional a logs centralizados de operações críticas de dados realizadas dentro da aplicação.

---

## 👥 Perfis de Usuários

A plataforma categoriza os usuários em três perfis lógicos com privilégios específicos:

| Perfil de Usuário | Tipo de Acesso | Tipo de Cadastro | Descrição Simplificada de Privilégios |
| :--- | :--- | :--- | :--- |
| **Cliente / Contato** | Externo | `contacts` | Abre e responde seus próprios chamados. Visualiza apenas o escopo da sua empresa. |
| **Agente de Suporte** | Interno | `agents` (Role: `agent`) | Atende chamados. Visualiza e interage apenas com tickets de empresas explicitamente permitidas no seu cadastro. |
| **Administrador** | Interno | `agents` (Role: `admin`) | Controle irrestrito do sistema. Gerencia cadastros de terceiros, ajusta configurações de sistema e visualiza todos os dados. |

---

## 💡 Diferenciais Competitivos da Engenharia

*   **Sincronização Unificada via Snapshot (State Sync):** Reduz o tráfego de rede ao obter o banco de dados filtrado por privilégios em uma única transação no login, processando renderizações reativas rápidas no navegador.
*   **Arquitetura Resiliente ao Cache:** Estrutura de banco de dados híbrida que suporta perfeitamente atualizações de esquema lógicas e relacionais de forma retrocompatível, mantendo o histórico corporativo intacto.
*   **Políticas de Auditoria:** Rastreamento explícito das requisições de sincronização do banco de dados na linha de comando e logs do servidor, registrando acessos bem-sucedidos ou tentativas bloqueadas.
