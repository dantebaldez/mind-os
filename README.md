# MindOS

MindOS é um aplicativo web para organizar notas e documentos em uma biblioteca pessoal. É possível criar notas em pastas, importar PDFs, pesquisar o conteúdo extraído e consultar os documentos pela interface Mind AI.

## Funcionalidades

- **Autenticação:** acesso com conta do Supabase Auth.
- **Notas:** criar, editar, excluir e pesquisar notas.
- **Pastas:** criar, renomear e excluir pastas; organizar notas por pasta.
- **Biblioteca:** filtrar notas por pasta e buscar no título e no conteúdo.
- **Documentos PDF:** importar arquivos PDF de até 20 MB, abrir e excluir documentos.
- **Extração de texto:** PDFs com texto são processados no servidor.
- **OCR:** se a extração normal não encontrar texto, o navegador renderiza as páginas e tenta reconhecer texto em português. O progresso do upload é exibido na interface.
- **Busca nos PDFs:** localizar texto extraído e abrir o PDF de origem.
- **Mind AI:** organizar alguns tipos de resposta a partir dos trechos encontrados e apresentar as fontes correspondentes.
- **Layout responsivo:** interface adaptada para desktop e celular.

## Sobre o Mind AI

A síntese atual é feita localmente por regras simples, usando os trechos encontrados nos documentos. Ela não chama um modelo generativo e não exige créditos de API.

Isso permite resumir algumas buscas comuns, como ingredientes ou tecnologias citadas em um currículo. Para perguntas abertas ou que exigem raciocínio mais amplo, a síntese pode ser limitada. Os trechos de origem permanecem disponíveis para conferência.

## Tecnologias

| Área | Tecnologia |
| --- | --- |
| Framework e rotas | Next.js 16, App Router |
| Interface | React 19 e TypeScript |
| Estilos | CSS Modules e Tailwind CSS 4 |
| Autenticação, banco e arquivos | Supabase Auth, PostgreSQL e Supabase Storage |
| Extração de texto de PDF | `unpdf` |
| Renderização de PDF para OCR | `pdfjs-dist` |
| Reconhecimento de texto | `tesseract.js` |
| Editor de notas | Tiptap |
| Ícones | Lucide React |

## Requisitos

- Node.js 20.9 ou superior
- npm
- Um projeto Supabase configurado

A versão mínima de Node.js corresponde ao requisito documentado para Next.js. Veja a [documentação de instalação do Next.js](https://nextjs.org/docs/app/getting-started/installation).

## Configuração local

### 1. Instalar as dependências

Na pasta do projeto:

```bash
npm install
```

### 2. Configurar as variáveis de ambiente

Crie um arquivo `.env.local` na raiz do projeto:

```env
NEXT_PUBLIC_SUPABASE_URL=https://SEU-PROJETO.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=SUA_CHAVE_PUBLICAVEL_DO_SUPABASE
```

Use os valores do painel do seu projeto Supabase. Não publique nem envie o `.env.local` para o Git.

A implementação atual usa a chave publicável do Supabase junto com a sessão do usuário. As políticas RLS do banco e do Storage são responsáveis por restringir o acesso aos dados de cada conta. O fluxo atual não precisa de uma chave da API da OpenAI.

### 3. Preparar o Supabase

O aplicativo espera que o projeto Supabase tenha estes recursos:

- **Supabase Auth** configurado para os métodos de login usados pelo aplicativo.
- **Tabelas** `notes`, `folders`, `documents` e `document_chunks`.
- **Coluna `user_id`** nas tabelas de dados, para associar cada registro ao usuário.
- **Bucket privado** `documents` no Supabase Storage. Os caminhos dos arquivos começam pelo ID do usuário.
- **RPC** `match_document_chunks`, usada pela rota de busca.
- **RLS habilitado** nas tabelas e políticas que limitam operações ao usuário autenticado. O Storage também precisa de políticas para o bucket `documents`.

As tabelas, políticas, bucket e função RPC são recursos do projeto Supabase e precisam existir antes de usar os fluxos correspondentes do app.

### 4. Iniciar o servidor de desenvolvimento

```bash
npm run dev
```

Abra [http://localhost:3000](http://localhost:3000).

## Scripts

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Inicia o servidor de desenvolvimento. |
| `npm run lint` | Executa o ESLint. |
| `npm run build` | Gera o build de produção. |
| `npm run start` | Inicia o servidor usando o build de produção. |

Para testar a versão de produção localmente:

```bash
npm run build
npm run start
```

## Como funciona o processamento de PDFs

1. O PDF é enviado ao bucket privado `documents`.
2. Um registro do documento é criado no PostgreSQL.
3. A rota `/api/documents/process` tenta extrair o texto com `unpdf`.
4. Se o PDF não contém texto extraível, o navegador usa PDF.js para renderizar as páginas e Tesseract.js para fazer OCR em português.
5. O texto é dividido em trechos e salvo em `document_chunks`.
6. A rota `/api/search` consulta os trechos por meio de `match_document_chunks`.
7. O Mind AI apresenta uma síntese local quando há uma regra adequada e mantém os trechos encontrados como fontes.

O PDF e seus dados são removidos automaticamente quando o processamento falha e a limpeza pode ser concluída. O OCR pode demorar em documentos longos. Na primeira utilização, o navegador pode precisar baixar o worker e os dados de idioma necessários.

## Estrutura principal

```text
src/
├── app/
│   ├── api/
│   │   ├── documents/process/   # Extração, chunks e recebimento de texto OCR
│   │   └── search/              # Busca nos trechos dos documentos
│   ├── library/                 # Biblioteca de notas e documentos
│   ├── login/                   # Autenticação
│   ├── mind-ai/                 # Interface de consulta e síntese local
│   ├── notes/[id]/              # Editor de notas
│   ├── settings/                # Configurações da conta
│   ├── icon.svg                 # Ícone do aplicativo
│   └── globals.css
├── components/
│   ├── layout/                  # Sidebar e layout
│   └── ...                      # Ações, listas e componentes de interface
└── lib/
    ├── documents.ts             # Upload, listagem, abertura e exclusão de PDFs
    ├── folders.ts               # Operações de pastas
    ├── notes.ts                 # Operações de notas
    ├── ocr-pdf.ts               # OCR no navegador
    └── supabase/                # Cliente Supabase
```

## Publicação

Para publicar o aplicativo, por exemplo na Vercel:

1. Configure `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` nas variáveis de ambiente do serviço.
2. Configure no Supabase as URLs de site e redirecionamento de autenticação para o domínio publicado.
3. Confirme que o bucket, as tabelas, as políticas RLS e a RPC `match_document_chunks` também estão configurados no projeto Supabase de produção.
4. Faça um build com `npm run build` e publique a aplicação.

O OCR carrega recursos necessários no navegador. A primeira execução pode precisar de conexão com a internet para baixar esses recursos.

## Segurança

- Não coloque chaves secretas do Supabase no código do navegador.
- Mantenha `.env.local` fora do controle de versão.
- Mantenha o bucket de documentos privado.
- Mantenha RLS habilitado nas tabelas expostas pela API e nas políticas de acesso ao Storage.
- As rotas de busca e processamento validam a sessão do usuário.

## Estado do projeto

MVP funcional para organizar notas e PDFs, buscar conteúdo e demonstrar sínteses locais com fontes. A síntese do Mind AI é baseada em regras e não substitui um assistente generativo.

## Trilha sonora do desenvolvimento

Esta playlist me acompanhou durante o desenvolvimento do MindOS: [ouvir no Spotify](https://open.spotify.com/playlist/0qnop5LgDS07UCLnch219N?si=1f90b41ba9d3498e).