# Autenticação e permissões
## Sessão
Argon2id armazena hash, nunca senha em texto. JWT valida HS256, emissor senac-www, audiência senac-www-web, subject UUID, expiração e versão de token. Padrão: 30 minutos; SESSION_TTL_SECONDS permite 60–28800 segundos. Cookie senac_session é HttpOnly, SameSite Strict, path /api; Secure é controlado por SESSION_COOKIE_SECURE. Não existe token no localStorage/sessionStorage nem no JSON de login.

Toda requisição autenticada consulta usuário ativo, perfil atual e tokenVersion. Logout incrementa atomicamente a versão e remove cookie, revogando todos os acessos anteriores da conta. Alterações de senha/perfil/ativação fazem o mesmo. Nome pode ser atualizado sem revogação. Frontend consulta /me periodicamente e encerra estado local ao expirar/receber401. Logout só informa sucesso após confirmação do backend.

## Perfis
Administrador gerencia contas e consulta ambiente. Coordenador/Instrutor acessam sua sessão, mas recebem403 ao tentar administrar contas, inclusive via HTTP direto. O guard backend assertClassManagement já valida coordenador por class_coordinators; é aplicado às rotas de turmas; listagens também filtram o escopo. Instrutor não recebe acesso administrativo mesmo se houver vínculo indevido nessa tabela.

Cadastros acadêmicos já usam autorização por perfil e escopo. Calendário e demais módulos ainda não existem. Não é possível conceder acesso real ao calendário nesta versão.

## Administração
Usuários: criar conta com nome/e-mail/perfil/senha inicial14–128 caracteres, editar nome/perfil/status e redefinir senha opcionalmente. E-mail permanece fixo. Não se pode rebaixar/desativar a própria conta. Alterações administrativas são serializadas por advisory lock PostgreSQL; linha do ator fica bloqueada e versão é revalidada antes da escrita, preservando o administrador ativo.

Não há exclusão física ou recuperação pública de senha. Outro administrador pode redefinir a senha; caso todas as credenciais administrativas sejam perdidas, a TI deverá seguir procedimento controlado de recuperação, sem presumir que reexecutar seed altera a conta existente.

## Auditoria
AUTH_LOGIN, AUTH_LOGIN_FAILED, AUTH_LOGOUT, USER_CREATED e USER_UPDATED são persistidos em audit_logs. Falhas não registram senha, hash ou JWT. Logs HTTP ocultam cookies e Authorization. Escritas de usuário incluem ator/entidade e mudança de perfil/estado, sem valor de senha. Triggers existentes impedem UPDATE/DELETE de auditoria.

## Implantação
Seed cria dados fictícios e uma conta administrativa apenas se inexistente. Não há credencial padrão. Definir SEED_ADMIN_EMAIL e SEED_ADMIN_PASSWORD por .env local protegido. Antes de uso real: HTTPS confiável e Secure=true, credencial PostgreSQL de runtime com menor privilégio, política correta de proxy/IP e testes na LAN. O modo HTTP é inicial de instalação, não representa autenticação protegida de interceptação na rede.

## Vínculos acadêmicos
Administrador pode vincular conta INSTRUCTOR ativa a um instrutor e contas COORDINATOR ativas às turmas. Uma conta só pode pertencer a um cadastro de instrutor. Trocar o perfil de conta vinculada é bloqueado até remover o vínculo correspondente. Desativar conta não apaga seus vínculos. A edição de turma preserva coordenadores já vinculados que foram desativados; novas inclusões exigem conta ativa.

Cadastros e administração de contas compartilham ordem de locks PostgreSQL. Escritas acadêmicas adquirem locks transacionais, revalidam o ator e persistem auditoria junto dos vínculos; a validação definitiva não depende da UI.
