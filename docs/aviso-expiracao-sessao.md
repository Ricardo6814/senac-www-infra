# Aviso antes do tempo limite da sessão

A aplicação informa o encerramento da sessão nos dois minutos finais do prazo real retornado pela API (`expiresAt`). O aviso mostra uma contagem regressiva e orienta salvar as alterações. É informativo: não altera o JWT, as permissões, o cookie ou o tempo de segurança configurado no servidor. A API atual não oferece renovação; após a expiração é necessário entrar novamente.

O aviso aparece também quando um formulário está aberto numa modal, sem fechar o formulário nem deslocar seu conteúdo. Pode ser fechado para liberar espaço; se fechado antes dos 30 segundos finais, reaparece nesse último intervalo. O aviso inicial é anunciado por leitor de tela, sem anunciar cada segundo da contagem.

A contagem é calculada pelo horário absoluto de expiração, não por subtrações sucessivas. Ao voltar para uma aba suspensa, o tempo é recalculado e a autenticação verifica novamente se o prazo terminou. Não há armazenamento adicional de senhas, tokens ou dados de formulário.

## Verificação

- TypeScript e build do frontend.
- Cinco testes unitários da contagem: limite de dois minutos, offsets equivalentes, retorno de suspensão, datas inválidas e formatação.
- Chromium com sessão simulada: aviso ausente antes do limite, contagem, controles do cabeçalho utilizáveis, tema escuro, tela de 390 px, modal nativa aberta, fechamento do aviso sem fechar o formulário, retorno nos 30 segundos finais e redirecionamento no fim da sessão. O teste exige zero gravações HTTP.
- CI da infraestrutura executa o teste da contagem e do navegador junto da integração já existente. O teste usa respostas simuladas de autenticação para avançar o relógio, sem banco operacional.

O aviso não garante a gravação automática de todos os formulários: o usuário deve salvar antes do prazo. A política de rascunhos existente permanece a mesma. Esta entrega é independente da camada global de confirmação de operações ainda em desenvolvimento.

## Atualizar no Kali

Na pasta da infraestrutura da instalação atual, execute um comando por vez:

```bash
git pull --ff-only origin main
bash scripts/bootstrap-repositorios.sh
python3 scripts/aplicar-manifesto.py --apply
bash scripts/install.sh --update --no-browser
```

Pare se algum comando falhar. Preserve `.env`, senha efetiva do PostgreSQL e volumes. Depois da conclusão, recarregue a página com Ctrl+Shift+R. A publicação no GitHub não atualiza uma instalação em outra máquina automaticamente.
