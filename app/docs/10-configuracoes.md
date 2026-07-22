# 10. Painel de Configurações Administrativas

O **Tmax Desk Enterprise** possui uma área centralizada de parametrização avançada, acessível exclusivamente por usuários com privilégios de Administrador Geral. Este painel permite que as regras operacionais, canais de comunicação e identidade visual do portal sejam modificados dinamicamente em tempo de execução, sem a necessidade de reimplantação de código ou reinicialização do servidor.

---

## 📧 Parametrização do Servidor de E-mail (SMTP)

A entrega confiável de mensagens eletrônicas de suporte baseia-se em um mecanismo configurável suportado pela biblioteca **Nodemailer**:

*   **Servidor SMTP Customizado:** O administrador pode inserir as credenciais do servidor de e-mail corporativo da empresa:
    *   *Servidor (Host):* Endereço IP ou hostname do servidor SMTP (ex: `smtp.tmax.com.br`).
    *   *Porta:* Porta padrão de entrega (normalmente `587` para TLS ou `465` para SSL).
    *   *Segurança (SSL/TLS):* Opção para ativar ou desativar conexões criptografadas de segurança de transporte.
    *   *Autenticação:* Usuário de entrega (e-mail remetente) e senha associada.
*   **Modo Simulação (Ethereal Fallback):** Caso nenhuma configuração de SMTP corporativa seja fornecida ou a validação de entrega falhe, o backend inicializa um transporte fallback conectando-se automaticamente à API de testes do **Ethereal Email**. O sistema cria uma conta de teste dinâmica em tempo de execução e gera links de visualização de e-mails diretamente no terminal do servidor, ideal para depuração e testes de fluxo sem poluir caixas de e-mail de produção.

---

## 🎨 Identidade Visual Customizada (Custom Branding)

O portal de chamados apoia a personalização de marca (*White-Labeling* lúdico) para adequação visual a parcerias corporativas. As configurações modificam as visualizações em tempo real e são gravadas na tabela `brand` do banco de dados relacional:

*   **Nome do Portal:** Altera dinamicamente os títulos de página, cabeçalhos de e-mail e assinaturas automáticas de atendimento.
*   **Logotipo Customizado:** Aceita o carregamento de imagens de marca em formatos de arquivo de imagem comuns ou em codificação de texto Base64, substituindo o logotipo laranja padrão da Tmax no cabeçalho das telas de login e dashboards.
*   **Cor de Destaque Primária:** Permite selecionar cores de identidade (Hexadecimal CSS) para estilização de botões, barras de navegação superiores, realce de links e foco em formulários.

---

## 🔔 Regras Globais de Notificações

Os administradores gerenciam quais ações operacionais disparam comunicações externas. As caixas de seleção gravam configurações lógicas que habilitam ou silenciam disparadores específicos:

*   **Notificação de Abertura (`evtCreated`):** Ativa ou desativa e-mails automáticos ao criar novos tickets.
*   **Notificação de Resposta (`evtReply`):** Controla o envio de atualizações ao cliente quando um analista responde a um chamado técnico.
*   **Notificação de Resolução (`evtClosed`):** Configura o despacho de comunicados de encerramento do chamado de suporte.
*   **Personalização de Assunto e Corpo:** Permite reescrever os textos padrão de assunto e corpo de e-mail de cada gatilho de notificação, suportando a injeção dinâmica de variáveis em tempo de execução.

---

## 🎫 Campos Personalizados de Formulário (Custom Fields)

Para garantir flexibilidade na coleta de informações de abertura de chamados, o painel de configurações permite habilitar e tornar obrigatórios campos adicionais de formulário:

*   **Campos de Suporte Disponíveis:**
    *   *Número de Série / Patrimônio:* Coleta dados físicos do dispositivo com defeito.
    *   *Departamento / Setor:* Identifica a área organizacional do solicitante.
    *   *Contato Secundário:* Permite a inserção de telefone alternativo para contato emergencial.
*   **Regras de Validação:** Cada campo adicional pode ser configurado de forma independente para ser **Inativo** (não exibido), **Opcional** (exibido, mas sem preenchimento obrigatório) ou **Obrigatório** (bloqueia o envio do chamado caso esteja em branco).
