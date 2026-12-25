# Manutenção do Chess Evolution

## Rodar sem assinatura ou serviços externos

O modo local funciona com Node.js 22+, npm e um navegador. Na raiz, execute `npm ci` e `npm run dev`. Acesse http://localhost:3000. Nenhum banco, Docker ou API de IA paga é necessário. Não exporte ou compartilhe variáveis de ambiente de produção.

## Cuidar dos dados locais

- Em **Partidas**, use o botão de exportar PGN de cada partida que deseja guardar. A tela também aceita importar arquivo ou texto PGN.
- Em **Modelos**, exporte o checkpoint JSON de cada rede importante. Importe em outro navegador e verifique a presença e integridade do modelo antes de apagar o original.
- O histórico de jogo, os modelos, o estado de treinamento e as preferências residem no IndexedDB da origem e perfil do navegador. As exportações de modelos e PGNs preservam esses itens específicos, não são um backup completo do IndexedDB. O domínio novo, aba privada ou limpeza de dados pode não ter a mesma biblioteca. Não limpe o navegador como primeira medida de diagnóstico.
- Para transferir uma posição isolada em **Posições**, use FEN, conferindo lado a jogar, roques e en passant. Para preservar a sequência, resultado e histórico de repetição de uma partida, guarde o PGN com todos os lances.

## Desempenho e problemas comuns

| Sintoma | Ação inicial |
| --- | --- |
| 3D lento no telefone | Ative perfil baixo ou alterne para o modo 2D |
| WebGL indisponível | Use o tabuleiro 2D e confirme que os movimentos funcionam |
| Treino lento ou aba suspensa | Reduza o orçamento de simulações/partidas e comece pelo Tiny; mantenha a aba ativa |
| Candidata não promovida | Consulte as partidas de avaliação, resultados e intervalo Wilson; loss menor não prova força |
| Partidas ausentes após troca de celular | Procure no navegador/origem anterior e exporte PGNs enquanto estiverem disponíveis |

Não use o relógio recreativo nem o Elo local como certificação de força competitiva.

## Validação de uma mudança

```sh
npm ci
npm run db:generate
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

Confira a [suíte atual](TESTING.md) e o resultado do commit em Actions. Para uma mudança de UI, teste o tabuleiro 2D em tela pequena, jogue uma partida, salve, recarregue e reabra o PGN. Para mudanças no motor ou treinamento, rode o experimento pequeno do README, confira checkpoint e avaliação; testes reduzidos demonstram o fluxo, não uma vantagem competitiva. Não use partidas ou modelos pessoais como fixtures.

## Hospedagem

A [configuração de Vercel](DEPLOYMENT.md) é opcional para uso local. Consulte `/api/health` e `/api/remote/status` no ambiente que estiver validando. O backend remoto de metadados/PGNs exige configuração explícita; sem ela a aplicação usa apenas o navegador. Não é sincronização de pesos ou login multi-dispositivo. Não provisione banco nem aceite plano pago só para executar o modo local. Confira limites e disponibilidade do plano ao publicar uma versão e use o preview antes de promover mudanças de código.
