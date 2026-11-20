# Cadastrar turma, UCs e novos instrutores na mesma tela

Este fluxo está no módulo **Turmas**, em **Cadastrar turma** ou **Editar turma**.
Não é necessário sair da turma nem cadastrar o instrutor antes em outro módulo.

1. Selecione o curso e preencha os dados da turma.
2. Em **Cadastrar instrutores nesta turma**, clique em **Cadastrar instrutor nesta turma**.
   Informe nome, e-mail, área de atuação e matrícula opcional. Você pode criar vários
   rascunhos e usar um mesmo novo instrutor em várias UCs.
3. Em **UCs e instrutores responsáveis**, acrescente uma UC existente do curso e escolha
   `Novo · Nome do instrutor`. Confirme a habilitação nessa UC e informe sua carga.
4. Para criar a UC também, clique em **Cadastrar nova UC sem sair da turma**, informe
   código, nome, horas/minutos e selecione o novo instrutor. Confirme sua habilitação.
5. Salve a turma. Turma, novas UCs, vínculos com o curso, instrutores e habilitações são
   gravados juntos. Cancelar descarta os rascunhos; qualquer falha reverte a operação.

Instrutores existentes habilitados continuam disponíveis. Descartar um rascunho limpa
as seleções que o utilizavam para que você escolha outro responsável. Todo novo instrutor
precisa ser utilizado em pelo menos uma UC; não se criam perfis órfãos acidentalmente.

A edição preserva as regras de histórico: uma UC com aulas não permite substituição do
instrutor por este formulário. Aulas, auditorias e registros existentes não são apagados.
O perfil acadêmico não cria login automaticamente; o administrador pode vincular uma
conta de Instrutor posteriormente. A API mantém as autorizações de coordenação/admin.

## Integração dos seis repositórios

- `senac-www-front`: formulário da turma e novos instrutores em rascunho.
- `senac-www-back`: criação atômica e proteção de vínculos/histórico.
- `senac-www-api`: validação dos novos campos e contrato OpenAPI.
- `senac-www-database`: schema preservado; sem nova migration.
- `senac-www-mobile`: contratos existentes de consulta/autenticação preservados.
- `senac-www-infra`: manifesto com revisões compatíveis, Docker e testes integrados.

Esta entrega é publicada nesses repositórios separados. A instalação usa a infraestrutura;
não é necessário atualizar nem migrar para o repositório original.

## Atualizar no Kali/Linux

Na pasta `senac-www-infra`, com alterações locais revisadas e backup operacional:

```sh
git switch main
git pull --ff-only origin main
bash scripts/bootstrap-repositorios.sh
python3 scripts/aplicar-manifesto.py
python3 scripts/aplicar-manifesto.py --apply
sudo bash scripts/install.sh --update --no-browser
sudo docker compose ps
```

O bootstrap preserva clones existentes; o manifesto seleciona as revisões compatíveis.
O instalador faz backup antes de reconstruir os serviços. Preserve o `.env`, o projeto
Compose e os volumes. Não use `down -v`.
