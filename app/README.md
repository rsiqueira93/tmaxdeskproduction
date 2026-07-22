# Tmax Desk Enterprise

Sistema completo de Service Desk desenvolvido em React + Express + PostgreSQL + Drizzle ORM.

## 📖 Documentação Técnica Oficial

Toda a documentação técnica oficial, resultado de uma profunda engenharia reversa do sistema em produção, está disponível de forma organizada no diretório `/docs`:

*   **[Página Inicial da Documentação](/docs/README.md)** - Ponto de partida com índice navegável.
*   **[Sumário de Tópicos](/docs/SUMMARY.md)** - Índice hierárquico estruturado da documentação.

A documentação cobre 14 seções detalhadas que descrevem a Visão Geral do Sistema, a Arquitetura Multi-Camadas (N-Tier), os fluxos de Sincronização em Tempo Real (State Sync), a Engenharia de Backend, a Engenharia de Frontend, os Esquemas do Banco de Dados Relacional, as APIs e Endpoints, o Controle de Acesso Baseado em Perfis (RBAC), os Ciclos de Vida do Chamado, as Configurações de SMTP/Marca, e o Guia Completo de DevOps/Deploy.

---

## Atualização do Servidor

Para atualizar o sistema com segurança e de forma padronizada, execute o script de atualização oficial:

```bash
sudo ./update.sh
```

ou se preferir utilizar o caminho absoluto:

```bash
sudo /opt/TmaxDeskEnterprise/update.sh
```

O script executa automaticamente as seguintes etapas:
- **Backup do .env**: Cria uma cópia de segurança do arquivo `.env` atual (`.env.backup`) para evitar perdas de configurações.
- **Git pull**: Atualiza os arquivos do repositório para a versão mais recente.
- **Instalação**: Executa `npm install` para atualizar pacotes e dependências.
- **Migrate**: Roda `npm run migrate` para aplicar as novas migrations ao banco de dados PostgreSQL utilizando o Drizzle ORM.
- **Seed**: Roda `npm run seed` para atualizar os dados padrão necessários no banco de dados.
- **Build**: Compila os arquivos do frontend e backend (`npm run build`).
- **Restart**: Reinicia o serviço `tmaxdesk` no systemd (`sudo systemctl restart tmaxdesk`).
- **Validação**: Exibe o status atual do serviço para confirmar que ele iniciou com sucesso.
