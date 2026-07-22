# Documentação Técnica Oficial: Tmax Desk Enterprise

Bem-vindo à documentação oficial de engenharia reversa e arquitetura do sistema **Tmax Desk Enterprise**, um portal corporativo de chamados (Help Desk / Service Desk) robusto, escalável e de alto desempenho projetado para operar em ambientes de produção.

Esta documentação foi elaborada com o objetivo de fornecer uma análise profunda, clara e sem ambiguidades sobre o ecossistema técnico da plataforma, capacitando engenheiros de software, administradores de sistemas e novos desenvolvedores a compreenderem, operarem e evoluírem o produto com total segurança e conformidade arquitetural.

---

## 🗺️ Mapa de Navegação da Documentação

A documentação está modularizada em seções lógicas numeradas para facilitar o consumo de acordo com a área de interesse:

```
/docs
├── README.md                      # Esta página inicial (Sumário e Guia do Usuário)
├── SUMMARY.md                     # Índice hierárquico estruturado para documentadores
├── 01-visao-geral.md              # Apresentação do sistema, objetivos de negócio e escopo
├── 02-arquitetura.md              # Visão geral de alto nível, padrões de projeto e fluxos de dados
├── 03-backend.md                  # Camada de servidor, serviços, controladores e processamento
├── 04-frontend.md                 # Interface de usuário, estrutura estática e comportamento dinâmico
├── 05-banco-de-dados.md           # Modelo relacional, esquemas Drizzle ORM e integridade referencial
├── 06-api.md                      # Especificação completa de endpoints HTTP, payloads e SSE
├── 07-autenticacao.md             # Mecanismos de login, criptografia de senhas e sessões
├── 08-permissoes.md               # Modelo de Controle de Acesso (RBAC) e regras corporativas
├── 09-fluxo-chamados.md           # Ciclo de vida de tickets, transições de status e notificações
├── 10-configuracoes.md            # Parametrizações do sistema (SMTP, Marca, Filtros)
├── 11-deploy.md                   # Requisitos de infraestrutura, containerização e scripts de DevOps
├── 12-seguranca.md                # Práticas de proteção, prevenção de injeção e isolamento de dados
├── 13-integracoes.md              # Canais de comunicação externa (e-mail, Teams, WhatsApp)
└── 14-roadmap.md                  # Próximos passos e plano de evolução arquitetural
```

### 🔗 Atalhos Rápidos por Perfil de Leitura

*   **Se você é um Desenvolvedor Backend:**
    *   Veja a [Arquitetura Geral](02-arquitetura.md) para compreender as camadas.
    *   Explore a [Estrutura do Servidor](03-backend.md) e a [Modelagem do Banco de Dados](05-banco-de-dados.md).
    *   Consulte os [Endpoints da API](06-api.md) para integração.
*   **Se você é um Desenvolvedor Frontend:**
    *   Leia o guia do [Frontend e Interface](04-frontend.md).
    *   Compreenda o fluxo de [Sincronização de Estado](04-frontend.md#sincronização-de-estado-unificado).
*   **Se você é um Engenheiro DevOps:**
    *   Configure e publique o sistema seguindo o [Manual de Deploy](11-deploy.md).
    *   Analise as [Defesas e Segurança](12-seguranca.md).
*   **Se você é Product Owner / Stakeholder:**
    *   Entenda a [Visão Geral de Negócio](01-visao-geral.md).
    *   Acompanhe o [Fluxo Operacional de Chamados](09-fluxo-chamados.md) e o [Roadmap Técnico](14-roadmap.md).

---

## 🏛️ Filosofia de Design e Engenharia

O **Tmax Desk Enterprise** foi estruturado em torno do princípio da **Confiabilidade e Desempenho em Tempo Real**. Seus fundamentos técnicos baseiam-se em:

1.  **Isolamento Absoluto de Camadas (N-Tier Architecture):** Clara divisão entre Interface, Controladores, Serviços de Negócio e Repositórios de Dados.
2.  **Sincronização Unificada de Estado:** O backend expõe um fluxo altamente robusto de consolidação de dados através de um snapshot unificado, diminuindo a complexidade de requisições individuais no frontend.
3.  **Comunicação Bidirecional por Server-Sent Events (SSE):** Garante atualizações em tempo real no painel administrativo de analistas, sem a sobrecarga de polling constante ou o peso operacional de WebSockets complexos.
4.  **Isolamento Dinâmico de Empresas (Data Privacy):** Segurança lógica integrada que filtra registros em tempo de execução com base no escopo e permissões do usuário autenticado.

---

Para iniciar a exploração, clique em qualquer um dos links acima ou prossiga na sequência numérica para uma leitura linear completa do sistema.
