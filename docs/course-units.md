# UCs no cadastro de curso e organização por curso — v0.9.2

## Cadastrar sem sair do curso

Em **Cursos → Cadastrar curso** ou **Editar**, preencha os dados do curso e use:

- **Vincular UC existente** para selecionar uma UC já cadastrada e informar a ordem.
- **Cadastrar nova UC** para preencher código, nome, carga em horas-relógio, ordem e descrição opcional diretamente no formulário do curso. Pode adicionar várias.
- **Descartar nova UC** para remover um rascunho antes de salvar.

A ordem precisa ser única entre UCs existentes e novas. O limite combinado é 100 UCs por curso. A soma das cargas deve caber na carga total do curso; a tela mostra a carga vinculada. São usadas horas de relógio de 60 minutos, com duração equivalente a minutos inteiros.

As novas UCs são cadastradas e vinculadas somente ao salvar o curso. **Cancelar** descarta os rascunhos sem criar registros no banco. Uma falha de código duplicado, carga, vínculo ou curso reverte toda a transação, inclusive novas UCs e auditorias. Não é feito salvamento automático de UC separado do curso.

UCs novas são criadas ativas. UCs existentes podem ser compartilhadas por vários cursos sem duplicar seu cadastro; alterações de uma UC compartilhada continuam sujeitas às validações de carga dos cursos e das turmas. A edição do curso não permite remover uma UC já utilizada por turma do curso.

## Consultar por curso

Em **Unidades curriculares**, a tabela agrupa as UCs pelo curso e mostra a ordem naquele curso. O filtro **Curso** permite escolher um curso específico, **Todos os cursos** ou **UCs sem curso**. Pesquisa e status são combinados com o filtro.

Os grupos são apresentados para os cadastros da página atual. Uma UC compartilhada aparece nos respectivos grupos; o total e a paginação contam cadastros únicos. Nenhum vínculo anterior foi removido ou migrado.

Os vínculos são gerenciados na edição do curso. Cadastrar uma UC isoladamente continua permitido; ela aparece em **UCs sem curso** até ser vinculada.

## Senha no login

O ícone ao lado da senha alterna entre **Mostrar senha** e **Ocultar senha**, sem enviar o formulário ou alterar o valor. Pode ser operado pelo teclado; informa o estado com `aria-pressed`. O campo começa oculto e volta a ficar oculto quando o login é enviado.

## API

`POST /courses` e `PATCH /courses/:id` aceitam, além de `units` para vínculos existentes:

```json
{
  "newUnits": [
    {
      "code": "UC-REDES",
      "name": "Redes de computadores",
      "workloadMinutes": 3600,
      "executionOrder": 1,
      "description": null
    }
  ]
}
```

No PATCH, omitir `units` preserva os vínculos existentes e acrescenta as novas UCs. Enviar `units` substitui explicitamente a composição existente, sob as proteções de uso. Novas UCs são auditadas individualmente; o curso também é auditado na mesma transação.

`GET /curricular-units?courseId=UUID` filtra pelo curso. `courseId=unlinked` retorna UCs sem curso. A listagem/detalhe incluem `courses` com `courseId`, `executionOrder` e identificação do curso. Permanecem autenticação e permissões administrativas/coordenação existentes.

Sem migration nova. Para atualizar a instalação padrão, conferir backup, executar `git pull --ff-only` e `docker compose up -d --build api frontend`. No perfil HTTPS, preservar os mesmos arquivos Compose usados na instalação. O `.env` e as credenciais não são alterados pela atualização.
