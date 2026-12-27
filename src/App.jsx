import { useEffect, useState } from 'react';
import {
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate
} from 'react-router-dom';

import {
  Activity,
  ArrowRight,
  Building2,
  ChartNoAxesCombined,
  CreditCard,
  Eye,
  EyeOff,
  LayoutDashboard,
  LockKeyhole,
  LogOut,
  Menu,
  Package,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Users,
  X
} from 'lucide-react';

import {
  supabase,
  isSupabaseConfigured
} from './lib/supabase';

const items = [
  ['Visão geral', '/', LayoutDashboard],
  ['Empresas', '/empresas', Building2],
  ['Utilizadores', '/utilizadores', Users],
  ['Vendas', '/vendas', ShoppingCart],
  ['Produtos e stock', '/stock', Package],
  ['Indicadores', '/indicadores', ChartNoAxesCombined],
  ['Subscrições', '/subscricoes', CreditCard],
  ['Auditoria', '/auditoria', ShieldCheck],
  ['Actividade', '/actividade', Activity],
  ['Configurações', '/configuracoes', Settings]
];

function Brand() {
  return (
    <div className="brand">
      <div className="mark">X</div>
      <div>
        <b>XAVISSA</b>
        <small>Vender, controlar e crescer.</small>
      </div>
    </div>
  );
}

/* LOGIN */

function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  const navigate = useNavigate();

  async function handleLogin(e) {
    e.preventDefault();
    setMsg('');

    if (!isSupabaseConfigured || !supabase) {
      setMsg('A ligação ao servidor não está configurada.');
      return;
    }

    if (!email.trim() || !password) {
      setMsg('Introduza o email e a palavra-passe.');
      return;
    }

    setBusy(true);

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password
      });

      if (error) {
        setMsg('Não foi possível iniciar sessão. Verifique os dados e tente novamente.');
      }
    } catch {
      setMsg('Ocorreu um erro de comunicação. Tente novamente.');
    } finally {
      setBusy(false);
    }
  }

  async function handleRecovery() {
    setMsg('');

    if (!email.trim()) {
      setMsg('Introduza primeiro o seu email para recuperar a palavra-passe.');
      return;
    }

    if (!supabase) {
      setMsg('A ligação ao servidor não está configurada.');
      return;
    }

    setBusy(true);

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        {
          redirectTo: `${window.location.origin}/reset-password`
        }
      );

      if (error) {
        setMsg('Não foi possível solicitar a recuperação. Verifique a configuração do serviço.');
      } else {
        setMsg('Se o endereço estiver registado, receberá um email com as instruções de recuperação.');
      }
    } catch {
      setMsg('Erro de comunicação. Tente novamente.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="login">
      <section className="loginbox">
        <Brand />

        <p className="eyebrow">PLATAFORMA DE GESTÃO</p>

        <h1>Bem-vindo à XAVISSA</h1>

        <p className="muted">
          Entre na sua conta para gerir a actividade do seu negócio.
        </p>

        <form onSubmit={handleLogin}>
          <label>Email</label>

          <input
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="Introduza o seu email"
            autoComplete="username"
            required
          />

          <label>Palavra-passe</label>

          <div style={{ position: 'relative' }}>
            <input
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Introduza a sua palavra-passe"
              autoComplete="current-password"
              required
              style={{ paddingRight: '48px', width: '100%' }}
            />

            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? 'Ocultar palavra-passe' : 'Mostrar palavra-passe'}
              style={{
                position: 'absolute',
                right: '10px',
                top: '50%',
                transform: 'translateY(-50%)',
                background: 'transparent',
                border: 'none',
                padding: '6px',
                cursor: 'pointer'
              }}
            >
              {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
            </button>
          </div>

          <button
            className="primary"
            type="submit"
            disabled={busy || !isSupabaseConfigured}
          >
            {busy ? 'A verificar...' : 'Entrar'}
            {!busy && <ArrowRight size={17} />}
          </button>
        </form>

        <button
          type="button"
          onClick={handleRecovery}
          disabled={busy}
          style={{
            background: 'transparent',
            border: 'none',
            cursor: 'pointer',
            marginTop: '16px',
            padding: '8px 0',
            color: 'inherit'
          }}
        >
          Esqueci-me da palavra-passe
        </button>

        {msg && (
          <div className="notice" role="alert">
            {msg}
          </div>
        )}

        <div className="secure">
          <LockKeyhole size={14} />
          Autenticação protegida pelo Supabase.
        </div>

        <footer>© {new Date().getFullYear()} XAVISSA</footer>
      </section>
    </main>
  );
}

/* RECUPERAÇÃO DE PALAVRA-PASSE */

function ResetPassword() {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [success, setSuccess] = useState(false);

  const navigate = useNavigate();

  async function handleReset(e) {
    e.preventDefault();
    setMsg('');

    if (password.length < 8) {
      setMsg('A palavra-passe deve ter pelo menos 8 caracteres.');
      return;
    }

    if (password !== confirm) {
      setMsg('As palavras-passe não coincidem.');
      return;
    }

    setBusy(true);

    try {
      const { error } = await supabase.auth.updateUser({
        password
      });

      if (error) {
        setMsg('Não foi possível actualizar a palavra-passe. Solicite um novo link de recuperação.');
      } else {
        setSuccess(true);
        setMsg('Palavra-passe actualizada com sucesso.');
      }
    } catch {
      setMsg('Ocorreu um erro. Tente novamente.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="login">
      <section className="loginbox">
        <Brand />

        <p className="eyebrow">SEGURANÇA DA CONTA</p>

        <h1>Nova palavra-passe</h1>

        <p className="muted">
          Defina uma nova palavra-passe para a sua conta XAVISSA.
        </p>

        {!success && (
          <form onSubmit={handleReset}>
            <label>Nova palavra-passe</label>

            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              autoComplete="new-password"
              minLength="8"
              required
            />

            <label>Confirmar palavra-passe</label>

            <input
              type="password"
              value={confirm}
              onChange={e => setConfirm(e.target.value)}
              autoComplete="new-password"
              required
            />

            <button className="primary" disabled={busy}>
              {busy ? 'A actualizar...' : 'Actualizar palavra-passe'}
            </button>
          </form>
        )}

        {msg && <div className="notice">{msg}</div>}

        {success && (
          <button
            className="primary"
            onClick={() => navigate('/')}
          >
            Voltar ao login
          </button>
        )}
      </section>
    </main>
  );
}

/* ACESSO NÃO AUTORIZADO */

function Unauthorized({ onExit, email }) {
  return (
    <main className="login">
      <section className="loginbox">
        <Brand />

        <ShieldCheck size={42} />

        <h1>Acesso não autorizado</h1>

        <p className="muted">
          A sua conta foi autenticada, mas não possui autorização
          para aceder ao painel Super Administrador.
        </p>

        <p>{email}</p>

        <button className="primary" onClick={onExit}>
          <LogOut size={17} />
          Terminar sessão
        </button>
      </section>
    </main>
  );
}
/* DASHBOARD */

function Dashboard() {
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadMetrics() {
      if (!supabase || !isSupabaseConfigured) {
        if (active) {
          setError('Ligação ao Supabase não configurada.');
          setLoading(false);
        }
        return;
      }

      try {
        setLoading(true);
        setError('');

        const { data, error } = await supabase.rpc(
          'get_platform_dashboard_metrics'
        );

        if (error) {
          throw error;
        }

        if (!data || typeof data !== 'object') {
          throw new Error('Resposta inválida do servidor.');
        }

        if (active) {
          setMetrics(data);
        }

      } catch (err) {
        console.error('Erro ao carregar métricas:', err);

        if (active) {
          setError(
            'Não foi possível carregar os indicadores. Verifique a ligação e as permissões.'
          );
        }

      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadMetrics();

    return () => {
      active = false;
    };
  }, []);

  const numberFormat = new Intl.NumberFormat('pt-PT');

  const currencyFormat = new Intl.NumberFormat('pt-PT', {
    style: 'currency',
    currency: 'MZN',
    minimumFractionDigits: 2
  });

  const stats = [
    {
      title: 'Empresas registadas',
      value: metrics?.total_empresas,
      icon: Building2,
      detail: `${metrics?.empresas_activas ?? 0} empresas activas`
    },
    {
      title: 'Utilizadores',
      value: metrics?.total_utilizadores,
      icon: Users,
      detail: `${metrics?.utilizadores_aprovados ?? 0} aprovados`
    },
    {
      title: 'Vendas concluídas',
      value: metrics?.vendas_concluidas,
      icon: ShoppingCart,
      detail: `${metrics?.vendas_canceladas ?? 0} canceladas`
    },
    {
      title: 'Volume de vendas',
      value: metrics?.volume_vendas,
      icon: ChartNoAxesCombined,
      currency: true,
      detail: 'Vendas concluídas'
    }
  ];

  return (
    <>
      <div className="heading">
        <div>
          <p className="eyebrow">CENTRO DE CONTROLO</p>

          <h1>Visão geral</h1>

          <p className="muted">
            Acompanhe a plataforma e aceda às principais áreas de gestão.
          </p>
        </div>

        <span className="pill">
          ● {loading ? 'A actualizar' : 'Dados do Supabase'}
        </span>
      </div>

      {error && (
        <div className="notice" role="alert">
          {error}
        </div>
      )}

      <div className="stats">
        {stats.map((item) => {
          const Icon = item.icon;

          let value = '—';

          if (!loading && metrics) {
            value = item.currency
              ? currencyFormat.format(Number(item.value ?? 0))
              : numberFormat.format(Number(item.value ?? 0));
          }

          return (
            <article className="stat" key={item.title}>
              <div>
                {item.title}
                <Icon size={18} />
              </div>

              <strong>
                {loading ? '...' : value}
              </strong>

              <small>
                {loading
                  ? 'A carregar dados...'
                  : item.detail}
              </small>
            </article>
          );
        })}
      </div>

      <section className="panel">
        <h2>Estado da plataforma</h2>

        <p className="muted">
          Indicadores gerais da actividade da XAVISSA.
        </p>

        <div className="stats">
          <article className="stat">
            <div>
              Empresas pendentes
              <Building2 size={18} />
            </div>

            <strong>
              {loading
                ? '...'
                : numberFormat.format(
                    Number(metrics?.empresas_pendentes ?? 0)
                  )}
            </strong>

            <small>Aguardam aprovação</small>
          </article>

          <article className="stat">
            <div>
              Empresas suspensas
              <ShieldCheck size={18} />
            </div>

            <strong>
              {loading
                ? '...'
                : numberFormat.format(
                    Number(metrics?.empresas_suspensas ?? 0)
                  )}
            </strong>

            <small>Estado administrativo</small>
          </article>
        </div>

        <div className="notice">
          As métricas são consultadas directamente no Supabase.
          O volume financeiro considera exclusivamente vendas concluídas.
        </div>
      </section>
    </>
  );
}


/* PAINEL ADMINISTRATIVO */

function Shell({ session, onExit }) {
  const [open, setOpen] = useState(false);

  const nav = useNavigate();
  const location = useLocation();

  return (
    <div className="shell">
      <aside className={open ? 'sidebar open' : 'sidebar'}>
        <div className="sidebrand">
          <Brand />

          <button
            className="close mobile"
            onClick={() => setOpen(false)}
          >
            <X />
          </button>
        </div>

        <p className="eyebrow">PLATAFORMA</p>

        <nav>
          {items.map(([t, p, I]) => (
            <button
              className={'nav ' + (location.pathname === p ? 'active' : '')}
              key={p}
              onClick={() => {
                nav(p);
                setOpen(false);
              }}
            >
              <I size={18} />
              {t}
            </button>
          ))}
        </nav>

        <div className="sidebottom">
          <span>
            <ShieldCheck size={16} />
            Área administrativa
          </span>

          <button className="nav" onClick={onExit}>
            <LogOut size={17} />
            Terminar sessão
          </button>
        </div>
      </aside>

      {open && (
        <button
          className="scrim"
          onClick={() => setOpen(false)}
        />
      )}

      <section className="main">
        <header>
          <button
            className="mobile menu"
            onClick={() => setOpen(true)}
          >
            <Menu />
          </button>

          <span className="crumb">
            XAVISSA / Administração
          </span>

          <div className="user">
            <b>Super Administrador</b>
            <small>{session?.user?.email}</small>
          </div>
        </header>

        <main className="content">
          {!isSupabaseConfigured && (
            <div className="notice">
              Configure as variáveis de ambiente do Supabase.
            </div>
          )}

          <Routes>
            <Route path="/" element={<Dashboard />} />

            {items.slice(1).map(([t, p]) => (
              <Route
                key={p}
                path={p}
                element={
                  <div className="heading">
                    <div>
                      <p className="eyebrow">MÓDULO XAVISSA</p>
                      <h1>{t}</h1>
                      <p className="muted">
                        Área a implementar após validar o esquema
                        e as permissões no Supabase.
                      </p>
                    </div>
                  </div>
                }
              />
            ))}

            <Route
              path="*"
              element={<Navigate to="/" replace />}
            />
          </Routes>
        </main>
      </section>
    </div>
  );
}

/* VERIFICAÇÃO DE PERMISSÕES */

function AccessControl({ session, onExit }) {
  const [status, setStatus] = useState('checking');

  useEffect(() => {
    let active = true;

    async function verifyAccess() {
      if (!supabase || !session?.user) {
        if (active) setStatus('denied');
        return;
      }

      try {
        const [platformResult, primaryResult] = await Promise.all([
          supabase.rpc('is_platform_admin'),
          supabase.rpc('is_primary_admin')
        ]);

        if (platformResult.error || primaryResult.error) {
          throw new Error('Falha na verificação de permissões.');
        }

        const isPlatformAdmin = platformResult.data === true;
        const isPrimaryAdmin = primaryResult.data === true;

        if (active) {
          setStatus(
            isPlatformAdmin && isPrimaryAdmin
              ? 'authorized'
              : 'denied'
          );
        }
      } catch {
        if (active) setStatus('denied');
      }
    }

    setStatus('checking');
    verifyAccess();

    return () => {
      active = false;
    };
  }, [session?.user?.id]);

  if (status === 'checking') {
    return (
      <div className="loading">
        <div className="mark">X</div>
        <p>A verificar as permissões da conta...</p>
      </div>
    );
  }

  if (status === 'denied') {
    return (
      <Unauthorized
        email={session?.user?.email}
        onExit={onExit}
      />
    );
  }

  return (
    <Shell
      session={session}
      onExit={onExit}
    />
  );
}

/* APLICAÇÃO PRINCIPAL */

export default function App() {
  const [session, setSession] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!supabase) {
      setReady(true);
      return;
    }

    let mounted = true;

    supabase.auth.getSession().then(({ data, error }) => {
      if (!mounted) return;

      setSession(error ? null : data.session);
      setReady(true);
    });

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      if (mounted) {
        setSession(newSession);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  async function handleExit() {
    if (supabase) {
      await supabase.auth.signOut();
    }

    setSession(null);
  }

  if (!ready) {
    return (
      <div className="loading">
        <div className="mark">X</div>
        <p>A preparar a XAVISSA...</p>
      </div>
    );
  }

  return (
    <Routes>
      <Route
        path="/reset-password"
        element={
          session
            ? <ResetPassword />
            : <ResetPassword />
        }
      />

      <Route
        path="*"
        element={
          !session
            ? <Login />
            : (
              <AccessControl
                session={session}
                onExit={handleExit}
              />
            )
        }
      />
    </Routes>
  );
}
