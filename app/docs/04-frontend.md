# 04. Engenharia de Frontend

O frontend do **Tmax Desk Enterprise** foi estruturado em um modelo híbrido focado em velocidade de renderização e simplicidade de manutenção. Ele combina uma estrutura de marcação estática completa escrita em **HTML5** (`index.html`) com uma camada altamente sofisticada de manipulação dinâmica do DOM em **TypeScript** (`src/app.ts`), estilizada por meio das classes utilitárias do **Tailwind CSS v4**.

---

## 🎨 Arquitetura Visual e Interface de Usuário

A interface é construída sobre o princípio da responsividade fluida e alto contraste visual, garantindo ergonomia para longas jornadas de trabalho de analistas de suporte.

*   **Design Atômico Pragmático:** Todos os componentes reutilizáveis, modais, cards de KPI e tabelas de exibição de dados utilizam exclusivamente os estilos utilitários do Tailwind CSS.
*   **Tema Escuro e Claro Integrado:** O sistema gerencia as variáveis de estilo (como `--bg`, `--border`, `--text`, `--blue`, `--green`) dinamicamente. A comutação de classes ou atributos de tema ocorre via função local de alternância de tema (`toggleTheme()`), gravando a preferência do usuário no `localStorage` para persistência entre sessões.
*   **Controle de Visibilidade por Classes:** Em vez de roteamento tradicional que força a recriação completa da árvore de elementos do navegador, a aplicação oculta e exibe painéis ou modais de forma extremamente veloz utilizando a atribuição de estilos CSS de exibição de tela (ex: adicionar ou remover a classe `active` ou alternar estilos de `display: none` para `display: flex`).

---

## 📁 Estrutura de Telas (`index.html`)

O arquivo `./index.html` contém todo o layout estático do sistema, dividido em containers principais de tela identificados por IDs únicos:

1.  **Tela de Carregamento Inicial (`#screen-loading`):** Exibida por padrão enquanto os recursos iniciais de rede ou verificação de autenticação de sessão estão em andamento. Contém uma animação de rotação em CSS pura.
2.  **Portal de Login do Cliente (`#screen-login`):** Tela limpa com formulário simplificado contendo campos de e-mail, senha, caixa de seleção "Lembrar de mim" e link para recuperação de credenciais.
3.  **Recuperação de Senha (`#screen-forgot`):** Interface que solicita o e-mail do usuário para geração e entrega de token de redefinição de acesso por e-mail.
4.  **Login do Analista/Agente (`#screen-admin-login`):** Portal segregado para autenticação de membros internos e administradores.
5.  **Área de Trabalho Principal do Cliente (`#screen-user-dashboard`):** Layout otimizado contendo a listagem de chamados abertos pelo cliente, botão de criação rápida de novos tickets e área de bate-papo interativa.
6.  **Painel de Controle Administrativo (`#screen-admin`):** Interface avançada para agentes e administradores. Contém menu lateral dinâmico que chaveia entre as abas operacionais do sistema:
    *   *Dashboard de Indicadores:* Gráficos e painel de cartões de KPI em tempo real.
    *   *Fila Geral de Chamados:* Grid central de triagem de incidentes com paginação ativa.
    *   *Controle de Clientes/Contatos:* Gerenciamento de acessos corporativos de clientes.
    *   *Cadastros Gerais:* Painéis integrados para controle de Agentes, Empresas, Grupos e Categorias.
    *   *Configurações do Sistema:* Configuração SMTP, Visual Branding e logs do sistema.

---

## 💾 Sincronização de Estado Unificado e Memória Local

O frontend mantém em memória um espelho completo do banco de dados relacional filtrado para o usuário corrente. Essa estrutura de dados centralizada é declarada no escopo global do arquivo `src/app.ts`:

```typescript
let DB: any = {
  contacts: [],
  agents: [],
  groups: [],
  categories: [],
  categoriesByCompany: {},
  tickets: [],
  nextId: 1,
  brand: {},
  ticketFields: []
};
```

### O Ciclo Reativo de Atualização Visual (Render Loop)

Toda vez que uma alteração é consumida, o estado em memória `DB` é atualizado e as funções parciais de renderização de interface são disparadas em cadeia para redesenhar as áreas modificadas do HTML.

```
       ┌────────────────────────────────────────────────────────┐
       │                 REQUISIÇÃO POST /api/db                │
       │     Cliente envia estado em memória atualizado         │
       └───────────────────────────┬────────────────────────────┘
                                   │ HTTPS POST
                                   ▼
       ┌────────────────────────────────────────────────────────┐
       │                PROCESSAMENTO NO BACKEND                │
       │    Funde modificações, valida regras e salva no DB     │
       └───────────────────────────┬────────────────────────────┘
                                   │ SSE Broadcast
                                   ▼
       ┌────────────────────────────────────────────────────────┐
       │                  SINALIZAÇÃO DO SSE                    │
       │     Mensagem "db_updated" distribuída aos clientes     │
       └───────────────────────────┬────────────────────────────┘
                                   │ HTTPS GET /api/db
                                   ▼
       ┌────────────────────────────────────────────────────────┐
       │                ATUALIZAÇÃO DE ESTADO LOCAL             │
       │      Cliente baixa novo snapshot e re-renderiza        │
       └────────────────────────────────────────────────────────┘
```

---

## 🛡️ Filtros de Escopo do Cliente para Usuários Especiais

A interface do frontend implementa regras estritas de renderização visual e ocultação de dados diretamente nos componentes de exibição para assegurar que agentes limitados ou contatos visualizem apenas o que lhes é permitido:

*   **Agentes de Atendimento de Escopo Limitado (Roberta e Liferson):**
    *   O painel de chamados bloqueia todos os tickets que não sejam pertencentes à empresa **Filtros Brasil**.
    *   Oculta todos os chamados que não estejam explicitamente atribuídos à própria Roberta ou ao Liferson.
    *   Não exibe em menus de cadastros ou de configuração de sistema abas corporativas ou operacionais.
*   **Contatos de Clientes Externos:**
    *   A tela inicial carrega apenas os dados dos tickets vinculados ao ID do contato logado.
    *   O seletor de categorias na abertura de chamados exibe apenas as categorias associadas no banco de dados à empresa da qual o contato faz parte.

---

## 📊 Exportação de Relatórios para Excel

O sistema integra a biblioteca **SheetJS (XLSX)** carregada de forma assíncrona via CDN na página inicial. Isso possibilita que analistas de suporte exportem relatórios gerenciais das filas de atendimento instantaneamente com apenas um clique.

### Fluxo de Geração de Planilhas
1.  O analista clica no botão "Exportar para Excel" no topo da fila de chamados.
2.  A função local captura a lista atual de chamados visíveis no grid (respeitando qualquer filtro de busca ou status ativado no momento).
3.  As propriedades de cada chamado são normalizadas em uma coleção de objetos JSON contendo cabeçalhos humanizados em português brasileiro: `ID`, `Título`, `Solicitante`, `Empresa`, `Categoria`, `Status`, `Prioridade`, `Agente Atribuído` e `Data de Criação`.
4.  A biblioteca SheetJS converte a coleção em uma planilha física estruturada em memória (`XLSX.utils.json_to_sheet`).
5.  Gera o arquivo de download no formato binário aberto (`XLSX.writeFile`) sob o nome formatado `chamados-{data-atual}.xlsx`.

---

## 📂 Implementação de Drag and Drop para Anexos

O frontend fornece uma experiência de usuário aprimorada de arrastar e soltar arquivos ao abrir novos chamados:

*   **Área de Depósito Dinâmica (`#nt-dropzone`):** Monitora eventos de arraste do navegador (`dragover`, `dragenter`, `dragleave`, `drop`).
*   **Feedback Visual Ativo:** Quando um arquivo é posicionado acima da área de depósito, a interface altera dinamicamente a borda para azul e aplica um fundo translúcido para sinalizar prontidão.
*   **Filtragem de Upload:** Ao soltar o arquivo, o script valida a extensão do arquivo e o tamanho máximo individual (20 MB), impedindo o upload de extensões bloqueadas.
*   **Pré-visualização Dinâmica:** Exibe pequenos cards ilustrativos indicando o nome do arquivo, extensão e um botão de remoção rápida antes do envio oficial para o servidor.
