# Changelog

Todas as alterações notáveis neste projeto serão documentadas neste arquivo.

## [1.3.0] - 2026-07-02

### Adicionado / Melhorado (Infraestrutura de Deploy Seguro)
- **Sistema de Atualização Incremental e Seguro**: Garantia de que atualizações executadas via `./update.sh` preservam 100% dos dados já existentes em produção (usuários, agentes, chamados, respostas, configurações, anexos).
- **Versionamento de Migrations com Drizzle**: Integração com o Drizzle Migrator para aplicar apenas as alterações de estrutura incrementais no PostgreSQL (novas tabelas, novas colunas, constraints e índices) sem recriar ou limpar o banco de dados.
- **Seeding Inteligente e Idempotente**: Redesenho do processo de carga inicial de sementes (`seed.ts`) para verificar a existência de cada registro individualmente (usuários, grupos, categorias, configurações, empresas, etc.) antes da inserção, evitando duplicações ou sobrescritas destrutivas em produção.
- **Validação de Raiz no update.sh**: Adicionada verificação rigorosa de diretório de execução baseada na presença de `package.json` para evitar execuções acidentais em caminhos incorretos.

## [1.2.0] - 2026-07-02

### Adicionado
- Botão **"Apagar Selecionados"** na tela de Cadastro de Clientes / Usuários, permitindo a exclusão definitiva em massa de múltiplos usuários no banco de dados.
- Janela de confirmação detalhada para exclusão em massa exibindo o número exato de usuários a serem removidos.
- Sistema de **Paginação da Lista de Usuários** exibindo 100 usuários por página para otimização de performance.
- Controles de paginação interativos no rodapé da tabela ("Anterior", "Próxima", página atual e total de páginas).
- Indicador descritivo de registros exibidos, ex: "Exibindo X a Y de Z usuários".

### Melhorias / Correções
- Preservação do estado de seleção de usuários (checkboxes) entre navegações de páginas e filtragem por empresa.
- Validação de privilégios onde apenas administradores podem visualizar e executar a funcionalidade de exclusão em massa de usuários.

## [1.1.0] - 2026-07-02

### Adicionado
- Script oficial de atualização segura do servidor `update.sh` com suporte a backups automáticos do `.env` e validação de serviço systemd.
- Documentação no `README.md` detalhando o processo de atualização e uso do script.

### Segurança / Infraestrutura
- Configuração de proteção do arquivo `.env` no `.gitignore` para garantir que as credenciais do ambiente de produção permaneçam seguras e nunca sejam sobrescritas ou versionadas.
