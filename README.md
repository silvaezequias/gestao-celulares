# Gestão de Celulares

Cadastro de celulares, chips e números, com painel, histórico de recargas e alertas. Next.js + Prisma (MongoDB).

## Acesso

- **Consultar é livre**: telas e rotas `GET` da API abrem sem login.
- **Alterar exige login**: `POST`, `PUT`, `PATCH` e `DELETE` respondem `401` sem sessão, e a tela pede o login num modal.
- Todos os usuários são administradores. Eles são gerenciados em `/acessos`.

## Variáveis de ambiente

| Variável | Uso |
| --- | --- |
| `DATABASE_URL` | Conexão do MongoDB. Sem ela, o app usa arquivos em `.data/` (só desenvolvimento). |
| `SETUP_TOKEN` | Código secreto exigido em produção para criar o primeiro usuário em `/login`. Pode ser removido depois. |

## Desenvolvimento

```bash
npm install
npm run dev
```

As coleções novas do MongoDB são criadas sozinhas no primeiro uso; não é preciso migração.

## Rotas novas na API

Ao criar uma rota que altera dados, envolva o handler com `withUser()` (`src/lib/server/auth.ts`).
