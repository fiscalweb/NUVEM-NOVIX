# Novix Cloud — pacote inicial

Este pacote é uma primeira estrutura para o endereço:
https://223rogerio.github.io/novix-cloud/

## O que já está preparado
- Interface responsiva em português.
- Cadastro e login por e-mail com Supabase Auth.
- Lista de arquivos, envio, download e exclusão.
- API Cloudflare Worker ligada a um bucket privado R2 e banco D1.
- Cota de 1 GiB por usuário controlada no servidor.
- Limite inicial de 25 MiB por arquivo.

## IMPORTANTE
O site NÃO funciona em produção apenas enviando os arquivos ao GitHub. Antes, é necessário criar e configurar os serviços Supabase e Cloudflare. Não publique chaves secretas no GitHub. Esta é uma versão inicial para testes, não uma garantia de segurança ou disponibilidade para uso comercial.

## Parte A — Supabase (contas)
1. Crie um projeto em https://supabase.com/
2. Em Authentication > URL Configuration, adicione:
   https://223rogerio.github.io
   e a URL completa do site quando estiver publicado.
3. Em Project Settings > API, copie Project URL e a chave `anon`/`publishable`.
4. No projeto, deixe habilitada a confirmação de e-mail para novos cadastros.
5. Não copie a chave `service_role` para o site.

## Parte B — Cloudflare (arquivos)
1. Crie uma conta em https://dash.cloudflare.com/
2. Em R2, crie um bucket chamado `novix-cloud-files`. Mantenha-o privado; não habilite acesso público.
3. Em D1, crie um banco chamado `novix-cloud-db`.
4. Abra o Console do D1 e execute todo o conteúdo de `worker/schema.sql`.
5. Em Workers & Pages, crie um Worker chamado `novix-cloud-api`.
6. Cole o conteúdo de `worker/worker.js` no editor do Worker.
7. Configure os bindings:
   - R2: variável `BUCKET` ligada ao bucket `novix-cloud-files`.
   - D1: variável `DB` ligada ao banco `novix-cloud-db`.
8. Configure as variáveis do Worker:
   - `FRONTEND_ORIGIN` = `https://223rogerio.github.io`
   - `SUPABASE_URL` = URL do projeto Supabase.
9. Em Settings > Variables and Secrets, adicione `SUPABASE_ANON_KEY` como secret, usando a chave pública anon/publishable do projeto.
10. Publique o Worker e copie o endereço `https://...workers.dev`.

## Parte C — configurar o site
1. Faça uma cópia de `config.example.js` com o nome `config.js`.
2. Preencha `SUPABASE_URL`, `SUPABASE_ANON_KEY` e `API_BASE_URL`.
3. No Worker, confirme `FRONTEND_ORIGIN` como `https://223rogerio.github.io`.
4. Publique os arquivos `index.html`, `style.css`, `app.js` e `config.js` na pasta `novix-cloud` do repositório `223rogerio/novix-cloud` (ou no repositório usado para o Pages).

## Testes obrigatórios antes de divulgar
- Criar duas contas de teste diferentes.
- Enviar um arquivo pela conta A e confirmar que a conta B não consegue vê-lo nem baixá-lo.
- Confirmar que o usuário A consegue baixar e excluir seu próprio arquivo.
- Testar a cota com arquivos de teste e confirmar que o servidor bloqueia ao atingir 1 GiB.
- Testar logout e recuperação de sessão.
- Não usar documentos pessoais reais durante os primeiros testes.

## Limitações da versão inicial
- Upload máximo: 25 MiB por arquivo.
- Sem compartilhamento de links nesta primeira versão.
- A cota de 1 GiB é por conta, mas a capacidade total do serviço depende do limite e do orçamento global da conta Cloudflare.
- R2 e D1 têm limites, franquias e condições comerciais que podem mudar. Monitore o uso e configure alertas/orçamento.
- A função de confirmação de e-mail depende das configurações de Auth e do provedor de e-mail.
- A exclusão de um arquivo não equivale a um sistema de backup.

## Segurança
- O bucket R2 deve permanecer privado.
- Nunca coloque tokens secretos, credenciais R2, senha de banco ou chaves administrativas em `config.js` ou em arquivos publicados no GitHub.
- O Worker valida a sessão consultando o Supabase Auth e limita operações ao ID autenticado.
- Antes de abrir ao público, é recomendável revisão técnica independente, política de privacidade, termos de uso, proteção contra abuso e plano de backup/recuperação.
