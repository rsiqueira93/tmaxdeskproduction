# 14. Roadmap Técnico

Esta seção apresenta um plano de evolução arquitetural estruturado para guiar desenvolvedores e tomadores de decisão técnicos na expansão futura da plataforma **Tmax Desk Enterprise**. Todas as propostas priorizam a estabilidade operacional, a manutenibilidade e a retrocompatibilidade do sistema.

---

## 📅 Marcos de Evolução Arquitetural

O roadmap é dividido em fases de maturidade de engenharia de software para garantir que o sistema evolua com o menor impacto possível nas operações ativas de produção.

```
       ┌────────────────────────┐
       │   Fase 1: Segurança    │ -> Concluir migração integral para BCrypt
       └───────────┬────────────┘
                   ▼
       ┌────────────────────────┐
       │  Fase 2: Inteligência  │ -> Automação com IA Gemini para triagem
       └───────────┬────────────┘
                   ▼
       ┌────────────────────────┐
       │ Fase 3: Desacoplamento │ -> Separação física de SPA Frontend e APIs
       └────────────────────────┘
```

---

## 🛡️ Fase 1: Segurança e Hardening (Curto Prazo)

### 1. Migração Integral das Senhas para BCrypt
*   **Contexto Atual:** A autenticação de clientes (`contacts`) ainda tolera a correspondência de strings em texto claro para evitar a interrupção de contas legadas de clientes.
*   **Ação Proposta:** Executar o script pré-construído `npm run migrate-passwords`. Este script faz uma varredura segura na tabela `contacts`, gera hashes de segurança BCrypt robustos para todas as senhas que estão em formato de texto claro e atualiza os registros no banco de dados.
*   **Meta:** Desativar completamente o suporte a senhas em texto claro no `auth.controller.ts`, tornando a coluna `pass` obrigatoriamente protegida por BCrypt em todos os cenários.

### 2. Isolar Sessões em Redis Cache
*   **Contexto Atual:** As sessões de usuários ativos são salvas no PostgreSQL por meio do adaptador `connect-pg-simple`.
*   **Ação Proposta:** Integrar a biblioteca `connect-redis` para delegar o controle de sessões e caches rápidos para uma instância em memória do **Redis**.
*   **Meta:** Aliviar a carga de leitura/escrita no PostgreSQL e acelerar o tempo de resposta das validações de sessão de analistas para frações de milissegundos.

---

## 🤖 Fase 2: Automatização e Inteligência Artificial (Médio Prazo)

O projeto já inclui o SDK oficial da inteligência artificial do Google (`@google/genai`) nas dependências do `package.json`. No entanto, o sistema ainda não consome esses recursos de forma ativa por questões de isolamento de escopo técnico.

### Propostas de Integrações com IA Gemini (Serviços e APIs de Backend):
1.  **Classificação Automática de Categorias:** No momento em que um cliente redige e submete a descrição inicial do chamado técnico, o backend pode submeter o texto à API do Gemini (`gemini-2.5-flash`) de forma assíncrona. O modelo analisa a intenção do texto e sugere de forma autônoma a categoria correspondente de suporte (ex: classificar "Minha tela do TOTVS está travando" como *Problemas com ToTvs*).
2.  **SLA e Priorização Inteligente:** Analisar o impacto descrito no chamado para categorizar a prioridade de atendimento de forma automática (Baixa, Média, Alta, Urgente) baseando-se no grau de indisponibilidade relatado pelo cliente.
3.  **Assistente de Sugestão de Respostas:** Ao abrir o chamado no painel do analista, o sistema pode expor no topo da tela um rascunho de resposta técnica preditiva gerado pelo Gemini com base no histórico de resoluções de chamados semelhantes anteriores.

---

## 🔌 Fase 3: Desacoplamento e Escalabilidade (Longo Prazo)

### 1. Separação Física do Frontend (Single Page Application)
*   **Contexto Atual:** O servidor Express serve tanto as APIs REST e canais de Server-Sent Events quanto os arquivos estáticos de visualização do frontend localizados na pasta `/dist/`.
*   **Ação Proposta:** Configurar o pipeline de compilação do frontend para gerar uma SPA pura desacoplada, hospedando os arquivos estáticos compilados em serviços dedicados de distribuição global na borda (*Static CDN Hosting* como Vercel, Netlify ou Google Cloud Storage CDN).
*   **Meta:** O Express passa a atuar de forma exclusiva como uma API REST limpa e sem estado (*Stateless API*), reduzindo o uso de banda, CPU e memória física da aplicação do servidor em contêiner.

### 2. Transição de SSE para WebSockets
*   **Contexto Atual:** O sistema utiliza Server-Sent Events (SSE) para atualização em tempo real de forma estável.
*   **Ação Proposta:** Substituir a rota `/api/events` por uma conexão bidirecional completa utilizando a biblioteca **Socket.io**.
*   **Meta:** Suportar interações ricas e interativas de digitação em tempo real (ex: sinalizar "Analista Roberta está digitando uma resposta..." na tela do cliente) e permitir comunicações ricas de múltiplos canais com menores sobrecargas de pacotes de rede.
