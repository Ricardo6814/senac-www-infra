# Paleta institucional do SENAC WWW

A interface existente mantém sua organização, logo, navegação e funcionalidades. A paleta foi aplicada ao frontend nos temas claro e escuro e ao aplicativo nativo em seu tema claro existente.

| Cor | Uso |
| --- | --- |
| `#002D72` azul-marinho | Navegação, títulos, textos e contraste das ações |
| `#FF7F00` laranja | Ações principais e indicadores de seleção |
| `#F9A800` dourado | Destaques, foco no tema escuro e alertas |
| `#C5DCF8` azul-claro | Seleções, superfícies de apoio e destaque no tema escuro |

As cores semânticas de erro e sucesso permanecem distintas. Textos pequenos sobre laranja, dourado e azul-claro usam azul-marinho; as relações de contraste são respectivamente 5,12:1, 6,57:1 e 9,25:1. O calendário calcula o texto conforme a cor do evento.

Os tokens web ficam em `frontend/src/styles/theme.css`, as aplicações visuais em `brand.css`, e os tokens nativos em `mobile/src/palette.ts`. O aplicativo não recebeu um novo modo escuro nesta alteração.

## Prévia real do início

Capturas da interface executada com conta de coordenação e dados acadêmicos fictícios em banco isolado. Não representam dados de produção.

### Tema claro

![Início no tema claro](assets/paleta-inicio-claro.png)

### Tema escuro

![Início no tema escuro](assets/paleta-inicio-escuro.png)

## Verificação

O teste `node frontend/tests/palette.cjs` valida cores computadas, contraste de botões, calendário e modal, persistência do tema e ausência de overflow nas larguras 1440, 1024, 768, 390 e 320 pixels. Os testes usam API e PostgreSQL reais em banco temporário. A validação nativa inclui TypeScript e exportação Android/iOS; não substitui a revisão visual em aparelho físico.
