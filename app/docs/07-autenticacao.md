# 07. Autenticação e Sessões

O sistema de segurança e identificação do **Tmax Desk Enterprise** possui mecanismos adaptados para operação corporativa estável, suportando tanto o padrão moderno de hashes criptografados em **BCrypt** quanto a integridade do banco de dados de clientes legados.

---

## 🔑 Mecanismo de Login e Criptografia

A autenticação ocorre por duas vias segregadas de processamento lógico dependendo da origem da requisição:

```
                          ┌────────────────────────┐
                          │   Tentativa de Login   │
                          └───────────┬────────────┘
                                      │
                   ┌──────────────────┴──────────────────┐
                   ▼                                     ▼
         [ Cliente / Contato ]                 [ Agente / Analista ]
        POST /api/auth/login               POST /api/auth/admin-login
                   │                                     │
         ┌─────────┴─────────┐                 ┌─────────┴─────────┐
         ▼                   ▼                 ▼                   ▼
     Verificação         Comparação        Verificação         Criptografia
    Legada (Texto)      Moderna (Bcrypt)  Legada (Texto)      Moderna (Bcrypt)
```

### 1. Autenticação de Analistas (`agents`)
Para proteger o acesso ao painel de analistas de suporte, as senhas dos agentes são processadas utilizando a função criptográfica de via única **BCrypt** (`bcrypt` no Node.js):
*   **Armazenamento:** Nenhuma senha de agente é armazenada em texto claro no banco de dados.
*   **Salt Rounds:** O sistema adota o padrão de custo de processamento de **10 rounds**, equilibrando o tempo de processamento do servidor e a resistência a ataques de força bruta.
*   **Comparação Segura:** O endpoint `adminLogin` verifica se a senha recebida confere com o hash armazenado por meio do método de verificação seguro `bcrypt.compareSync()`.

### 2. Autenticação de Clientes (`contacts`)
Para manter a compatibilidade total com o banco de dados e evitar o bloqueio de acessos de clientes reais cadastrados antes do processo de evolução tecnológica, a validação de clientes possui um tratamento adaptativo:
*   **Validação Legada:** O sistema realiza uma correspondência de string direta entre a senha enviada e a coluna `pass` da tabela `contacts` caso a senha armazenada ainda não possua o formato de assinatura do BCrypt (que tipicamente começa com o prefixo `$2b$`).
*   **Atualização Gradual de Criptografia (Mecanismo Retrocompatível):** Na medida em que contatos realizam novos logins bem-sucedidos ou modificam suas senhas por meio da interface "Alterar Senha", a aplicação intercepta o fluxo e salva de forma automática a nova senha convertida em hash BCrypt, garantindo evolução de segurança gradual com risco zero de indisponibilidade ou perda de acesso.

---

## 🍪 Gerenciamento de Sessões

As sessões de usuários são gerenciadas no backend utilizando o middleware padrão de mercado **express-session**:

*   **Persistência em Banco de Dados (`connect-pg-simple`):** Para suportar cenários de escalabilidade horizontal e balanceamento de carga de microsserviços onde o servidor pode sofrer reinicializações, as sessões ativas são persistidas fisicamente no banco de dados PostgreSQL utilizando o adaptador `connect-pg-simple` apontando para a tabela de controle de sessões.
*   **Isolamento e Segurança de Cookies:** Os cookies de sessão gerados utilizam parâmetros estritos:
    *   `httpOnly: true`: Bloqueia o acesso ao identificador de sessão através de scripts maliciosos no cliente (XSS).
    *   `secure: true`: Garante que o cookie seja trafegado exclusivamente sobre conexões criptografadas em HTTPS (ativado automaticamente em ambiente de produção).
    *   `sameSite: 'lax'`: Mitiga riscos de vulnerabilidades de falsificação de requisições entre sites (CSRF).
*   **Fallback em Memória:** Caso a conexão com a tabela física do PostgreSQL falhe temporariamente por problemas de rede, o servidor Express herda e inicializa de forma automática uma pilha de persistência de sessões fallback em memória local, mantendo a plataforma operacional para os analistas sem interrupções de serviço.

---

## 🔐 Fluxo de Redefinição de Senha (Password Reset Token)

Quando um usuário esquece sua senha de acesso, ele pode acionar a rotina de redefinição:

1.  O usuário digita seu e-mail cadastrado no formulário de recuperação.
2.  O backend gera um token criptográfico único (UUID) e grava um registro correspondente na tabela de tokens de recuperação do banco de dados, configurando um tempo de expiração restrito a **1 hora**.
3.  O `emailService` é acionado para construir um e-mail estruturado contendo o link físico de redefinição parametrizado com o token gerado.
4.  Ao clicar no link, o cliente é direcionado a uma tela especial que valida o token no banco de dados. Caso o token esteja ativo e dentro do limite de validade, permite que o usuário grave uma nova senha (criptografada em BCrypt) e inutiliza o token correspondente imediatamente.
