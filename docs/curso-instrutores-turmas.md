# Curso, UCs, instrutores e turmas na mesma tela

Em **Cursos → Cadastrar curso**, preencha os dados do curso e acrescente UCs
existentes ou novas. Em **Instrutores e turmas deste curso**, abra as seções:

1. **Instrutores do curso**: cadastre um novo instrutor ou selecione um existente;
   marque as UCs desse curso para as quais ele está habilitado e confirme a habilitação.
2. **Turmas do curso**: acrescente quantas turmas forem necessárias, com matrícula/código
   distinto. O nome pode ser igual (ex.: Técnico de Informática). Cada turma tem suas
   datas, dias, turno, horários e sala opcionais próprios.
3. Em cada turma, vincule as UCs aos responsáveis selecionados no curso ou deixe os
   vínculos para definir depois. A carga inicial é a carga completa da UC.
4. Salve o curso. Cancelar descarta os rascunhos. Qualquer falha reverte curso, novas
   UCs, novos instrutores, habilitações, turmas e auditorias desta operação.

É possível acrescentar novas turmas pela edição do curso. A seção **já vinculados**
mostra os instrutores habilitados nas UCs e as turmas do curso que o usuário pode
consultar. As turmas anteriores não são substituídas. Edite seus dados no módulo Turmas.

No cadastro/edição de **Instrutores**, as **UCs habilitadas por curso** aparecem em
grupos recolhidos. Abra um curso ou busque pelo nome do curso/UC. As seleções de outros
grupos permanecem salvas no formulário. UCs sem vínculo ficam em um grupo separado.
UC compartilhada entre cursos corresponde à mesma habilitação e não é duplicada.

## Regras e compatibilidade

- Cadastro de instrutor não cria uma conta de acesso. O administrador pode vincular
  uma conta posteriormente no cadastro de Instrutores.
- As habilitações anteriores do instrutor existente são preservadas ao acrescentar
  UCs pelo curso. Remover habilitações continua sujeito às regras de turmas existentes.
- Coordenador recebe escopo nas turmas novas automaticamente. O formulário não permite
  atribuir contas nem coordenadores além das permissões existentes.
- Cada operação permite até 20 instrutores, 20 turmas e 100 UCs do curso. É possível
  acrescentar mais turmas em operações seguintes. Tempo transacional: 60 segundos.
- Horários da turma são disponibilidade, não aulas reservadas. A geração/alocação de
  aulas mantém as verificações de conflito de sala, instrutor e turma.
- Sem nova migration: reaproveita curso–UC, habilitação do instrutor e turma–curso.
- POST `/api/v1/courses` e PATCH `/api/v1/courses/:id` aceitam `setup` opcional. Os
  contratos antigos continuam válidos. `unitOrders` referencia `executionOrder` das
  UCs; os vínculos das turmas usam `unitOrder` e `instructorKey`. As referências são
  validadas contra a composição salva, no servidor, antes da confirmação.
