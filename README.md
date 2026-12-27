# XAVISSA Core

Base inicial React + Vite + Supabase + PWA.

## Incluído
- Identidade visual XAVISSA e ecrã de entrada com PIN (interface apenas).
- Navegação responsiva e estrutura inicial do Super Administrador.
- Cliente Supabase preparado para variáveis de ambiente.
- Manifest e Service Worker básicos.

## Configuração
1. Instalar Node.js numa máquina de desenvolvimento.
2. Executar `npm install`.
3. Copiar `.env.example` para `.env`.
4. Preencher `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`.
5. Executar `npm run dev`.

## Limitações importantes
- O formulário PIN ainda não autentica utilizadores. A validação segura exige implementação backend com hashing, rate limiting, bloqueio e recuperação.
- Não colocar a chave `service_role` no frontend. Usar apenas a chave pública anon/publishable.
- O painel não executa operações administrativas nesta versão inicial.
- Os módulos ainda não estão ligados às tabelas. Confirmar esquema, relações, RLS e funções antes da integração.
- O Service Worker é apenas base PWA; ainda não implementa sincronização de vendas offline nem resolução de conflitos.
- Antes da publicação, proteger rotas e dados com verificação real de sessão e autorização no backend.
