# 08. Segurança e Regras de Permissão

O **Tmax Desk Enterprise** possui um motor de controle de acesso centralizado e extremamente estrito baseado no padrão **RBAC (Role-Based Access Control)**, implementado de forma isolada na classe `PermissionService` (`src/services/permission.service.ts`). Este serviço garante que todas as restrições sejam validadas consistentemente tanto no momento de exibição de dados no frontend quanto nas requisições de leitura e gravação no servidor.

---

## 👥 Perfis de Acesso e Matriz de Permissões

O sistema categoriza os usuários em quatro perfis de privilégios de acordo com seu escopo operacional:

1.  **Administrador Geral (`Role: admin`):** Acesso irrestrito a todas as tabelas, configurações, exclusões e registros de chamados de todas as empresas cadastradas.
2.  **Agente de Suporte Padrão (`Role: agent`):** Atende chamados. Seu acesso a dados é restrito a uma lista de empresas explicitamente atribuídas no seu cadastro (armazenadas na coluna `companiesPermitted`).
3.  **Agentes Especializados (Roberta / Liferson):** Possuem política de segurança própria restrita. Têm acesso restrito unicamente à empresa "Filtros Brasil" e podem interagir apenas com chamados diretamente atribuídos a eles mesmos.
4.  **Clientes / Contatos (`Type: user`):** Escopo restrito à sua própria empresa e acesso restrito a chamados de sua autoria.

### 📊 Matriz Detalhada de Permissões

| Operação / Capacidade | Administrador | Agente Padrão | Agentes Especiais (Roberta/Liferson) | Cliente / Contato |
| :--- | :---: | :---: | :---: | :---: |
| **Visualizar todos os tickets** | ✅ Sim | ❌ Não (Filtrado por empresa) | ❌ Não (Apenas Filtros Brasil + Atribuído a si) | ❌ Não (Apenas os próprios) |
| **Responder chamado** | ✅ Sim | ✅ Sim (Se for empresa permitida) | ✅ Sim (Se atribuído a si mesmo) | ✅ Sim (Apenas se for autor) |
| **Alterar status / prioridade** | ✅ Sim | ✅ Sim (Se for empresa permitida) | ✅ Sim (Se atribuído a si mesmo) | ❌ Não |
| **Excluir chamados** | ✅ Sim | ❌ Não | ❌ Não | ❌ Não |
| **Exclusão em massa (Bulk)** | ✅ Sim | ❌ Não | ❌ Não | ❌ Não |
| **Gerenciar Agentes (CRUD)** | ✅ Sim | ❌ Não | ❌ Não | ❌ Não |
| **Configurações Globais (SMTP/Marca)** | ✅ Sim | ❌ Não | ❌ Não (Blacklist ativa) | ❌ Não |
| **Visualizar contatos** | ✅ Sim | ✅ Sim (De empresas permitidas) | ❌ Não (Apenas Filtros Brasil) | ❌ Não |

---

## 🔒 Políticas de Restrição Especiais (Blacklists e Hardcoding de Segurança)

Para atender a exigências rígidas de conformidade e integridade no atendimento de clientes em produção, o `permissionService` implementa regras hardcoded estritas de blacklist e whitelist:

### 1. Política para Agentes Especializados (Roberta e Liferson)
Qualquer tentativa de requisição de sincronização ou acesso por parte das credenciais `roberta@mastersae.com.br` ou `liferson@mastersae.com.br` é interceptada pelas seguintes verificações:
*   **Restrição de Empresa:** O método `canAccessCompany` retorna `true` unicamente se o nome da empresa correspondente for idêntico a `"Filtros Brasil"` (ignorando diferenças de caixa e espaços excedentes).
*   **Restrição de Chamado:** O método `canViewTicket` valida que o ticket pertença à empresa Filtros Brasil **E** que o campo `agent` (ID do responsável técnico alocado) corresponda exatamente ao ID do próprio analista solicitante.
*   **Restrição de Configuração:** Possuem restrição de blacklist explícita que bloqueia qualquer tentativa de abertura do painel de parametrização SMTP, customização de marca ou logs, mesmo que acidentalmente recebam o privilégio de administrador nas tabelas.

```typescript
public isSpecializedAgent(email: string): boolean {
  const lowerEmail = email.toLowerCase().trim();
  return lowerEmail === 'roberta@mastersae.com.br' || lowerEmail === 'liferson@mastersae.com.br';
}
```

### 2. Validação Lógica de Leitura e Escrita
A segurança do sistema é aplicada em duas etapas para evitar que usuários maliciosos contornem as barreiras do frontend enviando requisições HTTP forjadas:

*   **Sanitização de Payload de Gravação (POST `/api/db`):** Antes de acionar a persistência, o backend inspeciona as tabelas contidas no payload. Caso o remetente não seja um Administrador Geral, o backend remove sumariamente todas as tabelas de parametrização e administrativas do objeto (como `agents`, `companies`, `brand`, `ticketFields`), preservando as tabelas estruturais de segurança contra overwrites ou exclusões acidentais.
*   **Filtro Dinâmico de Download (GET `/api/db`):** O banco de dados compila o estado, mas o Express executa um filtro em lote sobre os registros de `tickets` e `contacts` antes de trafegar a resposta para o navegador, devolvendo apenas as linhas condizentes com o escopo do usuário.
