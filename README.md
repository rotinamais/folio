# Fólio · Leitura & Estudo

App web instalável (PWA) para Android e iPhone. Sem build: é só hospedar os arquivos (GitHub Pages).

- **Biblioteca**: lê PDF e EPUB. Modo *Leitura* (texto reorganizado: 4 fontes, tamanho, espaçamento, tema claro/sépia/escuro) e modo *Original* (página como está, para tabelas e escaneados). Os arquivos ficam só no aparelho (IndexedDB).
- **Estudos**: módulos ilustrados (texto, tópicos, tabelas, fluxogramas Mermaid, figuras SVG) com questionário de 10 perguntas.

## Publicar no GitHub Pages
Settings → Pages → Branch `main` / pasta `/ (root)`. O link fica `https://<usuario>.github.io/<repo>/`. No celular: abrir o link → "Adicionar à tela inicial".

## Abas
- **Início:** frase do dia (a mesma do Rotina+), minutos de hoje × meta, sequência de dias, últimos 7 dias, livros (% lido), cursos (% e notas), metas.
- **Login:** a mesma conta do Rotina+ (mesmo endereço = mesma sessão). Com login, o progresso vai para o Supabase (tabelas `folio_*`, SQL em `supabase/06-folio.sql`). Sem login, fica só no aparelho.

## Criar um curso ou uma aula
- `courses/index.json` lista os cursos; `courses/<curso>/curso.json` tem as aulas (`arquivo: null` = em preparação) e a prova final.
- Cada aula é um `.md`: 1ª linha `# Título`; telas separadas por uma linha `===`; questionário no fim em um bloco ```` ```quiz ```` com JSON `[{ "p", "op":[4], "c": índice certo, "exp" }]`.
- Dentro das telas: `##`/`###`, parágrafos, listas, tabelas `| a | b |`, `> citação`, caixas `:::atencao|dica|exemplo|conceito|norma|resumo` … `:::`, fluxogramas ```` ```mermaid ```` (use `flowchart TD`) e figuras ```` ```svg ````.
- Ao publicar aula nova: incluir o arquivo no `SHELL` do `sw.js` e subir `CACHE` (folio-v3, …).
