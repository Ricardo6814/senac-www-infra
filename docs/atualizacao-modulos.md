# Atualizar a correção de carga horária nos seis repositórios

A correção publicada no monorepositório senac-www (PR #4, merge 26fb365d558522972807d898c7fc5069924dc8e8) foi portada aos módulos separados. Os imports, pacotes, Docker e pastas existentes foram preservados.

| Repositório | Conteúdo desta atualização |
| --- | --- |
| senac-www-front | Preenchimento da carga da UC ao selecionar; botões Editar/Excluir/Ver aulas; formulário de horas/minutos e recuperação da equivalência ausente |
| senac-www-api | PATCH/DELETE /workload/{id}, validação, Swagger |
| senac-www-back | Autorização por turma, limites, concorrência, auditoria e exclusão apenas sem aulas |
| senac-www-infra | Testes, manuais e evidências da correção |
| senac-www-database | Schema/migrations conferidos e compatíveis; nenhuma migration nova |
| senac-www-mobile | Cliente/contratos conferidos e compatíveis; edição disponível no sistema web pelo botão Abrir sistema completo |

## Atualizar uma instalação já clonada

Execute a partir da raiz de senac-www-infra. Guarde alterações locais antes. Os comandos --ff-only recusam divergência; não use reset --hard ou exclusão de pastas para resolver. O bootstrap clona módulos ausentes, mas não atualiza os que já existem.

```powershell
git pull --ff-only
git -C api pull --ff-only
git -C backend pull --ff-only
git -C frontend pull --ff-only
git -C database pull --ff-only
git -C mobile pull --ff-only
```

Confira que todos os comandos terminaram com sucesso. Não reconstrua com apenas um dos módulos atualizado. A atualização deve ser feita com todos os clones na branch main; confira com git branch --show-current em cada pasta.

No Windows, após atualizar os seis clones:

```powershell
.\atualizar-windows.cmd
```

No Linux:

```bash
bash scripts/install.sh --update --no-browser
```

Os instaladores fazem backup antes de reconstruir os serviços. Preserve .env, volumes e o nome do projeto Compose. Não execute docker compose down -v. Clonar código não migra registros do PostgreSQL.

## Usar

Em Carga horária, selecione a turma e use Editar para corrigir vínculos antigos de 1 h, informando horas e minutos. Não existe correção automática em massa. Novas seleções de UC carregam a carga do cadastro. Se a própria UC tiver carga errada, corrija-a antes no cadastro de UCs.

Excluir exige confirmação e só remove vínculos sem nenhuma aula, inclusive cancelada. A UC, o curso, a turma e os demais vínculos permanecem. Use Ver aulas para revisar lançamentos no calendário filtrado. Administração e coordenação autorizada podem escrever; instrutores apenas consultam.

Regras completas em [workload-edit.md](workload-edit.md). Testes centralizados em tests/; nenhuma senha, arquivo .env ou dado real de banco é distribuído com esta atualização.

## Validação integrada

Snapshots dos seis repositórios foram montados no layout acima e validados em conjunto: TypeScript, build, 162 testes unitários, 78 integrações direcionadas, 30 cenários de navegador sem erros de página, TypeScript mobile e configuração Compose. As dependências instaladas do ambiente foram reutilizadas. Não houve deploy no servidor real nem novo instalador nativo; código do mobile e schema do banco permanecem compatíveis. [Evidência e commits dos módulos](evidence/completion/multirepo-workload-validation.json).
