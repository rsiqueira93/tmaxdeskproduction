# Notas de Migração e Segurança — Tmax Desk Enterprise

Este documento contém orientações críticas sobre ações manuais necessárias no servidor de produção do Tmax Desk Enterprise após a aplicação da atualização de segurança da Fase 1.

## ⚠️ Ação Crítica 1 — Rotação de Segredos e Chaves expostas

Como achado crítico da auditoria, as credenciais e chaves do ambiente de produção estavam expostas anteriormente em arquivos temporários e relatórios. Você **deve rotacionar manualmente** no servidor:
1. **Senhas do Banco de Dados PostgreSQL** (usuário padrão e usuário admin).
2. **Credenciais SMTP** de envio de e-mails.
3. **Chave de API do Gemini** (`GEMINI_API_KEY`).

*Atenção: A troca dessas senhas deve ser realizada diretamente no provedor (GCP Cloud SQL, serviço de e-mail) e atualizada no arquivo `.env` do servidor. Nunca coloque as novas credenciais em texto puro em scripts de repositório git.*

---

## 🔑 Ação Crítica 2 — Migração Única de Senhas para Hash (Bcrypt)

Como parte da **Correção 2 (Hash de Senhas)**, adicionamos a coluna `pass_hash` de forma aditiva. Para migrar todos os usuários existentes de texto puro para Bcrypt de forma segura, execute o seguinte comando **uma única vez** no terminal do servidor:

```bash
npm run migrate-passwords
```

### Detalhes técnicos do plano de retrocompatibilidade:
- Este script converterá as senhas em texto puro de `contacts.pass` e `agents.pass` em hashes Bcrypt seguros (com salt cost 12), salvando-os na coluna `pass_hash`.
- As colunas de senhas em texto puro (`pass`) **NÃO** serão removidas neste momento para manter 100% de retrocompatibilidade e evitar quebras de acesso.
- Caso o script de migração não seja executado ou algum usuário tente fazer login antes de ser migrado, o servidor aplicará um mecanismo de **"Lazy Migration"**: comparará o texto puro e, se for válido, criará o hash em tempo de execução e atualizará o banco de dados de forma transparente, sem interromper o serviço.

---

## 📦 Backups e Atualizações de Sistema

### Script de Backup Seguro (`backup.sh`)
O novo script `./backup.sh` foi implementado para gerar backups compactados no servidor. Ele foi higienizado e **exclui automaticamente** qualquer arquivo `.env`, `.env.backup` ou arquivos contendo chaves, evitando vazamento acidental de credenciais de produção.
Para rodar:
```bash
./backup.sh
```

### Script de Atualização (`update.sh`)
O script `./update.sh` foi mantido para puxar o código do repositório, instalar dependências, rodar as migrations do Drizzle de forma aditiva e reiniciar o serviço de forma automática.
Para rodar:
```bash
./update.sh
```
