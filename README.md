# DueloPix — protótipos jogáveis

Protótipo estático em português europeu, com dominó, xadrez e sinuca contra o computador. Não contém dinheiro, contas, partidas online ou ranking.

## Executar localmente

É possível abrir `index.html` directamente num navegador. Para testar o mesmo modo de servir ficheiros usado na publicação, execute a partir da pasta do projecto:

```bash
python3 -m http.server 8080
```

Depois abra `http://localhost:8080`.

## Publicar com GitHub e Northflank

1. Crie um repositório GitHub e carregue os ficheiros desta pasta, incluindo `Dockerfile` e `nginx.conf`.
2. No Northflank, crie um serviço ligado ao repositório e escolha a construção a partir do `Dockerfile` na raiz.
3. Configure o serviço para expor o porto HTTP `8080` (o mesmo porto indicado no `Dockerfile` e no Nginx).
4. Aguarde a construção ficar saudável e abra o URL atribuído pelo Northflank.

Não há segredos ou variáveis de ambiente nesta versão. A biblioteca `chess.js` 0.10.3 está guardada localmente em `lib/`, pelo que o xadrez não precisa de CDN em produção. A licença da biblioteca está incluída em `lib/CHESS-LICENSE.txt`.

## Supabase

O Supabase ainda não está ligado: os jogos actuais são locais e não guardam pontuações. Só será necessário quando forem implementados recursos como autenticação, perfil, ranking, histórico ou lobby online. Para partidas competitivas, as jogadas e o estado da partida têm de ser validados no servidor; não se deve confiar no estado enviado pelo navegador. Nunca colocar a chave `service_role` no código do cliente.

## Jogos incluídos

- **Dominó:** partidas contra o computador, compra no monte, pontuação até 50 e escolha de ponta quando há duas jogadas possíveis.
- **Xadrez:** jogador com as brancas, validação de movimentos por `chess.js`, destaque da seleção e dos destinos legais; promoção para dama.
- **Sinuca:** física simplificada de bolas, colisões, seis bolsas, controlo da força e adversário automático. A regra é simplificada: cada bola normal encaçapada vale um ponto e mantém a vez; encaçapar a bola 8 antes das restantes perde.

## Verificação e limitações

As três páginas foram abertas e testadas no Chromium: uma jogada de dominó, o movimento e2-e4 seguido da resposta do computador no xadrez, e uma tacada física com a resposta automática do computador na sinuca. Também foram verificados os realces de movimentos legais no xadrez, ausência de erros JavaScript e o layout móvel da página inicial e da sinuca a 375 px. A sinuca é um protótipo simplificado; não reproduz todas as regras oficiais nem a física de uma mesa profissional.
