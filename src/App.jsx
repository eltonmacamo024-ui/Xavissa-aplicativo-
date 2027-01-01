import { Component, useEffect, useState, useRef } from 'react';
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
  X,
  Search,
  RefreshCw,
  ChevronRight,
    Building,
  UsersRound,
  ArrowLeft,
  Clock,
  Archive,
  Megaphone,
  Image as ImageIcon,
  BrainCircuit,
  Sparkles,
  Bot,
  Wrench,
  BookOpen,
  FlaskConical
} from 'lucide-react';

import {
  supabase,
  isSupabaseConfigured
} from './lib/supabase';

const items = [
  ['Administração Principal', '/administracao-principal', ShieldCheck],
  ['Visão geral', '/', LayoutDashboard],
  ['Empresas', '/empresas', Building2],
  ['Utilizadores', '/utilizadores', Users],
  ['Sistemas', '/sistemas', Package],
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

/* LOGIN E REGISTO DE CONTAS */

function Login() {
  const [mode, setMode] = useState('login');

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [success, setSuccess] = useState(false);
async function handleLogin(e) {
  e.preventDefault();
  setMsg('');

  if (!supabase || !isSupabaseConfigured) {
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
      throw error;
    }

  } catch (err) {
    console.error('Erro ao iniciar sessão:', err);

    setMsg(
      err?.message ||
      'Não foi possível iniciar sessão. Verifique os seus dados.'
    );

  } finally {
    setBusy(false);
  }
}

async function handleRegister(e) {
  e.preventDefault();
  setMsg('');
  setSuccess(false);

  if (!supabase || !isSupabaseConfigured) {
    setMsg('A ligação ao servidor não está configurada.');
    return;
  }

  if (!name.trim() || !phone.trim() || !email.trim()) {
    setMsg('Preencha todos os campos.');
    return;
  }

  if (password.length < 8) {
    setMsg('A palavra-passe deve ter pelo menos 8 caracteres.');
    return;
  }

  if (password !== confirmPassword) {
    setMsg('As palavras-passe não coincidem.');
    return;
  }

  setBusy(true);

  try {
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          full_name: name.trim(),
          phone: phone.trim()
        },
        emailRedirectTo: window.location.origin
      }
    });

    if (error) {
      throw error;
    }

    if (data.user) {
      setSuccess(true);
      setMsg(
        'A sua conta foi criada. Consulte o seu email e confirme o endereço para continuar com o registo da empresa.'
      );
    }

  } catch (err) {
    console.error('Erro detalhado no registo:', err);

    setMsg(
      err?.message ||
      'Erro desconhecido ao criar a conta.'
    );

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

  } catch (err) {
    console.error('Erro na recuperação:', err);
    setMsg('Erro de comunicação. Tente novamente.');

  } finally {
    setBusy(false);
  }
}

function changeMode(newMode) {
  setMode(newMode);
  setMsg('');
  setSuccess(false);
}

  return (
    <main className="login">
      <section className="loginbox">
        <Brand />

        <p className="eyebrow">PLATAFORMA DE GESTÃO</p>

        <h1>
          {mode === 'login'
            ? 'Bem-vindo à XAVISSA'
            : 'Registar a minha empresa'}
        </h1>

        <p className="muted">
          {mode === 'login'
            ? 'Entre na sua conta para gerir a actividade do seu negócio.'
            : 'Crie uma conta para submeter a sua empresa à avaliação da XAVISSA.'}
        </p>

        {mode === 'login' ? (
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
                aria-label="Mostrar ou ocultar palavra-passe"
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
                {showPassword
                  ? <EyeOff size={19} />
                  : <Eye size={19} />}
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
        ) : (
          <form onSubmit={handleRegister}>
            <label>Nome completo</label>

            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Nome do responsável"
              autoComplete="name"
              required
            />

            <label>Telefone</label>

            <input
              type="tel"
              value={phone}
              onChange={e => setPhone(e.target.value)}
              placeholder="+258..."
              autoComplete="tel"
              required
            />

            <label>Email</label>

            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="Email de acesso"
              autoComplete="email"
              required
            />

            <label>Palavra-passe</label>

            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Mínimo de 8 caracteres"
              autoComplete="new-password"
              minLength="8"
              required
            />

            <label>Confirmar palavra-passe</label>

            <input
              type="password"
              value={confirmPassword}
              onChange={e => setConfirmPassword(e.target.value)}
              placeholder="Repita a palavra-passe"
              autoComplete="new-password"
              required
            />

            <button
              className="primary"
              type="submit"
              disabled={busy || !isSupabaseConfigured}
            >
              {busy ? 'A criar conta...' : 'Criar conta'}
              {!busy && <ArrowRight size={17} />}
            </button>
          </form>
        )}

        {msg && (
          <div className="notice" role="alert">
            {msg}
          </div>
        )}

        {success && (
          <div className="secure">
            <ShieldCheck size={17} />
            Próximo passo: confirmar o email.
          </div>
        )}

        {!success && mode === 'login' && (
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
        )}

        <div style={{ marginTop: '20px', textAlign: 'center' }}>
          {mode === 'login' ? (
            <>
              <p className="muted">
                Ainda não tem uma conta empresarial?
              </p>

              <button
                type="button"
                onClick={() => changeMode('register')}
                disabled={busy}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'inherit',
                  fontWeight: 'bold',
                  cursor: 'pointer',
                  padding: '8px'
                }}
              >
                Registar a minha empresa
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => changeMode('login')}
              disabled={busy}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'inherit',
                fontWeight: 'bold',
                cursor: 'pointer',
                padding: '8px'
              }}
            >
              Já tenho conta. Entrar
            </button>
          )}
        </div>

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

  const formatNumber = (value) =>
    numberFormat.format(Number(value ?? 0));

  const stats = [
    {
      title: 'Empresas registadas',
      value: metrics?.total_empresas,
      icon: Building2,
      detail: `${formatNumber(metrics?.empresas_activas)} empresas activas`
    },
    {
      title: 'Utilizadores',
      value: metrics?.total_utilizadores,
      icon: Users,
      detail: `${formatNumber(metrics?.utilizadores_aprovados)} aprovados`
    },
    {
      title: 'Vendas concluídas',
      value: metrics?.vendas_concluidas,
      icon: ShoppingCart,
      detail: `${formatNumber(metrics?.vendas_canceladas)} canceladas`
    },
    {
      title: 'Volume de vendas',
      value: metrics?.volume_vendas,
      icon: ChartNoAxesCombined,
      currency: true,
      detail: 'Vendas concluídas'
    }
  ];

  const companyStates = [
    {
      title: 'Empresas activas',
      value: metrics?.empresas_activas,
      icon: Building2,
      detail: 'Empresas em funcionamento'
    },
    {
      title: 'Empresas pendentes',
      value: metrics?.empresas_pendentes,
      icon: Clock,
      detail: 'Aguardam aprovação'
    },
    {
      title: 'Empresas suspensas',
      value: metrics?.empresas_suspensas,
      icon: ShieldCheck,
      detail: 'Suspensas administrativamente'
    },
    {
      title: 'Empresas arquivadas',
      value: metrics?.empresas_arquivadas,
      icon: Archive,
      detail: 'Fora da operação'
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
              : formatNumber(item.value);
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
        <h2>Estado das empresas</h2>

        <p className="muted">
          Distribuição das empresas por situação administrativa.
        </p>

        <div className="stats">
          {companyStates.map((item) => {
            const Icon = item.icon;

            return (
              <article className="stat" key={item.title}>
                <div>
                  {item.title}
                  <Icon size={18} />
                </div>

                <strong>
                  {loading
                    ? '...'
                    : formatNumber(item.value)}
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

        <div className="notice">
          As métricas são consultadas directamente no Supabase.
          O total de empresas inclui as arquivadas.
          As categorias operacionais excluem empresas arquivadas.
          O volume financeiro considera exclusivamente vendas concluídas.
        </div>
      </section>
    </>
  );
}
/* MÓDULO EMPRESAS */

function Empresas() {
  const [companies, setCompanies] = useState([]);
  const [selected, setSelected] = useState(null);
  const [branches, setBranches] = useState([]);
  const [members, setMembers] = useState([]);
  const [history, setHistory] = useState([]);

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');

  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);

  const [error, setError] = useState('');
  const [actionBusy, setActionBusy] = useState(false);
  const [actionMsg, setActionMsg] = useState('');

  const [rejectionNote, setRejectionNote] = useState('');

  async function loadCompanies() {
    if (!supabase) {
      setError('Ligação ao Supabase indisponível.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');

    try {
      const { data, error } = await supabase
        .from('companies')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      setCompanies(data || []);

    } catch (err) {
      console.error('Erro ao carregar empresas:', err);

      setError(
        'Não foi possível carregar as empresas. Verifique as permissões e a ligação ao servidor.'
      );

    } finally {
      setLoading(false);
    }
  }

  async function refreshSelected(companyId) {
    const { data, error } = await supabase
      .from('companies')
      .select('*')
      .eq('id', companyId)
      .single();

    if (error) throw error;

    setSelected(data);

    await loadCompanies();

    return data;
  }

  async function loadHistory(companyId) {
    setHistoryLoading(true);

    try {
      const { data, error } = await supabase
        .from('audit_logs')
        .select('*')
        .eq('company_id', companyId)
        .order('created_at', { ascending: false });

      if (error) throw error;

      setHistory(data || []);

    } catch (err) {
      console.error('Erro ao carregar histórico:', err);

      setError(
        'Não foi possível consultar o histórico administrativo.'
      );

    } finally {
      setHistoryLoading(false);
    }
  }

  async function loadCompanyDetails(company) {
    setSelected(company);

    setBranches([]);
    setMembers([]);
    setHistory([]);

    setDetailLoading(true);
    setError('');
    setActionMsg('');

    try {
      const [branchesResult, membersResult] = await Promise.all([
        supabase
          .from('company_branches')
          .select('*')
          .eq('company_id', company.id)
          .order('is_main', { ascending: false }),

        supabase
          .from('company_members')
          .select('*')
          .eq('company_id', company.id)
      ]);

      if (branchesResult.error) throw branchesResult.error;
      if (membersResult.error) throw membersResult.error;

      setBranches(branchesResult.data || []);
      setMembers(membersResult.data || []);

      await loadHistory(company.id);

    } catch (err) {
      console.error('Erro ao carregar detalhes:', err);

      setError(
        'Não foi possível carregar todos os detalhes desta empresa.'
      );

    } finally {
      setDetailLoading(false);
    }
  }

  async function handleApprove() {
    if (!selected || selected.status !== 'pending') return;
    if (selected.archived_at) {
      setError('Não é possível aprovar uma empresa arquivada.');
      return;
    }
    if (!window.confirm(
      `Tem a certeza de que pretende aprovar a empresa ${selected.name}?`
    )) return;
    setActionBusy(true);
    setActionMsg('');
    setError('');
    try {
      const { error } = await supabase.rpc(
        'approve_company_registration',
        { target_company: selected.id }
      );
      if (error) throw error;
      await refreshSelected(selected.id);
      await loadHistory(selected.id);
      setActionMsg(
        'Empresa aprovada com sucesso. O gestor principal foi activado.'
      );
    } catch (err) {
      console.error('Erro ao aprovar empresa:', err);
      setError(err.message || 'Não foi possível aprovar esta empresa.');
    } finally {
      setActionBusy(false);
    }
  }
  async function handleReject() {
    if (!selected || selected.status !== 'pending') return;

    if (selected.archived_at) {
      setError('Não é possível rejeitar uma empresa arquivada.');
      return;
    }

    if (rejectionNote.trim().length < 5) {
      setError('O motivo da rejeição deve ter pelo menos 5 caracteres.');
      return;
    }

    if (!window.confirm(
      `Tem a certeza de que pretende rejeitar a candidatura de ${selected.name}?`
    )) return;

    setActionBusy(true);
    setActionMsg('');
    setError('');

    try {
      const { error } = await supabase.rpc(
        'reject_company',
        {
          target_company: selected.id,
          rejection_note: rejectionNote.trim()
        }
      );

      if (error) throw error;

      await refreshSelected(selected.id);
      await loadHistory(selected.id);

      setRejectionNote('');

      setActionMsg(
        'Candidatura rejeitada. O motivo foi guardado.'
      );

    } catch (err) {
      console.error('Erro ao rejeitar empresa:', err);
      setError(err.message || 'Não foi possível rejeitar esta empresa.');

    } finally {
      setActionBusy(false);
    }
  }

  async function handleStatusChange(newStatus) {
    if (!selected) return;

    const reason = window.prompt(
      newStatus === 'suspended'
        ? 'Indique o motivo da suspensão:'
        : 'Indique o motivo da reactivação:'
    );

    if (reason === null) return;

    if (reason.trim().length < 5) {
      setError('O motivo deve ter pelo menos 5 caracteres.');
      return;
    }

    const actionName = newStatus === 'suspended'
      ? 'suspender'
      : 'reactivar';

    if (!window.confirm(
      `Confirma que pretende ${actionName} a empresa ${selected.name}?`
    )) return;

    setActionBusy(true);
    setError('');
    setActionMsg('');

    try {
      const { error } = await supabase.rpc(
        'set_company_status',
        {
          target_company: selected.id,
          new_status: newStatus,
          status_reason: reason.trim()
        }
      );

      if (error) throw error;

      await refreshSelected(selected.id);
      await loadHistory(selected.id);

      setActionMsg(
        newStatus === 'suspended'
          ? 'Empresa suspensa com sucesso.'
          : 'Empresa reactivada com sucesso.'
      );

    } catch (err) {
      console.error('Erro ao alterar estado:', err);

      setError(
        err.message || 'Não foi possível alterar o estado da empresa.'
      );

    } finally {
      setActionBusy(false);
    }
  }

  async function handleArchive() {
    if (!selected || selected.archived_at) return;

    const reason = window.prompt(
      'Indique o motivo do arquivo da empresa:'
    );

    if (reason === null) return;

    if (reason.trim().length < 5) {
      setError('O motivo do arquivo deve ter pelo menos 5 caracteres.');
      return;
    }

    if (!window.confirm(
      `Tem a certeza de que pretende arquivar ${selected.name}?`
    )) return;

    setActionBusy(true);
    setError('');
    setActionMsg('');

    try {
      const { error } = await supabase.rpc(
        'archive_company',
        {
          target_company: selected.id,
          archive_note: reason.trim()
        }
      );

      if (error) throw error;

      await refreshSelected(selected.id);
      await loadHistory(selected.id);

      setActionMsg(
        'Empresa arquivada com sucesso. Os dados foram preservados.'
      );

    } catch (err) {
      console.error('Erro ao arquivar empresa:', err);

      setError(
        err.message || 'Não foi possível arquivar esta empresa.'
      );

    } finally {
      setActionBusy(false);
    }
  }

  async function handleRestore() {
    if (!selected || !selected.archived_at) return;

    const reason = window.prompt(
      'Indique o motivo da restauração da empresa:'
    );

    if (reason === null) return;

    if (reason.trim().length < 5) {
      setError('O motivo da restauração deve ter pelo menos 5 caracteres.');
      return;
    }

    if (!window.confirm(
      `Confirma a restauração da empresa ${selected.name}?`
    )) return;

    setActionBusy(true);
    setError('');
    setActionMsg('');

    try {
      const { error } = await supabase.rpc(
        'restore_archived_company',
        {
          target_company: selected.id,
          restore_note: reason.trim()
        }
      );

      if (error) throw error;

      await refreshSelected(selected.id);
      await loadHistory(selected.id);

      setActionMsg(
        'Empresa restaurada com sucesso.'
      );

    } catch (err) {
      console.error('Erro ao restaurar empresa:', err);

      setError(
        err.message || 'Não foi possível restaurar esta empresa.'
      );

    } finally {
      setActionBusy(false);
    }
  }

  useEffect(() => {
    loadCompanies();
  }, []);

  const activeCompanies = companies.filter(
    company => !company.archived_at
  );

  const archivedCompanies = companies.filter(
    company => Boolean(company.archived_at)
  );

  const filteredCompanies = companies.filter(company => {
    const term = search.toLowerCase();

    const matchesSearch =
      (company.name || '').toLowerCase().includes(term) ||
      (company.trade_name || '').toLowerCase().includes(term) ||
      (company.nuit || '').toLowerCase().includes(term) ||
      (company.email || '').toLowerCase().includes(term);

    let matchesFilter = true;

    if (filter === 'archived') {
      matchesFilter = Boolean(company.archived_at);
    } else if (filter !== 'all') {
      matchesFilter =
        !company.archived_at &&
        company.status === filter;
    } else {
      matchesFilter = !company.archived_at;
    }

    return matchesSearch && matchesFilter;
  });

  const count = status =>
    activeCompanies.filter(
      company => company.status === status
    ).length;

  function statusLabel(status) {
    const labels = {
      active: 'Activa',
      pending: 'Pendente',
      suspended: 'Suspensa',
      rejected: 'Rejeitada'
    };

    return labels[status] || status || 'Não definido';
  }

  function formatDate(date) {
    if (!date) return 'Não disponível';

    return new Date(date).toLocaleDateString('pt-PT');
  }

  function Status({ value }) {
    return (
      <span className={`company-status ${value || 'unknown'}`}>
        {statusLabel(value)}
      </span>
    );
  }

  return (
    <section className="companies-module">

      {!selected ? (
        <>
          <div className="heading">
            <div>
              <p className="eyebrow">GESTÃO DA PLATAFORMA</p>

              <h1>Empresas</h1>

              <p className="muted">
                Consulte e acompanhe as empresas registadas na XAVISSA.
              </p>
            </div>

            <button
              className="refresh-button"
              onClick={loadCompanies}
              disabled={loading}
            >
              <RefreshCw size={16} />
              Actualizar
            </button>
          </div>

          <div className="company-summary">
            <article>
              <Building2 size={20} />
              <small>Total de empresas</small>
              <strong>{loading ? '...' : activeCompanies.length}</strong>
            </article>

            <article>
              <ShieldCheck size={20} />
              <small>Activas</small>
              <strong>{loading ? '...' : count('active')}</strong>
            </article>

            <article>
              <Activity size={20} />
              <small>Pendentes</small>
              <strong>{loading ? '...' : count('pending')}</strong>
            </article>

            <article>
              <LockKeyhole size={20} />
              <small>Suspensas</small>
              <strong>{loading ? '...' : count('suspended')}</strong>
            </article>

            <article>
              <Package size={20} />
              <small>Arquivadas</small>
              <strong>{loading ? '...' : archivedCompanies.length}</strong>
            </article>
          </div>

          <div className="company-toolbar">
            <div className="company-search">
              <Search size={18} />

              <input
                type="search"
                placeholder="Pesquisar por nome, NUIT ou email..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>

            <select
              value={filter}
              onChange={e => setFilter(e.target.value)}
            >
              <option value="all">Empresas em operação</option>
              <option value="active">Activas</option>
              <option value="pending">Pendentes</option>
              <option value="suspended">Suspensas</option>
              <option value="rejected">Rejeitadas</option>
              <option value="archived">Arquivo de empresas</option>
            </select>
          </div>

          {error && (
            <div className="notice" role="alert">
              {error}
            </div>
          )}

          <div className="company-list">
            {loading ? (
              <div className="empty-state">
                A carregar empresas...
              </div>
            ) : filteredCompanies.length === 0 ? (
              <div className="empty-state">
                <Building2 size={32} />

                <strong>Nenhuma empresa encontrada</strong>

                <p>
                  Não existem resultados para os critérios seleccionados.
                </p>
              </div>
            ) : (
              filteredCompanies.map(company => (
                <article className="company-card" key={company.id}>
                  <div className="company-avatar">
                    {company.logo_url ? (
                      <img src={company.logo_url} alt="" />
                    ) : (
                      <Building2 size={24} />
                    )}
                  </div>

                  <div className="company-info">
                    <strong>
                      {company.trade_name || company.name}
                    </strong>

                    <small>{company.name}</small>

                    <div className="company-meta">
                      <span>
                        NUIT: {company.nuit || 'Não indicado'}
                      </span>

                      <span>
                        {company.province || 'Província não indicada'}
                      </span>
                    </div>

                    {company.archived_at ? (
                      <span className="company-status suspended">
                        Arquivada
                      </span>
                    ) : (
                      <Status value={company.status} />
                    )}
                  </div>

                  <button
                    className="company-open"
                    onClick={() => loadCompanyDetails(company)}
                    aria-label="Consultar empresa"
                  >
                    <ChevronRight size={21} />
                  </button>
                </article>
              ))
            )}
          </div>

          <p className="company-count">
            {loading
              ? 'A consultar registos...'
              : `${filteredCompanies.length} empresa(s) apresentada(s)`}
          </p>
        </>
      ) : (
        <>
          <button
            className="back-button"
            onClick={() => {
              setSelected(null);
              setError('');
              setActionMsg('');
            }}
          >
            <ArrowLeft size={17} />
            Voltar às empresas
          </button>

          <div className="company-detail-heading">
            <div className="company-avatar large">
              {selected.logo_url ? (
                <img src={selected.logo_url} alt="" />
              ) : (
                <Building2 size={30} />
              )}
            </div>

            <div>
              <p className="eyebrow">FICHA DA EMPRESA</p>

              <h1>{selected.trade_name || selected.name}</h1>

              {selected.archived_at ? (
                <span className="company-status suspended">
                  Arquivada
                </span>
              ) : (
                <Status value={selected.status} />
              )}
            </div>
          </div>

          {error && (
            <div className="notice" role="alert">
              {error}
            </div>
          )}

          <section className="panel company-detail-panel">
            <h2>Informação geral</h2>

            <div className="company-fields">
              <div>
                <small>Nome legal</small>
                <strong>{selected.name}</strong>
              </div>

              <div>
                <small>Nome comercial</small>
                <strong>{selected.trade_name || 'Não indicado'}</strong>
              </div>

              <div>
                <small>NUIT</small>
                <strong>{selected.nuit || 'Não indicado'}</strong>
              </div>

              <div>
                <small>Categoria</small>
                <strong>{selected.category || 'Não indicada'}</strong>
              </div>

              <div>
                <small>Email</small>
                <strong>{selected.email || 'Não indicado'}</strong>
              </div>

              <div>
                <small>Telefone</small>
                <strong>{selected.phone || 'Não indicado'}</strong>
              </div>

              <div>
                <small>País</small>
                <strong>{selected.country || 'Não indicado'}</strong>
              </div>

              <div>
                <small>Província</small>
                <strong>{selected.province || 'Não indicada'}</strong>
              </div>

              <div>
                <small>Distrito</small>
                <strong>{selected.district || 'Não indicado'}</strong>
              </div>

              <div>
                <small>Endereço</small>
                <strong>{selected.address || 'Não indicado'}</strong>
              </div>

              <div>
                <small>Taxa de IVA</small>
                <strong>
                  {selected.vat_rate == null
                    ? 'Não indicado'
                    : `${selected.vat_rate}%`}
                </strong>
              </div>

              <div>
                <small>Data de registo</small>
                <strong>{formatDate(selected.created_at)}</strong>
              </div>
            </div>
          </section>

          <section className="panel company-detail-panel">
            <h2>
              <Building size={19} />
              Filiais ({branches.length})
            </h2>

            {detailLoading ? (
              <p className="muted">A carregar filiais...</p>
            ) : branches.length === 0 ? (
              <p className="muted">
                Não existem filiais disponíveis.
              </p>
            ) : (
              <div className="related-list">
                {branches.map(branch => (
                  <div key={branch.id} className="related-item">
                    <div>
                      <strong>{branch.name}</strong>

                      <small>
                        {branch.code || 'Sem código'} · {branch.address || 'Sem endereço'}
                      </small>
                    </div>

                    <div className="related-tags">
                      {branch.is_main && <span>Principal</span>}
                      <Status value={branch.status} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="panel company-detail-panel">
            <h2>
              <UsersRound size={19} />
              Gestores e colaboradores ({members.length})
            </h2>

            {detailLoading ? (
              <p className="muted">A carregar membros...</p>
            ) : members.length === 0 ? (
              <p className="muted">
                Não existem membros disponíveis.
              </p>
            ) : (
              <div className="related-list">
                {members.map(member => (
                  <div key={member.id} className="related-item">
                    <div>
                      <strong>
                        {member.is_primary_manager
                          ? 'Gestor principal'
                          : 'Membro da empresa'}
                      </strong>

                      <small>
                        Utilizador: {member.user_id}
                      </small>

                      <small>
                        Associação criada: {formatDate(member.created_at)}
                      </small>
                    </div>

                    <div className="related-tags">
                      <Status value={member.status} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="panel company-detail-panel">
            <h2>Situação administrativa</h2>

            <div className="company-fields">
              <div>
                <small>Estado</small>
                <strong>{statusLabel(selected.status)}</strong>
              </div>

              <div>
                <small>Data de aprovação</small>
                <strong>{formatDate(selected.approved_at)}</strong>
              </div>

              <div>
                <small>Motivo de rejeição</small>
                <strong>
                  {selected.rejection_reason || 'Não aplicável'}
                </strong>
              </div>

              <div>
                <small>Motivo de suspensão</small>
                <strong>
                  {selected.suspension_reason || 'Não aplicável'}
                </strong>
              </div>

              <div>
                <small>Data de arquivo</small>
                <strong>
                  {formatDate(selected.archived_at)}
                </strong>
              </div>

              <div>
                <small>Motivo de arquivo</small>
                <strong>
                  {selected.archive_reason || 'Não aplicável'}
                </strong>
              </div>
            </div>

            {actionMsg && (
              <div className="notice" role="status">
                {actionMsg}
              </div>
            )}

            {selected.archived_at ? (
              <div style={{ marginTop: '24px', display: 'grid', gap: '12px' }}>
                <h3>Empresa arquivada</h3>

                <p className="muted">
                  Esta empresa encontra-se no arquivo administrativo.
                  Os seus dados continuam preservados.
                </p>

                <button
                  className="primary"
                  onClick={handleRestore}
                  disabled={actionBusy}
                >
                  {actionBusy ? 'A processar...' : 'Restaurar empresa'}
                </button>
              </div>
            ) : (
              <div style={{ marginTop: '24px', display: 'grid', gap: '12px' }}>
                <h3>Acções administrativas</h3>

                {selected.status === 'pending' && (
                  <>
                    <button
                      className="primary"
                      onClick={handleApprove}
                      disabled={actionBusy}
                    >
                      {actionBusy
                        ? 'A processar...'
                        : 'Aprovar candidatura'}
                    </button>

                    <label htmlFor="rejectionNote">
                      Motivo da rejeição
                    </label>

                    <textarea
                      id="rejectionNote"
                      value={rejectionNote}
                      onChange={e => setRejectionNote(e.target.value)}
                      placeholder="Explique claramente o motivo da rejeição..."
                      rows={4}
                      disabled={actionBusy}
                      style={{
                        width: '100%',
                        padding: '14px',
                        borderRadius: '12px',
                        border: '1px solid #dce3dc',
                        resize: 'vertical',
                        font: 'inherit'
                      }}
                    />

                    <button
                      type="button"
                      onClick={handleReject}
                      disabled={
                        actionBusy ||
                        rejectionNote.trim().length < 5
                      }
                      style={{
                        padding: '14px',
                        borderRadius: '12px',
                        border: '1px solid #b42318',
                        color: '#b42318',
                        background: '#fff',
                        fontWeight: 'bold',
                        cursor: 'pointer',
                        opacity: actionBusy ||
                          rejectionNote.trim().length < 5
                          ? 0.5
                          : 1
                      }}
                    >
                      Rejeitar candidatura
                    </button>
                  </>
                )}

                {selected.status === 'active' && (
                  <button
                    type="button"
                    onClick={() => handleStatusChange('suspended')}
                    disabled={actionBusy}
                    style={{
                      padding: '14px',
                      borderRadius: '12px',
                      border: '1px solid #b42318',
                      color: '#b42318',
                      background: '#fff',
                      fontWeight: 'bold'
                    }}
                  >
                    {actionBusy ? 'A processar...' : 'Suspender empresa'}
                  </button>
                )}

                {selected.status === 'suspended' && (
                  <button
                    className="primary"
                    onClick={() => handleStatusChange('active')}
                    disabled={actionBusy}
                  >
                    {actionBusy ? 'A processar...' : 'Reactivar empresa'}
                  </button>
                )}

                {selected.status !== 'pending' && (
                  <button
                    type="button"
                    onClick={handleArchive}
                    disabled={actionBusy}
                    style={{
                      padding: '14px',
                      borderRadius: '12px',
                      border: '1px solid #b7791f',
                      color: '#8a5a12',
                      background: '#fff',
                      fontWeight: 'bold'
                    }}
                  >
                    {actionBusy ? 'A processar...' : 'Arquivar empresa'}
                  </button>
                )}
              </div>
            )}
          </section>

          <section className="panel company-detail-panel">
            <h2>
              <Activity size={19} />
              Histórico administrativo
            </h2>

            {historyLoading ? (
              <p className="muted">
                A carregar histórico...
              </p>
            ) : history.length === 0 ? (
              <p className="muted">
                Não existem registos de auditoria disponíveis.
              </p>
            ) : (
              <div className="related-list">
                {history.map((item, index) => (
                  <div
                    key={item.id || index}
                    className="related-item"
                  >
                    <div>
                      <strong>
                        {(item.action || 'Acção administrativa')
                          .replaceAll('_', ' ')}
                      </strong>

                      <small>
                        Administrador: {item.user_id || 'Não identificado'}
                      </small>

                      <small>
                        Data: {formatDate(item.created_at)}
                      </small>

                      {item.reason && (
                        <small>
                          Motivo: {item.reason}
                        </small>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </section>
  );
}

/* GESTÃO ADMINISTRATIVA DE UTILIZADORES DA PLATAFORMA */

function Utilizadores() {
  const [users, setUsers] = useState([]);
  const [memberships, setMemberships] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [selected, setSelected] = useState(null);
  const [history, setHistory] = useState([]);
  const [search, setSearch] = useState('');
  const [view, setView] = useState('all');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function loadUsers() {
    if (!supabase || !isSupabaseConfigured) {
      setError('Ligação ao Supabase não configurada.');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const [usersResult, membersResult, companiesResult] = await Promise.all([
        supabase.from('user_profiles')
          .select('id, full_name, phone, avatar_url, platform_role, account_status, created_at, updated_at')
          .order('created_at', { ascending: false }),
        supabase.from('company_members')
          .select('id, company_id, user_id, status, is_primary_manager, created_at'),
        supabase.from('companies').select('id, name, trade_name, status')
      ]);
      if (usersResult.error) throw usersResult.error;
      if (membersResult.error) throw membersResult.error;
      if (companiesResult.error) throw companiesResult.error;
      setUsers(usersResult.data || []);
      setMemberships(membersResult.data || []);
      setCompanies(companiesResult.data || []);
      if (selected) setSelected((usersResult.data || []).find((u) => u.id === selected.id) || null);
    } catch (err) {
      console.error('Erro ao carregar utilizadores:', err);
      setError(err?.message || 'Não foi possível carregar os dados. Verifique as permissões RLS.');
    } finally {
      setLoading(false);
    }
  }

  async function loadUserHistory(userId) {
    setHistory([]);
    const { data, error: historyError } = await supabase
      .from('audit_logs')
      .select('id, action, entity_type, entity_id, old_data, new_data, reason, created_at, user_id')
      .eq('entity_id', userId)
      .order('created_at', { ascending: false }).limit(30);
    if (historyError) {
      console.warn('Histórico indisponível:', historyError);
      return;
    }
    setHistory(data || []);
  }

  useEffect(() => { loadUsers(); }, []);

  const counts = {
    all: users.length,
    pending: users.filter((u) => u.account_status === 'pending').length,
    approved: users.filter((u) => u.account_status === 'approved').length,
    suspended: users.filter((u) => u.account_status === 'suspended').length,
    admins: users.filter((u) => u.platform_role === 'platform_admin').length,
    members: memberships.length
  };

  const filteredUsers = users.filter((user) => {
    const term = search.trim().toLowerCase();
    const matchesSearch = !term || [user.full_name, user.phone, user.id, user.platform_role]
      .some((v) => String(v || '').toLowerCase().includes(term));
    let matchesView = true;
    if (['pending', 'approved', 'suspended'].includes(view)) matchesView = user.account_status === view;
    if (view === 'admins') matchesView = user.platform_role === 'platform_admin';
    if (view === 'members') matchesView = memberships.some((m) => m.user_id === user.id);
    return matchesSearch && matchesView;
  });

  async function handleAccountAction(action) {
    if (!selected || busy) return;

    const allowed = {
      approve: selected.account_status === 'pending',
      reject: selected.account_status === 'pending',
      suspend: selected.account_status === 'approved' && selected.platform_role !== 'platform_admin',
      reactivate: selected.account_status === 'suspended' && selected.platform_role !== 'platform_admin'
    };
    if (!allowed[action]) return;

    const prompts = {
      reject: 'Indique o motivo da rejeição (mínimo 5 caracteres):',
      suspend: 'Indique o motivo da suspensão (mínimo 5 caracteres):',
      reactivate: 'Indique o motivo da reactivação (mínimo 5 caracteres):'
    };
    let reason = null;
    if (prompts[action]) {
      reason = window.prompt(prompts[action]);
      if (reason === null) return;
      if (reason.trim().length < 5) {
        setError('O motivo deve ter pelo menos 5 caracteres.');
        return;
      }
    }

    const labels = { approve: 'aprovar', reject: 'rejeitar', suspend: 'suspender', reactivate: 'reactivar' };
    const verb = labels[action];
    if (!window.confirm(`Confirma que pretende ${verb} a conta de ${selected.full_name}?`)) return;
    
if (['reject', 'suspend', 'reactivate'].includes(action) && reason.trim().length < 5) {
  setError('Introduza um motivo com pelo menos cinco caracteres.');
  return;
}
    setBusy(true); setError(''); setMessage('');
    try {
      const rpcCalls = {
        approve: () => supabase.rpc('approve_user_account', { target_user: selected.id }),
        reject: () => supabase.rpc('reject_user_account', { target_user: selected.id, rejection_note: reason.trim() }),
        suspend: () => supabase.rpc('suspend_platform_user', { target_user: selected.id, suspension_reason: reason.trim() }),
        reactivate: () => supabase.rpc('reactivate_platform_user', { target_user: selected.id, reactivation_reason: reason.trim() })
      };
      const result = await rpcCalls[action]();
      if (result.error) throw result.error;
      const successMessages = {
        approve: 'Conta aprovada com sucesso.',
        reject: 'Conta rejeitada e colocada no estado suspenso.',
        suspend: 'Conta suspensa com sucesso.',
        reactivate: 'Conta reactivada com sucesso.'
      };
      setMessage(successMessages[action]);
      await loadUsers();
      await loadUserHistory(selected.id);
    } catch (err) {
      console.error(`Erro ao ${verb} conta:`, err);
      setError(err?.message || `Não foi possível ${verb} esta conta.`);
    } finally {
      setBusy(false);
    }
  }

  const formatDate = (value) => !value ? 'Não disponível' : new Intl.DateTimeFormat('pt-PT', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
  const statusLabel = (status) => ({ pending: 'Pendente', approved: 'Aprovada', suspended: 'Suspensa' })[status] || status || 'Desconhecido';
  const cardStyle = { background: '#fff', border: '1px solid #e5e7eb', borderRadius: 14, padding: 16, minWidth: 0 };
  const buttonStyle = { border: '1px solid #d1d5db', borderRadius: 9, padding: '9px 12px', background: '#fff', cursor: 'pointer', fontWeight: 600 };
  const tabs = [
    ['all', 'Todas as contas', counts.all], ['pending', 'Aprovação pendente', counts.pending],
    ['approved', 'Aprovadas', counts.approved], ['suspended', 'Suspensas/rejeitadas', counts.suspended],
    ['members', 'Com associações', counts.members], ['admins', 'Administradores', counts.admins]
  ];

  return (
    <section>
      <div className="heading" style={{ alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <div><p className="eyebrow">ADMINISTRAÇÃO DA PLATAFORMA</p><h1>Utilizadores</h1>
          <p className="muted">Administração das contas da plataforma e consulta das associações empresariais.</p></div>
        <button style={buttonStyle} onClick={loadUsers} disabled={loading}><RefreshCw size={15} style={{ verticalAlign: 'middle', marginRight: 6 }} />Actualizar</button>
      </div>
      {error && <div className="notice" role="alert">{error}</div>}
      {message && <div className="notice" role="status">{message}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))', gap: 12, margin: '18px 0' }}>
        {[
          ['Total de contas', counts.all], ['Aguardam aprovação', counts.pending],
          ['Aprovadas', counts.approved], ['Suspensas/rejeitadas', counts.suspended],
          ['Administradores', counts.admins], ['Associações empresariais', counts.members]
        ].map(([label, value]) => <div key={label} style={cardStyle}><small className="muted">{label}</small><div style={{ fontSize: 27, fontWeight: 750, marginTop: 5 }}>{loading ? '…' : value}</div></div>)}
      </div>

      <div style={{ ...cardStyle, marginBottom: 16 }}>
        <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 10, marginBottom: 10 }}>
          {tabs.map(([key, label, count]) => <button key={key} onClick={() => { setView(key); setSelected(null); setHistory([]); }} style={{ ...buttonStyle, flex: '0 0 auto', borderColor: view === key ? '#315b45' : '#d1d5db', background: view === key ? '#edf4ef' : '#fff', color: view === key ? '#244b37' : '#26352c' }}>{label} ({count})</button>)}
        </div>
        <div style={{ position: 'relative' }}><Search size={17} style={{ position: 'absolute', left: 11, top: 12, opacity: .55 }} />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Pesquisar por nome, telefone ou ID" aria-label="Pesquisar utilizadores" style={{ width: '100%', boxSizing: 'border-box', padding: '10px 12px 10px 36px', border: '1px solid #d1d5db', borderRadius: 9 }} />
        </div>
      </div>

      <style>{`
        .user-detail-backdrop {
          position: fixed;
          inset: 0;
          z-index: 1200;
          display: flex;
          justify-content: center;
          align-items: center;
          padding: 24px;
          background: rgba(15, 23, 18, .48);
          box-sizing: border-box;
        }
        .user-detail-panel {
          width: min(760px, 100%);
          max-height: min(88vh, 900px);
          overflow-y: auto;
          overscroll-behavior: contain;
          background: #fff;
          border: 1px solid #e5e7eb;
          border-radius: 18px;
          padding: 22px;
          box-sizing: border-box;
          overflow-wrap: anywhere;
          box-shadow: 0 20px 60px rgba(0, 0, 0, .2);
        }
        .user-detail-header {
          position: sticky;
          top: -22px;
          z-index: 2;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          margin: -22px -22px 18px;
          padding: 18px 22px;
          background: #fff;
          border-bottom: 1px solid #e5e7eb;
        }
        @media (max-width: 640px) {
          .user-detail-backdrop {
            display: block;
            padding: 0;
            background: #f3f5f3;
          }
          .user-detail-panel {
            width: 100%;
            height: 100dvh;
            max-height: 100dvh;
            min-height: 100vh;
            border: 0;
            border-radius: 0;
            padding: 18px 16px calc(24px + env(safe-area-inset-bottom));
            box-shadow: none;
          }
          .user-detail-header {
            top: -18px;
            margin: -18px -16px 18px;
            padding: 14px 16px;
          }
        }
      `}</style>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 16, alignItems: 'start' }}>
        <div style={cardStyle}>
          <h2 style={{ fontSize: 17, margin: '0 0 14px' }}>{tabs.find((t) => t[0] === view)?.[1] || 'Contas registadas'}</h2>
          {loading ? <p className="muted">A carregar utilizadores…</p> : filteredUsers.length === 0 ? <p className="muted">Não existem registos nesta categoria.</p> : (
            <div style={{ display: 'grid', gap: 8 }}>
              {filteredUsers.map((user) => {
                const userMemberships = memberships.filter((m) => m.user_id === user.id);
                return <button key={user.id} onClick={() => { setSelected(user); loadUserHistory(user.id); setMessage(''); setError(''); }} style={{ textAlign: 'left', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, padding: 12, border: selected?.id === user.id ? '2px solid #315b45' : '1px solid #e5e7eb', borderRadius: 10, background: selected?.id === user.id ? '#f3f7f4' : '#fff', cursor: 'pointer' }}>
                  <span style={{ minWidth: 0 }}><strong style={{ display: 'block', overflowWrap: 'anywhere' }}>{user.full_name || 'Sem nome'}</strong>
                    <small className="muted">{user.phone || 'Sem telefone'} · {user.platform_role}</small>
                    <small className="muted" style={{ display: 'block' }}>{userMemberships.length} associação(ões) · Registo: {formatDate(user.created_at)}</small>
                  </span><span style={{ whiteSpace: 'nowrap', fontSize: 12, fontWeight: 700 }}>{statusLabel(user.account_status)} <ChevronRight size={14} style={{ verticalAlign: 'middle' }} /></span>
                </button>;
              })}
            </div>
          )}
        </div>

        {selected && <div className="user-detail-backdrop" onClick={() => { setSelected(null); setHistory([]); }}>
          <section className="user-detail-panel" role="dialog" aria-modal="true" aria-labelledby="user-detail-title" onClick={(event) => event.stopPropagation()}>
          <div className="user-detail-header"><h2 id="user-detail-title" style={{ fontSize: 17, margin: 0 }}>Ficha do utilizador</h2><button style={buttonStyle} onClick={() => { setSelected(null); setHistory([]); }}>Fechar</button></div>
          <h3>{selected.full_name}</h3><p className="muted" style={{ fontSize: 12 }}>ID: {selected.id}</p>
          <div style={{ display: 'grid', gap: 8, fontSize: 14 }}>
            <div><b>Telefone:</b> {selected.phone || 'Não indicado'}</div><div><b>Função na plataforma:</b> {selected.platform_role}</div>
            <div><b>Estado:</b> {statusLabel(selected.account_status)}</div><div><b>Registado em:</b> {formatDate(selected.created_at)}</div><div><b>Última actualização:</b> {formatDate(selected.updated_at)}</div>
          </div>
          {selected.account_status === 'pending' && <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 16 }}>
            <button className="primary" disabled={busy} onClick={() => handleAccountAction('approve')}>{busy ? 'A processar…' : 'Aprovar conta'}</button>
            <button style={{ ...buttonStyle, color: '#9b2525' }} disabled={busy} onClick={() => handleAccountAction('reject')}>Rejeitar</button>
          </div>}
          {selected.account_status === 'approved' && selected.platform_role !== 'platform_admin' && <div style={{ marginTop: 16 }}>
            <button style={{ ...buttonStyle, color: '#9b2525', borderColor: '#e5b8b8' }} disabled={busy} onClick={() => handleAccountAction('suspend')}>{busy ? 'A processar…' : 'Suspender conta'}</button>
          </div>}
          {selected.account_status === 'suspended' && selected.platform_role !== 'platform_admin' && <div style={{ marginTop: 16 }}>
            <button className="primary" disabled={busy} onClick={() => handleAccountAction('reactivate')}>{busy ? 'A processar…' : 'Reactivar conta'}</button>
            <p className="muted" style={{ marginTop: 8, fontSize: 12 }}>A reactivação só será aceite se o histórico confirmar uma suspensão administrativa, e não uma rejeição do registo inicial.</p>
          </div>}
          {selected.platform_role === 'platform_admin' && <p className="muted" style={{ marginTop: 14 }}>Conta administrativa protegida. As operações de suspensão e reactivação não estão disponíveis nesta ficha.</p>}
          <hr style={{ border: 0, borderTop: '1px solid #e5e7eb', margin: '18px 0' }} /><h3 style={{ fontSize: 15 }}>Associações empresariais</h3>
          {memberships.filter((m) => m.user_id === selected.id).length === 0 ? <p className="muted">Sem associações registadas.</p> : <div style={{ display: 'grid', gap: 9 }}>
            {memberships.filter((m) => m.user_id === selected.id).map((membership) => { const company = companies.find((c) => c.id === membership.company_id); return <div key={membership.id} style={{ padding: 10, background: '#f8faf9', borderRadius: 9 }}>
              <strong>{company?.trade_name || company?.name || 'Empresa não identificada'}</strong><small className="muted" style={{ display: 'block' }}>{membership.is_primary_manager ? 'Gestor principal' : 'Colaborador/membro'} · Associação: {membership.status}</small><small className="muted" style={{ display: 'block' }}>Empresa: {company?.status || 'Estado indisponível'}</small>
            </div>; })}
          </div>}
          <hr style={{ border: 0, borderTop: '1px solid #e5e7eb', margin: '18px 0' }} /><h3 style={{ fontSize: 15 }}>Histórico administrativo</h3>
          {history.length === 0 ? <p className="muted">Sem registos de auditoria associados ou histórico indisponível.</p> : <div style={{ display: 'grid', gap: 9 }}>{history.map((entry) => <div key={entry.id} style={{ padding: 9, background: '#f8faf9', borderRadius: 8 }}><strong>{String(entry.action || 'Operação').replaceAll('_', ' ')}</strong><small className="muted" style={{ display: 'block' }}>{formatDate(entry.created_at)}</small>{entry.reason && <small className="muted" style={{ display: 'block' }}>Motivo: {entry.reason}</small>}</div>)}</div>}
          </section>
        </div>}
      </div>
      <p className="muted" style={{ fontSize: 12, marginTop: 14 }}>Esta área administra contas da plataforma e permite consultar associações. A gestão diária de colaboradores, cargos e permissões continua no ambiente de cada empresa. A suspensão e reactivação utilizam operações administrativas próprias e não alteram as associações dos membros nas empresas.</p>
    </section>
  );
}
/* ADMINISTRAÇÃO PRINCIPAL DA PLATAFORMA */

function AdministracaoPrincipal() {
  const [admin, setAdmin] = useState(null);
  const [candidates, setCandidates] = useState([]);
  const [history, setHistory] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const card = {
    background: '#fff',
    border: '1px solid #e5e7eb',
    borderRadius: 14,
    padding: 18,
    minWidth: 0
  };

  function formatDate(value) {
    if (!value) return 'Não disponível';

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return 'Não disponível';
    }

    return new Intl.DateTimeFormat('pt-PT', {
      dateStyle: 'long',
      timeStyle: 'short'
    }).format(date);
  }

  async function loadAdministration(isRefresh = false) {
    if (!supabase || !isSupabaseConfigured) {
      setError('Ligação ao Supabase indisponível.');
      setLoading(false);
      return;
    }

    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError('');
    setMessage('');

    try {
      const [
        adminResult,
        candidatesResult,
        historyResult
      ] = await Promise.all([
        supabase.rpc('get_primary_admin_details'),
        supabase.rpc('get_platform_admin_candidates'),
        supabase.rpc('get_platform_admin_transfer_history')
      ]);

      if (adminResult.error) throw adminResult.error;
      if (candidatesResult.error) throw candidatesResult.error;
      if (historyResult.error) throw historyResult.error;

      const adminData = Array.isArray(adminResult.data)
        ? adminResult.data[0]
        : adminResult.data;

      setAdmin(adminData || null);
      setCandidates(candidatesResult.data || []);
      setHistory(historyResult.data || []);

      setMessage('Informações administrativas actualizadas.');

    } catch (err) {
      console.error(
        'Erro ao carregar Administração Principal:',
        err
      );

      setError(
        err?.message ||
        'Não foi possível carregar os dados administrativos.'
      );

    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    loadAdministration();

    // Não deixar actualizações de estado após desmontagem.
    return () => {};
  }, []);

  return (
    <section>
      <div className="heading">
        <div>
          <p className="eyebrow">
            SEGURANÇA E GOVERNAÇÃO
          </p>

          <h1>Administração Principal</h1>

          <p className="muted">
            Gestão do titular máximo da administração
            da plataforma XAVISSA.
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadAdministration(true)}
          disabled={loading || refreshing}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8
          }}
        >
          <RefreshCw size={16} />
          {refreshing ? 'A actualizar...' : 'Actualizar'}
        </button>
      </div>

      {error && (
        <div className="notice" role="alert">
          {error}
        </div>
      )}

      {message && !error && (
        <div className="secure" role="status">
          <ShieldCheck size={16} />
          {message}
        </div>
      )}

      {/* ADMINISTRADOR PRINCIPAL ACTUAL */}

      <section style={{ ...card, marginBottom: 18 }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          marginBottom: 15
        }}>
          <ShieldCheck size={23} />

          <h2 style={{ margin: 0, fontSize: 18 }}>
            Administrador Principal actual
          </h2>
        </div>

        {loading ? (
          <p className="muted">
            A carregar os dados...
          </p>
        ) : admin ? (
          <div style={{
            display: 'grid',
            gridTemplateColumns:
              'repeat(auto-fit, minmax(190px, 1fr))',
            gap: 16
          }}>
            <div>
              <small className="muted">Nome completo</small>
              <strong style={{ display: 'block', marginTop: 5 }}>
                {admin.full_name || 'Nome não disponível'}
              </strong>
            </div>

            <div>
              <small className="muted">Email</small>
              <strong style={{
                display: 'block',
                marginTop: 5,
                overflowWrap: 'anywhere'
              }}>
                {admin.email || 'Não disponível'}
              </strong>
            </div>

            <div>
              <small className="muted">Estado</small>
              <strong style={{
                display: 'block',
                marginTop: 5,
                color: admin.status === 'active'
                  ? '#15803d'
                  : '#b45309'
              }}>
                {admin.status === 'active'
                  ? 'Activo'
                  : admin.status || 'Indisponível'}
              </strong>
            </div>

            <div>
              <small className="muted">Nomeação</small>
              <strong style={{ display: 'block', marginTop: 5 }}>
                {formatDate(admin.appointed_at)}
              </strong>
            </div>
          </div>
        ) : (
          <p className="muted">
            Não foi possível identificar o Administrador Principal.
          </p>
        )}
      </section>

      {/* CANDIDATOS ELEGÍVEIS */}

      <section style={{ ...card, marginBottom: 18 }}>
        <h2 style={{ fontSize: 18 }}>
          Candidatos elegíveis
        </h2>

        <p className="muted">
          Contas aprovadas, com email confirmado e
          sem nomeação administrativa anterior.
        </p>

        {loading ? (
          <p className="muted">
            A consultar candidatos...
          </p>
        ) : candidates.length === 0 ? (
          <div className="notice">
            Não existem candidatos elegíveis neste momento.
          </div>
        ) : (
          <div style={{
            display: 'grid',
            gridTemplateColumns:
              'repeat(auto-fit, minmax(230px, 1fr))',
            gap: 12
          }}>
            {candidates.map(candidate => (
              <article
                key={candidate.user_id}
                style={{
                  border: '1px solid #e5e7eb',
                  borderRadius: 12,
                  padding: 15
                }}
              >
                <strong>
                  {candidate.full_name || 'Nome não disponível'}
                </strong>

                <p className="muted" style={{
                  overflowWrap: 'anywhere'
                }}>
                  {candidate.email}
                </p>

                <small className="muted">
                  Telefone: {candidate.phone || 'Não disponível'}
                </small>

                <small className="muted" style={{
                  display: 'block',
                  marginTop: 8
                }}>
                  Conta criada: {formatDate(candidate.created_at)}
                </small>

                <div className="secure" style={{ marginTop: 12 }}>
                  <ShieldCheck size={15} />
                  Elegível
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* TRANSFERÊNCIA */}

      <section style={{ ...card, marginBottom: 18 }}>
        <h2 style={{ fontSize: 18 }}>
          Transferência da Administração Principal
        </h2>

        <p className="muted">
          A plataforma possui uma função protegida para
          transferir a titularidade para outro administrador.
        </p>

        <div className="notice">
          A transferência está preparada na base de dados,
          mas permanece desactivada nesta fase de desenvolvimento.
          Nenhuma alteração ao Administrador Principal actual
          será efectuada através desta interface.
        </div>

        <button
          type="button"
          disabled
          style={{
            marginTop: 12,
            opacity: 0.55,
            cursor: 'not-allowed'
          }}
        >
          Transferência indisponível nesta fase
        </button>
      </section>

      {/* HISTÓRICO */}

      <section style={card}>
        <h2 style={{ fontSize: 18 }}>
          Histórico de transferências
        </h2>

        <p className="muted">
          Registo histórico das mudanças de titularidade
          da Administração Principal.
        </p>

        {loading ? (
          <p className="muted">
            A carregar histórico...
          </p>
        ) : history.length === 0 ? (
          <div className="notice">
            Ainda não existem transferências registadas.
          </div>
        ) : (
          <div style={{ display: 'grid', gap: 12 }}>
            {history.map(item => (
              <article
                key={item.id}
                style={{
                  padding: 14,
                  border: '1px solid #e5e7eb',
                  borderRadius: 10
                }}
              >
                <div style={{ marginBottom: 10 }}>
                  <strong>
                    Transferência de Administração
                  </strong>

                  <small className="muted" style={{
                    display: 'block',
                    marginTop: 5
                  }}>
                    {formatDate(item.transferred_at)}
                  </small>
                </div>

                <p>
                  <strong>Administrador anterior:</strong>{' '}
                  {item.previous_admin_name || 'Não disponível'}
                </p>

                <p className="muted">
                  {item.previous_admin_email || ''}
                </p>

                <p>
                  <strong>Novo administrador:</strong>{' '}
                  {item.new_admin_name || 'Não disponível'}
                </p>

                <p className="muted">
                  {item.new_admin_email || ''}
                </p>

                <div className="notice">
                  <strong>Motivo:</strong> {item.reason}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <p className="muted" style={{
        fontSize: 12,
        marginTop: 15
      }}>
        A titularidade da Administração Principal é protegida
        por funções administrativas específicas e registos
        de auditoria no Supabase.
      </p>
    </section>
  );
}
/* CENTRO ADMINISTRATIVO DE SISTEMAS */
function AiSubmitterManagement() {
  const cardBase = { borderRadius: 16, padding: 18, minWidth: 0, boxSizing: 'border-box', background: '#081326', color: '#f8fafc' };
  const fieldStyle = { width: '100%', boxSizing: 'border-box', padding: 11, border: '1px solid #64748b', borderRadius: 9, font: 'inherit', background: '#0f1e33', color: '#f8fafc' };
  const lightButton = { border: '1px solid #475569', borderRadius: 10, padding: '10px 13px', background: '#12213a', color: '#f8fafc', fontWeight: 700, cursor: 'pointer', font: 'inherit' };
  const primaryButton = { ...lightButton, background: '#14532d', border: '1px solid #22c55e' };
  const [rows, setRows] = useState([]);
  const [userId, setUserId] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  const loadSubmitters = async () => {
    if (!supabase) return;
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('ai_admin_submitters')
        .select('user_id,status,granted_by,granted_at,updated_at')
        .order('granted_at', { ascending: false });
      if (error) throw error;
      setRows(data || []);
    } catch (error) {
      setMessage({ type: 'error', text: error?.message || 'Não foi possível consultar os submissors. Confirme se a migração foi aprovada e aplicada.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadSubmitters(); }, []);

  const grant = async event => {
    event.preventDefault();
    const target = userId.trim();
    const justification = reason.trim();
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(target)) {
      setMessage({ type: 'error', text: 'Introduza um UUID válido da conta já aprovada.' });
      return;
    }
    if (justification.length < 5 || justification.length > 1000) {
      setMessage({ type: 'error', text: 'A justificação deve ter entre 5 e 1000 caracteres.' });
      return;
    }
    setBusy(true);
    setMessage({ type: '', text: '' });
    try {
      const { data, error } = await supabase.rpc('grant_ai_admin_submitter', {
        p_user_id: target,
        p_reason: justification
      });
      if (error) throw error;
      if (data?.success !== true) throw new Error('O servidor não confirmou a atribuição do papel.');
      setUserId('');
      setReason('');
      setMessage({ type: 'success', text: 'Papel de submissor atribuído. Nenhum agente foi activado.' });
      await loadSubmitters();
    } catch (error) {
      setMessage({ type: 'error', text: error?.message || 'Não foi possível atribuir o papel.' });
    } finally {
      setBusy(false);
    }
  };

  const changeStatus = async (row, status) => {
    const justification = window.prompt('Justificação obrigatória para esta alteração (mínimo 5 caracteres):');
    if (!justification || justification.trim().length < 5) return;
    setBusy(true);
    setMessage({ type: '', text: '' });
    try {
      const { data, error } = await supabase.rpc('set_ai_admin_submitter_status', {
        p_user_id: row.user_id,
        p_status: status,
        p_reason: justification.trim()
      });
      if (error) throw error;
      if (data?.success !== true) throw new Error('O servidor não confirmou a alteração do papel.');
      setMessage({ type: 'success', text: 'Estado do papel actualizado e auditado.' });
      await loadSubmitters();
    } catch (error) {
      setMessage({ type: 'error', text: error?.message || 'Não foi possível alterar o estado.' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section style={{ ...cardBase, margin: '18px 0', display: 'grid', gap: 12 }}>
      <div>
        <h3 style={{ margin: '0 0 5px' }}>Administradores Secundários de IA</h3>
        <p style={{ margin: 0, color: '#cbd5e1', fontSize: 13, lineHeight: 1.5 }}>
          Atribua a uma conta aprovada a permissão limitada de submeter propostas. Este papel não concede acesso de Administrador Principal nem autoriza a execução ou activação de agentes.
        </p>
      </div>
      <form onSubmit={grant} style={{ display: 'grid', gap: 9 }}>
        <label style={{ display: 'grid', gap: 5 }}>UUID da conta aprovada
          <input required value={userId} onChange={event => setUserId(event.target.value)} placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx" style={fieldStyle} />
        </label>
        <label style={{ display: 'grid', gap: 5 }}>Justificação da atribuição
          <textarea required minLength={5} maxLength={1000} rows={2} value={reason} onChange={event => setReason(event.target.value)} style={fieldStyle} />
        </label>
        <button type="submit" style={primaryButton} disabled={busy}> {busy ? 'A processar...' : 'Atribuir papel de submissor'} </button>
      </form>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <strong>Contas com papel atribuído</strong>
        <button type="button" style={lightButton} onClick={loadSubmitters} disabled={loading || busy}>{loading ? 'A consultar...' : 'Actualizar lista'}</button>
      </div>
      {rows.length ? rows.map(row => (
        <article key={row.user_id} style={{ padding: 11, border: '1px solid #40536b', borderRadius: 9, display: 'grid', gap: 7 }}>
          <strong style={{ overflowWrap: 'anywhere' }}>{row.user_id}</strong>
          <small style={{ color: '#cbd5e1' }}>Estado: {row.status} · Atribuído em: {row.granted_at ? new Date(row.granted_at).toLocaleString() : '—'}</small>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
            {row.status !== 'active' && <button type="button" style={lightButton} disabled={busy} onClick={() => changeStatus(row, 'active')}>Reactivar</button>}
            {row.status === 'active' && <button type="button" style={lightButton} disabled={busy} onClick={() => changeStatus(row, 'suspended')}>Suspender</button>}
            {row.status !== 'revoked' && <button type="button" style={{ ...lightButton, border: '1px solid #b45309' }} disabled={busy} onClick={() => changeStatus(row, 'revoked')}>Revogar</button>}
          </div>
        </article>
      )) : <p style={{ margin: 0, color: '#cbd5e1', fontSize: 13 }}>{loading ? 'A carregar...' : 'Nenhum Administrador Secundário de IA foi atribuído a esta plataforma.'}</p>}
      {message.text && <div role="status" style={{ padding: 10, borderRadius: 8, border: '1px solid #64748b', color: message.type === 'error' ? '#fca5a5' : '#86efac' }}>{message.text}</div>}
      <small style={{ color: '#fbbf24' }}>A estrutura de permissões está disponível. Ainda não existe nenhuma conta com este papel; a atribuição exige uma decisão administrativa justificada.</small>
    </section>
  );
}

function Sistemas() {
  // Os agentes e produtos demonstrativos foram retirados. Os catálogos oficiais
  // serão alimentados apenas por registos remotos validados.
  const products = [];
  const aiFeatures = [
    { id: 'providers', name: 'Fornecedores', description: 'Registar fornecedores e gerir credenciais de ligação.', icon: Building2, detail: 'A gestão de fornecedores utiliza a infraestrutura ai-admin e o Vault. A ligação OpenAI foi validada anteriormente; este indicador não representa uma execução de agentes.' },
    { id: 'models', name: 'Modelos', description: 'Organizar modelos, capacidades e fornecedor associado.', icon: Package, detail: 'O catálogo de modelos deverá guardar o fornecedor, identificador do modelo, capacidades, limites e estado.' },
    { id: 'model-lab', name: 'Laboratório de IA', description: 'Testar modelos com pedidos reais antes de os associar aos agentes.', icon: FlaskConical, detail: 'Executar testes controlados de inferência, observar respostas e métricas, sem activar agentes.' },
    { id: 'agents', name: 'Agentes', description: 'Criar, personalizar e gerir agentes administrativos.', icon: Bot, detail: 'Crie agentes personalizados, defina instruções e associe-os aos produtos XAVISSA.' },
    { id: 'associations', name: 'Associações', description: 'Ligar agentes a sistemas e módulos autorizados.', icon: Settings, detail: 'As associações ligam os agentes aos produtos e módulos do catálogo. A execução exige permissões e APIs próprias.' },
    { id: 'tools', name: 'Ferramentas e integrações', description: 'Definir operações que cada agente pode executar.', icon: Wrench, detail: 'As ferramentas devem ser registadas com permissões explícitas e limites de utilização.' },
    { id: 'knowledge', name: 'Conhecimento e documentos', description: 'Gerir fontes documentais e conhecimento dos agentes.', icon: BookOpen, detail: 'Cada fonte de conhecimento deverá ter origem, proprietário, âmbito de acesso e estado de indexação.' },
    { id: 'costs', name: 'Consumo e custos', description: 'Acompanhar utilização, limites e custos dos modelos.', icon: ChartNoAxesCombined, detail: 'Os indicadores de custo só serão apresentados como reais depois da integração com os registos de consumo dos fornecedores.' },
    { id: 'security', name: 'Segurança e auditoria', description: 'Controlar permissões e registar atividades administrativas.', icon: ShieldCheck, detail: 'As operações devem respeitar o Administrador Principal, políticas RLS, auditoria e segregação dos dados.' },
    { id: 'monitoring', name: 'Monitorização', description: 'Acompanhar disponibilidade e falhas da infraestrutura IA.', icon: Activity, detail: 'A monitorização deverá distinguir conectividade do fornecedor, execução do modelo e execução de cada agente.' },
    { id: 'settings', name: 'Configurações', description: 'Definir parâmetros globais da XAVISSA AI Administração.', icon: Settings, detail: 'Configurações globais, políticas de encaminhamento e comportamento da coordenadora central.' }
  ];
  const systemFeatures = [
    { id: 'catalog', name: 'Catálogo de sistemas', description: 'Registar e manter produtos e plataformas oficiais.', icon: Package, detail: 'O catálogo é a fonte principal de produtos. A XAVISSA AI consulta este catálogo, mas não cria produtos nesta área.' },
    { id: 'modules', name: 'Módulos e funcionalidades', description: 'Organizar módulos, funcionalidades e dependências.', icon: Settings, detail: 'Cada módulo pertence a um produto e pode ter estado, versão, dependências e disponibilidade próprios.' },
    { id: 'companies', name: 'Empresas e disponibilização', description: 'Controlar produtos e módulos disponibilizados a cada empresa.', icon: Building2, detail: 'Atribuição de produtos, planos e módulos por empresa, com histórico e controlo de acesso.' },
    { id: 'versions', name: 'Versões e publicações', description: 'Acompanhar versões, atualizações e publicações.', icon: Archive, detail: 'Registo de versões, notas de atualização, compatibilidade e datas de publicação.' },
    { id: 'services', name: 'Estado dos serviços', description: 'Acompanhar disponibilidade técnica dos sistemas.', icon: Activity, detail: 'Estado, incidentes e disponibilidade dos serviços. Não substitui a monitorização específica dos fornecedores de IA.' }
  ];

  const [agents, setAgents] = useState([]);
  // Leitura da infraestrutura administrativa da IA. Nenhuma operação de escrita é executada aqui.
  const [remoteAi, setRemoteAi] = useState({ loading: true, error: '', data: {}, diagnostics: null });
  const [providerTest, setProviderTest] = useState({ loadingId: null, results: {} });
  const [providerFormOpen, setProviderFormOpen] = useState(false);
  const [providerEditingId, setProviderEditingId] = useState(null);
  const [providerForm, setProviderForm] = useState({ provider_code: '', provider_name: '', description: '', api_base_url: '', integration_type: 'api' });
  const [providerCredentialDrafts, setProviderCredentialDrafts] = useState({});
  const [providerCredentialStatus, setProviderCredentialStatus] = useState({});
  const [providerBusy, setProviderBusy] = useState(false);
  const [providerStatusBusyId, setProviderStatusBusyId] = useState(null);
  const [providerNotice, setProviderNotice] = useState({ type: '', message: '' });
  const [modelLookups, setModelLookups] = useState({});
  const [modelSearch, setModelSearch] = useState('');
  const [modelCategory, setModelCategory] = useState('all');
  const [selectedModelIds, setSelectedModelIds] = useState([]);
  const [modelTest, setModelTest] = useState({ providerId: '', modelId: '', prompt: 'Responde em português: apresenta-te brevemente e indica uma tarefa em que podes ajudar uma pequena empresa.', loading: false, result: null, error: '' });
  const invokeAiAdmin = async payload => {
    const { data, error } = await supabase.functions.invoke('ai-admin-', { body: payload });
    if (error) {
      let message = error.message || 'Não foi possível concluir a operação administrativa.';
      try {
        const response = error.context;
        if (response && typeof response.json === 'function') {
          const body = await response.json();
          message = body?.error || body?.message || message;
        }
      } catch {}
      throw new Error(message);
    }
    if (data?.success === false) throw new Error(data.error || data.message || 'A operação não foi confirmada.');
    return data;
  };
  const requirePrimaryAdmin = () => {
    if (!remoteAi.diagnostics?.authenticated || remoteAi.diagnostics?.primaryAdmin !== true) {
      throw new Error('É necessário iniciar sessão como Administrador Principal para gerir fornecedores.');
    }
  };
  const openProviderCreate = () => {
    setProviderEditingId(null);
    setProviderForm({ provider_code: '', provider_name: '', description: '', api_base_url: '', integration_type: 'api' });
    setProviderNotice({ type: '', message: '' });
    setProviderFormOpen(true);
  };
  const openProviderEdit = provider => {
    setProviderEditingId(provider.id);
    setProviderForm({ provider_code: provider.provider_code || '', provider_name: provider.provider_name || '', description: provider.description || '', api_base_url: provider.api_base_url || '', integration_type: provider.integration_type || 'api' });
    setProviderNotice({ type: '', message: '' });
    setProviderFormOpen(true);
  };
  const saveProvider = async event => {
    event?.preventDefault?.();
    try {
      requirePrimaryAdmin();
      const code = String(providerForm.provider_code || '').trim().toLowerCase();
      const name = String(providerForm.provider_name || '').trim();
      const endpoint = String(providerForm.api_base_url || '').trim();
      if (!providerEditingId && !/^[a-z0-9_-]{2,40}$/.test(code)) throw new Error('Use um código de 2 a 40 caracteres: letras minúsculas, números, hífen ou underscore.');
      if (name.length < 2 || name.length > 120) throw new Error('O nome deve ter entre 2 e 120 caracteres.');
      if (!endpoint || !/^https:\/\//i.test(endpoint)) throw new Error('Indique um endpoint HTTPS válido.');
      if ((providerForm.description || '').length > 500) throw new Error('A descrição não pode ultrapassar 500 caracteres.');
      setProviderBusy(true);
      setProviderNotice({ type: '', message: '' });
      if (providerEditingId) {
        await invokeAiAdmin({ action: 'update_provider', provider_id: providerEditingId, changes: { provider_name: name, description: providerForm.description.trim(), api_base_url: endpoint, integration_type: providerForm.integration_type } });
      } else {
        await invokeAiAdmin({ action: 'create_provider', provider_code: code, provider_name: name, description: providerForm.description.trim(), api_base_url: endpoint, integration_type: providerForm.integration_type });
      }
      await loadRemoteAi();
      setProviderFormOpen(false);
      setProviderNotice({ type: 'success', message: providerEditingId ? 'Dados do fornecedor atualizados.' : 'Fornecedor registado com estado inicial inativo.' });
    } catch (error) {
      setProviderNotice({ type: 'error', message: error?.message || 'Não foi possível guardar o fornecedor.' });
    } finally { setProviderBusy(false); }
  };
  const loadProviderCredentialStatus = async provider => {
    try {
      requirePrimaryAdmin();
      const data = await invokeAiAdmin({ action: 'get_provider_credential_status', provider_id: provider.id });
      setProviderCredentialStatus(current => ({ ...current, [provider.id]: data?.credential || null }));
    } catch (error) {
      setProviderNotice({ type: 'error', message: error?.message || 'Não foi possível consultar o estado da credencial.' });
    }
  };
  const saveProviderCredential = async provider => {
    try {
      requirePrimaryAdmin();
      const apiKey = String(providerCredentialDrafts[provider.id] || '').trim();
      if (apiKey.length < 10 || apiKey.length > 10000) throw new Error('A credencial deve conter entre 10 e 10000 caracteres.');
      setProviderBusy(true);
      setProviderNotice({ type: '', message: '' });
      const existing = providerCredentialStatus[provider.id];
      await invokeAiAdmin({ action: existing ? 'update_provider_credential' : 'save_provider_credential', provider_id: provider.id, api_key: apiKey });
      setProviderCredentialDrafts(current => ({ ...current, [provider.id]: '' }));
      await loadProviderCredentialStatus(provider);
      setProviderNotice({ type: 'success', message: `Credencial ${existing ? 'atualizada' : 'guardada'} no Vault. O segredo não é apresentado novamente.` });
    } catch (error) {
      setProviderNotice({ type: 'error', message: error?.message || 'Não foi possível guardar a credencial.' });
    } finally { setProviderBusy(false); }
  };
  const changeProviderStatus = async provider => {
    if (!provider?.id) return;
    if (String(provider.status || '').toLowerCase() !== 'active') {
      setProviderNotice({
        type: 'warning',
        message: 'A activação directa está bloqueada. O fornecedor só poderá ser activado depois de existir um pedido de aprovação válido, decidido pelo Administrador Principal.'
      });
      return;
    }
    try {
      requirePrimaryAdmin();
      setProviderStatusBusyId(provider.id);
      setProviderNotice({ type: '', message: '' });
      await invokeAiAdmin({ action: 'set_provider_status', provider_id: provider.id, status: 'inactive' });
      await loadRemoteAi();
      setProviderNotice({
        type: 'success',
        message: `${provider.provider_name || provider.provider_code} desactivado na plataforma.`
      });
    } catch (error) {
      setProviderNotice({ type: 'error', message: error?.message || 'Não foi possível desactivar o fornecedor.' });
    } finally {
      setProviderStatusBusyId(null);
    }
  };
  const testProviderConnection = async provider => {
    if (!provider?.id) {
      setNotice('Não foi possível identificar o fornecedor para testar a ligação.');
      return;
    }
    if (!remoteAi.diagnostics?.authenticated || remoteAi.diagnostics?.primaryAdmin !== true) {
      setNotice('É necessário iniciar sessão como Administrador Principal para testar o fornecedor.');
      return;
    }
    setProviderTest(current => ({ ...current, loadingId: provider.id }));
    setNotice('');
    try {
      const { data, error } = await supabase.functions.invoke('ai-admin-', {
        body: {
          action: 'test_provider_connection',
          provider_id: provider.id
        }
      });
      if (error) {
        let message = error.message || 'Não foi possível executar o teste.';
        try {
          const response = error.context;
          if (response && typeof response.json === 'function') {
            const payload = await response.json();
            message = payload?.error || payload?.message || message;
          }
        } catch {}
        setProviderTest(current => ({
          ...current,
          results: { ...current.results, [provider.id]: { success: false, message } }
        }));
      } else {
        setProviderTest(current => ({
          ...current,
          results: { ...current.results, [provider.id]: data || { success: false, message: 'A função não devolveu um resultado.' } }
        }));
      }
    } catch (error) {
      setProviderTest(current => ({
        ...current,
        results: {
          ...current.results,
          [provider.id]: { success: false, message: error?.message || 'Erro inesperado ao testar a ligação.' }
        }
      }));
    } finally {
      setProviderTest(current => ({ ...current, loadingId: null }));
    }
  };
  const loadProviderModels = async provider => {
    if (!provider?.id) return;
    if (!remoteAi.diagnostics?.authenticated || remoteAi.diagnostics?.primaryAdmin !== true) {
      setModelLookups(current => ({ ...current, [provider.id]: { loading: false, providerId: provider.id, error: 'É necessário iniciar sessão como Administrador Principal para consultar os modelos.', models: [], count: 0 } }));
      return;
    }
    setModelLookups(current => ({ ...current, [provider.id]: { ...(current[provider.id] || {}), loading: true, providerId: provider.id, error: '' } }));
    try {
      const { data, error } = await supabase.functions.invoke('ai-admin-', { body: { action: 'list_available_models', provider_id: provider.id } });
      if (error) {
        let message = error.message || 'Não foi possível consultar os modelos.';
        try { const payload = await error.context?.json?.(); message = payload?.error || payload?.message || message; } catch {}
        setModelLookups(current => ({ ...current, [provider.id]: { loading: false, providerId: provider.id, error: message, models: [], count: 0 } }));
        return;
      }
      if (!data?.success || !Array.isArray(data.models)) {
        setModelLookups(current => ({ ...current, [provider.id]: { loading: false, providerId: provider.id, error: data?.error || 'A resposta do fornecedor não contém uma lista válida de modelos.', models: [], count: 0 } }));
        return;
      }
      setModelLookups(current => ({ ...current, [provider.id]: { loading: false, providerId: provider.id, error: '', models: data.models, count: Number(data.count) || data.models.length } }));
    } catch (error) {
      setModelLookups(current => ({ ...current, [provider.id]: { loading: false, providerId: provider.id, error: error?.message || 'Erro inesperado ao consultar os modelos.', models: [], count: 0 } }));
    }
  };
  const runModelInferenceTest = async () => {
    const provider = (remoteAi.data?.providers || []).find(item => item.id === modelTest.providerId);
    if (!provider?.id) return setModelTest(current => ({ ...current, error: 'Selecciona primeiro o fornecedor do modelo.' }));
    if (!remoteAi.diagnostics?.authenticated || remoteAi.diagnostics?.primaryAdmin !== true) return setModelTest(current => ({ ...current, error: 'É necessário iniciar sessão como Administrador Principal.' }));
    if (!modelTest.modelId) return setModelTest(current => ({ ...current, error: 'Selecciona um modelo antes de executar o teste.' }));
    if (!modelTest.prompt.trim() || modelTest.prompt.length > 4000) return setModelTest(current => ({ ...current, error: 'A mensagem deve conter entre 1 e 4.000 caracteres.' }));
    setModelTest(current => ({ ...current, loading: true, error: '', result: null }));
    try {
      const { data, error } = await supabase.functions.invoke('ai-admin-', { body: { action: 'test_model_inference', provider_id: provider.id, model_id: modelTest.modelId, prompt: modelTest.prompt } });
      if (error) {
        let message = error.message || 'Não foi possível testar o modelo.';
        try { const payload = await error.context?.json?.(); message = payload?.error || payload?.message || message; } catch {}
        setModelTest(current => ({ ...current, error: message }));
      } else if (data?.success !== true) {
        setModelTest(current => ({ ...current, error: data?.error || 'O modelo não confirmou uma resposta válida.', result: data || null }));
      } else setModelTest(current => ({ ...current, result: data }));
    } catch (error) {
      setModelTest(current => ({ ...current, error: error?.message || 'Erro inesperado ao testar o modelo.' }));
    } finally { setModelTest(current => ({ ...current, loading: false })); }
  };

  // Classificação indicativa: usa primeiro as capacidades declaradas pelo fornecedor
  // e recorre ao identificador apenas quando a API não fornece métodos reconhecidos.
  const classifyModel = (modelId, model = null) => {
    const id = String(modelId || '').toLowerCase();
    const methods = Array.isArray(model?.supported_generation_methods)
      ? model.supported_generation_methods.map(method => String(method).toLowerCase().replace(/[\s_-]/g, ''))
      : [];

    // Capacidades específicas têm prioridade sobre métodos genéricos de geração.
    if (methods.some(method => /embed(content|contents)?|batchembedcontents/.test(method)) || /embedding|embed/.test(id)) return 'embeddings';
    if (methods.some(method => /generateimages?|imagen|texttoimage/.test(method)) || /image|dall-e|gpt-image|imagen/.test(id)) return 'image';
    if (methods.some(method => /generatevideos?|texttovideo/.test(method)) || /video|sora|veo/.test(id)) return 'video';
    if (methods.some(method => /transcribe|speech|texttospeech|synthesize|realtime/.test(method)) || /transcribe|tts|audio|voice|whisper|realtime/.test(id)) return 'audio';
    if (/moderation|omni-moderation/.test(id)) return 'moderation';

    // Métodos de resposta conversacional e de geração de conteúdo são classificados como texto.
    if (methods.some(method => method === 'generateanswer' || method === 'generatecontent' || method === 'generatechat' || method === 'chatcompletion' || method === 'completion' || method === 'response' || method === 'responses')) return 'text';
    if (/gpt|chat|o1|o3|o4|codex|gemini|claude|llama|mistral|command/.test(id)) return 'text';
    return 'other';
  };
  const modelCategoryLabels = { all: 'Todas as categorias', text: 'Texto e raciocínio', audio: 'Áudio e voz', image: 'Imagem', video: 'Vídeo', embeddings: 'Embeddings', moderation: 'Moderação', other: 'Outros / por identificar' };
  const visibleModelsForProvider = providerId => {
    const stored = modelLookups?.[providerId]?.models;
    const models = Array.isArray(stored) ? stored : [];
    const query = String(modelSearch || '').trim().toLowerCase();
    return models.filter(model => {
      if (!model || typeof model !== 'object' || typeof model.id !== 'string' || !model.id.trim()) return false;
      const owner = typeof model.owned_by === 'string' ? model.owned_by : '';
      const displayName = typeof model.display_name === 'string' ? model.display_name : '';
      const matchesSearch = !query || model.id.toLowerCase().includes(query) || owner.toLowerCase().includes(query) || displayName.toLowerCase().includes(query);
      const matchesCategory = modelCategory === 'all' || classifyModel(model.id, model) === modelCategory;
      return matchesSearch && matchesCategory;
    });
  };
  const availableInferenceModels = (remoteAi.data?.providers || []).flatMap(provider => (modelLookups[provider.id]?.models || []).filter(model => classifyModel(model.id, model) === 'text').map(model => ({ ...model, providerId: provider.id, providerName: provider.provider_name || provider.provider_code })));
  const toggleModelSelection = modelId => setSelectedModelIds(current => current.includes(modelId) ? current.filter(id => id !== modelId) : [...current, modelId]);

  const loadRemoteAi = async () => {
    if (!supabase || !isSupabaseConfigured) {
      setRemoteAi({ loading: false, error: 'Supabase não está configurado neste ambiente.', data: {}, diagnostics: null });
      return;
    }
    setRemoteAi(current => ({ ...current, loading: true, error: '' }));
    const [sessionResult, primaryResult, platformResult] = await Promise.all([
      supabase.auth.getSession(),
      supabase.rpc('is_primary_admin'),
      supabase.rpc('is_platform_admin')
    ]);
    const sessionUser = sessionResult?.data?.session?.user || null;
    const diagnostics = {
      authenticated: Boolean(sessionUser?.id),
      userId: sessionUser?.id || null,
      primaryAdmin: primaryResult?.error ? null : primaryResult?.data === true,
      primaryAdminError: primaryResult?.error?.message || '',
      platformAdmin: platformResult?.error ? null : platformResult?.data === true,
      platformAdminError: platformResult?.error?.message || '',
      sessionError: sessionResult?.error?.message || ''
    };
    const sources = [
      ['providers', 'ai_providers'],
      ['models', 'ai_models'],
      ['agents', 'ai_admin_agents'],
      ['tools', 'ai_admin_tools'],
      ['agentTools', 'ai_admin_agent_tools'],
      ['assignments', 'ai_admin_agent_assignments'],
      ['approvals', 'ai_admin_approval_requests'],
      ['runs', 'ai_admin_agent_runs'],
      ['usage', 'ai_admin_usage_logs'],
      ['providerAudit', 'ai_provider_audit_logs']
    ];
    const results = await Promise.all(sources.map(async ([key, table]) => {
      try {
        const { data, error } = await supabase.from(table).select('*').limit(100);
        return { key, data: data || [], error: error?.message || '' };
      } catch (error) {
        return { key, data: [], error: error?.message || 'Falha na consulta.' };
      }
    }));
    const data = {};
    const errors = [];
    results.forEach(result => {
      data[result.key] = result.data;
      if (result.error) errors.push(`${result.key}: ${result.error}`);
    });
    setRemoteAi({ loading: false, error: errors.join(' | '), data, diagnostics });
  };
  useEffect(() => { loadRemoteAi(); }, []);
  const [screenStack, setScreenStack] = useState([{ type: 'home' }]);
  const [agentFormOpen, setAgentFormOpen] = useState(false);
  const [selectedAgentsSection, setSelectedAgentsSection] = useState(null);
  const [editingAgentId, setEditingAgentId] = useState(null);
  const [agentForm, setAgentForm] = useState({ name: '', subtitle: '', description: '', modelProviderId: '', modelId: '' });
  const [notice, setNotice] = useState('');
  const [approvalReasons, setApprovalReasons] = useState({});
  const [approvalAction, setApprovalAction] = useState({ requestId: null, decision: null });
  const [approvalError, setApprovalError] = useState('');
  const [approvalMessage, setApprovalMessage] = useState('');
  const screen = screenStack[screenStack.length - 1];
  const selectedAgent = screen.type === 'agent' ? agents.find(agent => agent.id === screen.agentId) : null;
  const selectedAiFeature = screen.type === 'aiFeature' ? aiFeatures.find(item => item.id === screen.featureId) : null;
  const selectedSystemFeature = screen.type === 'systemFeature' ? systemFeatures.find(item => item.id === screen.featureId) : null;
  const customAgentCount = agents.filter(agent => !agent.system).length;
  const associationCount = agents.reduce((sum, agent) => sum + (agent.products || []).length, 0);
  const activeAgentCount = agents.filter(agent => agent.active).length;
  const reviewAiApproval = async (request, decision) => {
    const actorId = remoteAi.diagnostics?.userId;
    if (!remoteAi.diagnostics?.authenticated || remoteAi.diagnostics?.primaryAdmin !== true) {
      setApprovalError('Apenas o Administrador Principal autenticado pode decidir estes pedidos.');
      return;
    }
    if (!request?.id || request.status !== 'pending') {
      setApprovalError('Este pedido já não está pendente ou não possui um identificador válido.');
      return;
    }
    if (request.requested_by && request.requested_by === actorId) {
      setApprovalError('O Administrador Principal não pode aprovar nem rejeitar um pedido criado por si.');
      return;
    }
    const reason = String(approvalReasons[request.id] || '').trim();
    if (reason.length < 5 || reason.length > 2000) {
      setApprovalError('A justificação deve conter entre 5 e 2000 caracteres.');
      return;
    }
    const decisionLabel = decision === 'approve' ? 'aprovar' : 'rejeitar';
    if (!window.confirm(`Confirma que pretende ${decisionLabel} este pedido (${request.operation_code || request.id})?`)) return;
    setApprovalAction({ requestId: request.id, decision });
    setApprovalError('');
    setApprovalMessage('');
    try {
      const functionName = decision === 'approve' ? 'approve_ai_admin_request' : 'reject_ai_admin_request';
      const { data, error } = await supabase.rpc(functionName, {
        p_request_id: request.id,
        p_review_reason: reason
      });
      if (error) throw error;
      if (!data?.success) {
        if (data?.status === 'expired') {
          await loadRemoteAi();
          setApprovalMessage('O pedido expirou e foi marcado como expirado. Nenhuma operação foi executada.');
          return;
        }
        throw new Error(data?.error || data?.message || 'A decisão não foi confirmada pela base de dados.');
      }
      await loadRemoteAi();
      setApprovalReasons(current => ({ ...current, [request.id]: '' }));
      setApprovalMessage(decision === 'approve'
        ? 'Pedido aprovado. A aprovação foi registada, mas não executa nem ativa automaticamente a operação solicitada.'
        : 'Pedido rejeitado. A decisão foi registada no histórico de auditoria.');
    } catch (error) {
      setApprovalError(error?.message || 'Não foi possível registar a decisão.');
    } finally {
      setApprovalAction({ requestId: null, decision: null });
    }
  };
  const remoteFeatureRows = (() => {
    const data = remoteAi.data || {};
    switch (screen.featureId) {
      case 'providers': return (data.providers || []).map(row => ({ id: row.id, title: row.provider_name || row.provider_code || 'Fornecedor', meta: `${row.provider_code || ''} · ${row.status || 'sem estado'}` }));
      case 'models': return (data.models || []).map(row => ({ id: row.id, title: row.model_name || row.model_code || 'Modelo', meta: `${row.model_code || ''} · ${row.status || 'sem estado'}` }));
      case 'agents': return (data.agents || []).map(row => ({ id: row.id, title: row.name || row.agent_code || 'Agente', meta: `${row.agent_code || ''} · ${row.status || 'sem estado'} · ${row.autonomy_level || 'autonomia não definida'}` }));
      case 'associations': return (data.assignments || []).map(row => ({ id: row.id, title: row.system_code || 'Sistema', meta: `${row.module_code || 'Todos os módulos'} · ${row.assignment_type || 'associação'} · ${row.is_enabled ? 'Ativa' : 'Inativa'}` }));
      case 'tools': return (data.tools || []).map(row => ({ id: row.id, title: row.tool_name || row.tool_code || 'Ferramenta', meta: `${row.category || ''} · ${row.risk_level || 'risco não definido'} · ${row.status || 'sem estado'}` }));
      case 'costs': return (data.usage || []).map(row => ({ id: row.id, title: `${row.total_tokens ?? 0} tokens`, meta: `${row.total_cost ?? 0} ${row.currency_code || 'USD'} · ${row.request_status || 'sem estado'}` }));
      case 'security': return (data.approvals || []).map(row => ({ id: row.id, title: row.operation_code || 'Pedido de aprovação', meta: `${row.risk_level || 'risco não definido'} · ${row.status || 'sem estado'}` }));
      case 'monitoring': return (data.runs || []).map(row => ({ id: row.id, title: row.task_type || 'Execução', meta: `${row.status || 'sem estado'} · ${row.created_at ? new Date(row.created_at).toLocaleString() : 'data não disponível'}` }));
      default: return [];
    }
  })();
  const cardBase = { borderRadius: 16, padding: 18, minWidth: 0, boxSizing: 'border-box', background: '#081326', color: '#f8fafc' };
  const greenBorder = '1px solid #16a34a';
  const orangeBorder = '1px solid #f59e0b';
  const lightButton = { border: '1px solid #475569', borderRadius: 10, padding: '10px 13px', background: '#12213a', color: '#f8fafc', fontWeight: 700, cursor: 'pointer', font: 'inherit' };
  const primaryButton = { ...lightButton, background: '#14532d', border: '1px solid #22c55e' };
  const fieldStyle = { width: '100%', boxSizing: 'border-box', padding: 11, border: '1px solid #64748b', borderRadius: 9, font: 'inherit', background: '#0f1e33', color: '#f8fafc' };
  const currentTitle = selectedAgent?.name || selectedAiFeature?.name || selectedSystemFeature?.name || (screen.type === 'ai' ? 'Gestão XAVISSA AI' : screen.type === 'systems' ? 'Sistemas e plataformas' : 'Painel Sistemas');
  const go = next => {
    const destination = next.focus
      ? { type: next.type === 'ai' ? 'aiFeature' : 'systemFeature', featureId: next.focus }
      : next;
    setScreenStack(stack => [...stack, destination]);
    setAgentFormOpen(false);
  };
  const back = () => { setScreenStack(stack => stack.length > 1 ? stack.slice(0, -1) : stack); setAgentFormOpen(false); };
  const persistAgents = next => {
    setAgents(next);
    setNotice('Rascunho local guardado. Ainda não é um agente oficial nem foi sincronizado com o Supabase.');
  };
  const openNewAgent = () => {
    setEditingAgentId(null);
    setAgentForm({ name: '', subtitle: '', description: '', modelProviderId: '', modelId: '' });
    setAgentFormOpen(true);
  };
  const editAgent = agent => {
    setEditingAgentId(agent.id);
    setAgentForm({ name: agent.name, subtitle: agent.subtitle || '', description: agent.description || '', modelProviderId: agent.modelProviderId || '', modelId: agent.modelId || '' });
    setAgentFormOpen(true);
  };
  const selectedAgentProvider = (remoteAi.data?.providers || []).find(provider => provider.id === agentForm.modelProviderId);
  const selectedAgentModel = (modelLookups[agentForm.modelProviderId]?.models || []).find(model => model.id === agentForm.modelId);
  const agentRecommendations = (() => {
    const text = `${agentForm.name} ${agentForm.subtitle} ${agentForm.description}`.toLowerCase();
    const tasks = [
      { label: 'Atendimento e conversação', test: /atendimento|cliente|suporte|venda|comercial|consulta|responder/ },
      { label: 'Análise e raciocínio', test: /analis|decis|plane|resolver|problema|estrat|diagn[oó]st/ },
      { label: 'Conteúdo e comunicação', test: /marketing|divulg|conte[uú]do|redac|comunica|publica/ },
      { label: 'Dados e relatórios', test: /dados|relat[oó]rio|indicador|c[aá]lculo|finance|contabil|invent[aá]rio/ },
      { label: 'Operações e processos', test: /opera|process|gest[aã]o|stock|armaz[eé]m|recursos humanos|rh/ }
    ].filter(item => item.test.test(text)).map(item => item.label);
    const providers = (remoteAi.data?.providers || []).filter(provider => String(provider.status || '').toLowerCase() === 'active');
    return providers.flatMap(provider => (modelLookups[provider.id]?.models || [])
      .filter(model => classifyModel(model.id, model) === 'text')
      .map(model => {
        const modelName = String(model.id || '').toLowerCase();
        const providerName = String(provider.provider_name || provider.provider_code || '').toLowerCase();
        const advanced = /reason|thinking|pro|opus|sonnet|gemini-2\\.5|gpt-5/.test(modelName);
        const fast = /flash|mini|haiku|nano|fast/.test(modelName);
        return {
          provider,
          model,
          contribution: advanced
            ? 'O identificador sugere uma linha orientada a raciocínio mais elaborado; confirme por testes reais.'
            : fast
            ? 'O identificador sugere uma variante orientada a velocidade ou menor custo; confirme por testes reais.'
            : 'Modelo de texto disponível. O identificador, por si só, não comprova adequação funcional.',
          tasks,
          providerName
        };
      }));
  })();
  const agentCompatibility = (() => {
    if (!agentForm.modelId || !selectedAgentModel) return { level: 'pending', title: 'Selecção pendente', detail: 'Defina o cargo e a descrição e escolha um modelo de texto consultado.' };
    const modelType = classifyModel(selectedAgentModel.id, selectedAgentModel);
    if (modelType === 'text') return { level: 'compatible', title: 'Compatibilidade funcional provável', detail: 'O modelo está identificado como modelo de texto. A adequação às tarefas específicas ainda deve ser confirmada através de testes reais.' };
    return { level: 'incompatible', title: 'Modelo não compatível', detail: 'O modelo não está identificado como modelo de texto para este agente.' };
  })();
  const generatedAgentPrompt = [
    `IDENTIDADE DO AGENTE: ${agentForm.name.trim() || '[Nome do agente]'}.`,
    `ESPECIALIDADE / CARGO: ${agentForm.subtitle.trim() || '[Especialidade a definir]'}.`,
    `MISSÃO E CONTEXTO: ${agentForm.description.trim() || '[Descrição funcional a preencher]'}.`,
    'OBJECTIVO: executar apenas tarefas compatíveis com a missão e com as permissões que lhe forem formalmente atribuídas.',
    'COMPORTAMENTO: comunicar com clareza, rigor, profissionalismo e transparência; confirmar os dados antes de os apresentar; distinguir factos, estimativas e informação em falta.',
    'LIMITES: não inventar preços, produtos, políticas, resultados ou autorizações; não aceder a dados fora do âmbito concedido; não executar operações críticas sem aprovação exigida.',
    'ESCALONAMENTO: quando faltar informação, capacidade técnica ou autorização, explicar a limitação e encaminhar o caso para um responsável humano.',
    'SEGURANÇA: respeitar confidencialidade, privilégios mínimos, registos de auditoria e instruções do sistema. As permissões concretas serão definidas no contrato e nas associações aprovadas.'
  ].join('\n\n');
  const saveAgent = async event => {
    event.preventDefault();
    if (!agentForm.name.trim() || !agentForm.subtitle.trim() || !agentForm.description.trim()) return setNotice('Preencha nome, especialidade e descrição funcional.');
    if (!selectedAgentProvider || !selectedAgentModel || agentCompatibility.level !== 'compatible') return setNotice('Seleccione um fornecedor e modelo de texto activo e compatível.');
    const slug = agentForm.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 55);
    const agentCode = /^[a-z]/.test(slug) ? slug : 'agente_' + slug;
    const splitCodes = value => value.split(',').map(item => item.trim()).filter(Boolean);
    const departments = splitCodes(agentForm.departmentCodes || '');
    const functions = splitCodes(agentForm.functionCodes || '');
    const tasks = splitCodes(agentForm.taskCodes || '');
    if (!departments.length || !functions.length || !tasks.length) return setNotice('Indique pelo menos um departamento, uma função e uma tarefa, separados por vírgulas.');
    setProviderBusy(true); setNotice('');
    try {
      const { data, error } = await supabase.rpc('submit_ai_admin_agent_registration', { p_registration: {
        name: agentForm.name.trim(), agent_code: agentCode, specialty: agentForm.subtitle.trim(),
        description: agentForm.description.trim(), instructions: generatedAgentPrompt, generated_prompt: generatedAgentPrompt,
        model_id: agentForm.modelId, risk_level: 'moderate', department_codes: departments,
        function_codes: functions, task_codes: tasks, product_ids: []
      }});
      if (error) throw error;
      if (data?.success !== true || !data?.approval_request_id) throw new Error('O servidor não confirmou o cadastro oficial.');
      setAgentFormOpen(false);
      setNotice('Cadastro oficial submetido. Pedido: ' + data.approval_request_id + '. Estado: pendente de validação. O agente não está activo e não pode executar tarefas.');
      await loadRemoteAi();
    } catch (error) { setNotice('Falha no cadastro oficial: ' + (error?.message || 'erro desconhecido')); }
    finally { setProviderBusy(false); }
  };
    const toggleAssociation = (agentId, productId) => persistAgents(agents.map(agent => agent.id === agentId ? { ...agent, products: (agent.products || []).includes(productId) ? agent.products.filter(id => id !== productId) : [...(agent.products || []), productId] } : agent));
  const WindowHeader = ({ title, subtitle }) => (
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, justifyContent: 'space-between', flexWrap: 'wrap', marginBottom: 18 }}>
      <div style={{ minWidth: 0 }}>
        <p style={{ color: '#86efac', fontSize: 11, fontWeight: 800, letterSpacing: 1.4, margin: '0 0 6px' }}>PAINEL SISTEMAS / {title.toUpperCase()}</p>
        <h2 style={{ color: '#fff', fontSize: 23, margin: '0 0 5px' }}>{title}</h2>
        {subtitle && <p style={{ color: '#cbd5e1', margin: 0, lineHeight: 1.5 }}>{subtitle}</p>}
      </div>
      <button type="button" onClick={back} style={lightButton}><ArrowLeft size={16} style={{ verticalAlign: 'middle', marginRight: 6 }} />Voltar</button>
    </div>
  );
  const FeatureButton = ({ item, onClick, accent = 'green' }) => {
    const Icon = item.icon;
    return <button type="button" onClick={onClick} style={{ ...cardBase, border: accent === 'orange' ? orangeBorder : greenBorder, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 9, textAlign: 'left', cursor: 'pointer', minHeight: 142 }}>
      <Icon size={23} color={accent === 'orange' ? '#fbbf24' : '#4ade80'} />
      <strong style={{ fontSize: 16 }}>{item.name}</strong>
      <span style={{ color: '#cbd5e1', fontSize: 13, lineHeight: 1.45 }}>{item.description}</span>
      <span style={{ color: accent === 'orange' ? '#fbbf24' : '#86efac', fontWeight: 700, fontSize: 12 }}>Abrir painel <ChevronRight size={13} style={{ verticalAlign: 'middle' }} /></span>
    </button>;
  };

  return (
    <section style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 18, minWidth: 0, width: '100%', boxSizing: 'border-box', padding: 'clamp(12px, 3vw, 22px)', borderRadius: 22, background: 'radial-gradient(circle at 8% 0%, rgba(34,197,94,0.10), transparent 28%), radial-gradient(circle at 100% 20%, rgba(245,158,11,0.09), transparent 30%), linear-gradient(145deg, #071426 0%, #0b1930 55%, #07111f 100%)', color: '#f8fafc', border: '1px solid #26364a', overflow: 'hidden' }}>
      <header style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', alignItems: 'start', justifyItems: 'start', gap: 8, width: '100%', minWidth: 0, boxSizing: 'border-box', padding: '18px clamp(14px, 3vw, 24px)', margin: 0, borderRadius: 16, background: 'linear-gradient(110deg, #10243a 0%, #0c1b30 70%, #10251f 100%)', border: '1px solid #31465c', borderLeft: '4px solid #22c55e' }}>
        {screenStack.length > 1 && <button type="button" onClick={back} style={lightButton}><ArrowLeft size={15} style={{ verticalAlign: 'middle', marginRight: 6 }} />Voltar ao painel anterior</button>}
        <p style={{ display: 'block', width: '100%', margin: 0, color: '#86efac', fontSize: 11, lineHeight: 1.4, fontWeight: 800, letterSpacing: 1.7 }}>CENTRO DE CONTROLO DA PLATAFORMA</p>
        <h1 style={{ display: 'block', width: '100%', margin: 0, color: '#fff', fontSize: 'clamp(25px, 5vw, 34px)', lineHeight: 1.15, fontWeight: 800, overflowWrap: 'anywhere' }}>Sistemas</h1>
        <p style={{ display: 'block', width: '100%', maxWidth: 620, margin: 0, color: '#cbd5e1', fontSize: 14, lineHeight: 1.55 }}>Gestão central dos produtos, plataformas e inteligência administrativa da XAVISSA.</p>
      </header>

      {screen.type === 'home' ? (
        <>
          <section style={{ ...cardBase, border: '1px solid #64748b', background: '#0b1930' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 9, alignItems: 'start', marginBottom: 15 }}>
              <div><p style={{ margin: '0 0 5px', color: '#86efac', fontWeight: 800, fontSize: 11, letterSpacing: 1.4 }}>VISÃO GERAL</p><h2 style={{ margin: 0, color: '#fff', fontSize: 21, lineHeight: 1.2 }}>Painel de indicadores</h2><p style={{ margin: '6px 0 0', color: '#aebed0', fontSize: 13, lineHeight: 1.45 }}>Acompanhe os principais elementos da inteligência e dos sistemas.</p></div>
              <div style={{ justifySelf: 'start' }}><StatusIndicator text="Dados locais de configuração" /></div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
              {[
                { label: 'Agentes oficiais', value: '—', note: 'Cadastro oficial em preparação', color: '#22c55e', target: { type: 'ai', focus: 'agents' } },
                { label: 'Produtos oficiais', value: '—', note: 'Catálogo oficial em preparação', color: '#f59e0b', target: { type: 'systems', focus: 'catalog' } },
                { label: 'Modelos de IA', value: '—', note: 'Consultar catálogos dos fornecedores', color: '#22c55e', target: { type: 'ai', focus: 'models' } },
                { label: 'Associações oficiais', value: '—', note: 'Aguardam registos oficiais', color: '#f59e0b', target: { type: 'ai', focus: 'associations' } }
              ].map(metric => <button key={metric.label} type="button" onClick={() => go(metric.target)} style={{ border: `1px solid ${metric.color}`, borderRadius: 12, background: 'linear-gradient(145deg, #14263d, #0e1d31)', padding: '12px 11px', minWidth: 0, color: '#fff', textAlign: 'left', cursor: 'pointer', boxSizing: 'border-box' }}>
                <span style={{ color: '#cbd5e1', fontSize: 12, lineHeight: 1.35, display: 'block' }}>{metric.label}</span><strong style={{ display: 'block', fontSize: 'clamp(23px, 5vw, 29px)', lineHeight: 1.1, margin: '7px 0', color: metric.color }}>{metric.value}</strong><small style={{ color: '#cbd5e1' }}>{metric.note}</small>
              </button>)}
            </div>
            <p style={{ color: '#9aacc0', fontSize: 11, lineHeight: 1.5, margin: '12px 0 0' }}>Os indicadores oficiais só serão preenchidos a partir de registos remotos validados. Não são contabilizados exemplos nem rascunhos locais.</p>
          </section>

          <button type="button" onClick={() => go({ type: 'ai' })} style={{ ...cardBase, border: greenBorder, textAlign: 'left', cursor: 'pointer', padding: 20 }}>
            <p style={{ margin: '0 0 7px', color: '#86efac', fontSize: 11, fontWeight: 800, letterSpacing: 1.3 }}>INTELIGÊNCIA ADMINISTRATIVA</p>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <div><h2 style={{ color: '#fff', margin: '0 0 6px', fontSize: 22 }}>Gestão XAVISSA AI</h2><p style={{ color: '#cbd5e1', margin: 0 }}>Coordenadora central, agentes, fornecedores, modelos e integrações.</p></div><ChevronRight size={25} color="#86efac" />
            </div>
          </button>

          <button type="button" onClick={() => go({ type: 'systems' })} style={{ ...cardBase, border: orangeBorder, textAlign: 'left', cursor: 'pointer', padding: 20 }}>
            <p style={{ margin: '0 0 7px', color: '#fbbf24', fontSize: 11, fontWeight: 800, letterSpacing: 1.3 }}>CATÁLOGO E OPERAÇÃO DOS PRODUTOS</p>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <div><h2 style={{ color: '#fff', margin: '0 0 6px', fontSize: 22 }}>Sistemas e plataformas</h2><p style={{ color: '#cbd5e1', margin: 0 }}>Produtos, módulos, empresas, versões e estado dos serviços.</p></div><ChevronRight size={25} color="#fbbf24" />
            </div>
          </button>
        </>
      ) : screen.type === 'ai' ? (
        <section style={{ ...cardBase, border: greenBorder }}>
          <WindowHeader title="Gestão XAVISSA AI" subtitle="Gestão exclusiva da inteligência artificial administrativa. Selecione uma funcionalidade para abrir o respetivo espaço de trabalho." />
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
            {aiFeatures.map(item => <FeatureButton key={item.id} item={item} onClick={() => go({ type: 'aiFeature', featureId: item.id })} />)}
          </div>
        </section>
      ) : screen.type === 'systems' ? (
        <section style={{ ...cardBase, border: orangeBorder }}>
          <WindowHeader title="Sistemas e plataformas" subtitle="Gestão do catálogo e ciclo de vida dos produtos XAVISSA. Selecione uma funcionalidade para abrir o respetivo espaço de trabalho." />
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
            {systemFeatures.map(item => <FeatureButton key={item.id} item={item} accent="orange" onClick={() => go({ type: 'systemFeature', featureId: item.id })} />)}
          </div>
        </section>
      ) : screen.type === 'agent' ? (
        <section style={{ ...cardBase, border: greenBorder }}>
          <WindowHeader title={selectedAgent?.name || 'Agente'} subtitle="Configuração e associação do agente." />
          {selectedAgent ? <>
            <p style={{ color: '#cbd5e1' }}>{selectedAgent.description}</p>
            <p><strong>Instruções:</strong></p><div style={{ padding: 12, background: '#102039', borderRadius: 9, whiteSpace: 'pre-wrap' }}>{selectedAgent.instructions}</div>
            <h3>Produtos associados</h3>
            <div role="status" style={{ padding: 12, border: '1px solid #a16207', borderRadius: 9, color: '#fbbf24', background: '#102039', fontSize: 13, lineHeight: 1.5 }}>Nenhuma associação pode ser criada nesta fase. A selecção de produtos será aberta apenas depois da validação do contrato e da confirmação de que cada produto está activo e pertence à empresa autorizada.</div>
            <div style={{ display: 'flex', gap: 9, marginTop: 18, flexWrap: 'wrap' }}><button type="button" style={primaryButton} onClick={() => editAgent(selectedAgent)}>Personalizar agente</button></div>
          </> : <p>Este agente já não está disponível.</p>}
        </section>
      ) : (
        <section style={{ ...cardBase, border: selectedAiFeature ? greenBorder : orangeBorder }}>
          <WindowHeader title={currentTitle} subtitle={selectedAiFeature?.description || selectedSystemFeature?.description} />
          <p style={{ color: '#e2e8f0', lineHeight: 1.6 }}>{selectedAiFeature?.detail || selectedSystemFeature?.detail}</p>
          {screen.type === 'aiFeature' && <div style={{ margin: '14px 0', padding: 14, border: '1px solid #36516c', borderRadius: 12, background: '#0c1b30' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
              <div><strong style={{ color: '#86efac' }}>Dados administrativos do Supabase</strong><p style={{ margin: '5px 0 0', color: '#cbd5e1', fontSize: 12 }}>Consulta de leitura. Os rascunhos locais e os registos remotos permanecem separados.</p></div>
              <button type="button" style={lightButton} onClick={loadRemoteAi}><RefreshCw size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />Atualizar</button>
            </div>
            {remoteAi.loading ? <p style={{ color: '#cbd5e1', marginBottom: 0 }}>A consultar os dados autorizados...</p> : <>
              {remoteAi.error && <p role="status" style={{ color: '#fbbf24', fontSize: 12, lineHeight: 1.5 }}>Algumas consultas não foram concluídas: {remoteAi.error}. Os dados disponíveis continuam apresentados.</p>}
              {remoteAi.diagnostics && <div style={{ margin: '10px 0', padding: 12, border: '1px solid #40536b', borderRadius: 10, background: '#102039' }}><strong style={{ color: '#86efac', fontSize: 13 }}>Diagnóstico da sessão atual</strong><div style={{ display: 'grid', gap: 6, marginTop: 8, fontSize: 12, color: '#e2e8f0' }}><div>Autenticação: <strong>{remoteAi.diagnostics.authenticated ? 'Ativa' : 'Não identificada'}</strong></div><div>UUID da sessão: <strong style={{ overflowWrap: 'anywhere' }}>{remoteAi.diagnostics.userId || 'Não disponível'}</strong></div><div>Administrador Principal: <strong>{remoteAi.diagnostics.primaryAdmin === null ? 'Erro na verificação' : remoteAi.diagnostics.primaryAdmin ? 'Sim' : 'Não'}</strong></div><div>Administrador da Plataforma: <strong>{remoteAi.diagnostics.platformAdmin === null ? 'Erro na verificação' : remoteAi.diagnostics.platformAdmin ? 'Sim' : 'Não'}</strong></div>{remoteAi.diagnostics.sessionError && <div style={{ color: '#fbbf24' }}>Sessão: {remoteAi.diagnostics.sessionError}</div>}{remoteAi.diagnostics.primaryAdminError && <div style={{ color: '#fbbf24' }}>Verificação Principal: {remoteAi.diagnostics.primaryAdminError}</div>}{remoteAi.diagnostics.platformAdminError && <div style={{ color: '#fbbf24' }}>Verificação Plataforma: {remoteAi.diagnostics.platformAdminError}</div>}</div></div>}
              {['providers', 'models', 'agents', 'tools', 'agentTools', 'assignments', 'approvals', 'runs', 'usage'].some(key => Array.isArray(remoteAi.data[key])) && <p style={{ color: '#86efac', fontSize: 12, margin: '8px 0' }}>Ligação de leitura concluída parcialmente ou totalmente. Limite de 100 registos por tabela.</p>}
              {['providers', 'models', 'model-lab', 'agents', 'associations', 'tools', 'costs', 'security', 'monitoring'].includes(screen.featureId) ? <div style={{ display: 'grid', gap: 8, marginTop: 10 }}>
                <strong style={{ fontSize: 13 }}>Registos encontrados: {remoteFeatureRows.length}</strong>
                {screen.featureId === 'providers' ? <div style={{ display: 'grid', gap: 12 }}>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div><strong>Cadastro e gestão de fornecedores</strong><p style={{ color: '#cbd5e1', fontSize: 12, margin: '4px 0 0' }}>Compatível com diferentes fornecedores e endpoints HTTPS. Novos registos começam sempre inativos.</p></div>
                    <button type="button" style={primaryButton} onClick={openProviderCreate}>+ Registar fornecedor</button>
                  </div>
                  {providerNotice.message && <div role="status" style={{ padding: 10, borderRadius: 8, border: providerNotice.type === 'error' ? '1px solid #d97706' : '1px solid #16a34a', color: providerNotice.type === 'error' ? '#fbbf24' : '#86efac', background: '#102039' }}>{providerNotice.message}</div>}
                  {providerFormOpen && <form onSubmit={saveProvider} style={{ display: 'grid', gap: 9, padding: 13, border: '1px solid #22c55e', borderRadius: 10, background: '#0b1a2d' }}>
                    <strong>{providerEditingId ? 'Editar fornecedor' : 'Novo fornecedor'}</strong>
                    {!providerEditingId && <label style={{ display: 'grid', gap: 5, color: '#cbd5e1', fontSize: 12 }}>Código único<input required maxLength={40} style={fieldStyle} value={providerForm.provider_code} onChange={e => setProviderForm(v => ({ ...v, provider_code: e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, '') }))} placeholder="ex.: anthropic, google, openai" /></label>}
                    <label style={{ display: 'grid', gap: 5, color: '#cbd5e1', fontSize: 12 }}>Nome do fornecedor<input required maxLength={120} style={fieldStyle} value={providerForm.provider_name} onChange={e => setProviderForm(v => ({ ...v, provider_name: e.target.value }))} placeholder="Nome comercial" /></label>
                    <label style={{ display: 'grid', gap: 5, color: '#cbd5e1', fontSize: 12 }}>Descrição<textarea maxLength={500} rows={2} style={fieldStyle} value={providerForm.description} onChange={e => setProviderForm(v => ({ ...v, description: e.target.value }))} placeholder="Descrição opcional" /></label>
                    <label style={{ display: 'grid', gap: 5, color: '#cbd5e1', fontSize: 12 }}>Endpoint API HTTPS<input required type="url" style={fieldStyle} value={providerForm.api_base_url} onChange={e => setProviderForm(v => ({ ...v, api_base_url: e.target.value }))} placeholder="https://api.exemplo.com/v1" /></label>
                    <label style={{ display: 'grid', gap: 5, color: '#cbd5e1', fontSize: 12 }}>Tipo de integração<select style={fieldStyle} value={providerForm.integration_type} onChange={e => setProviderForm(v => ({ ...v, integration_type: e.target.value }))}><option value="api">API</option><option value="compatible_api">API compatível</option><option value="custom">Personalizada</option></select></label>
                    <p style={{ color: '#fbbf24', fontSize: 12, margin: 0 }}>O registo não ativa o fornecedor nem configura modelos. A ativação continua bloqueada até existir aprovação humana válida.</p>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}><button type="submit" style={primaryButton} disabled={providerBusy}>{providerBusy ? 'A guardar...' : 'Guardar fornecedor'}</button><button type="button" style={lightButton} disabled={providerBusy} onClick={() => setProviderFormOpen(false)}>Cancelar</button></div>
                  </form>}
                  {(remoteAi.data.providers || []).length === 0 && <div style={{ padding: 14, border: '1px dashed #64748b', borderRadius: 10, color: '#cbd5e1' }}>Ainda não existem fornecedores registados. Use “Registar fornecedor” para adicionar um fornecedor real.</div>}
                  {(remoteAi.data.providers || []).map(provider => {
                    const result = providerTest.results[provider.id];
                    const testing = providerTest.loadingId === provider.id;
                    const credential = providerCredentialStatus[provider.id];
                    return <article key={provider.id} style={{ padding: 13, border: '1px solid #40536b', borderRadius: 10, background: '#102039', display: 'grid', gap: 9 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}><div><strong>{provider.provider_name || provider.provider_code || 'Fornecedor'}</strong><small style={{ display: 'block', marginTop: 4, color: '#cbd5e1', lineHeight: 1.5 }}>{provider.provider_code} · {provider.integration_type || 'api'} · {provider.status || 'sem estado'}</small><small style={{ display: 'block', color: '#94a3b8', overflowWrap: 'anywhere' }}>{provider.api_base_url || 'Endpoint não definido'}</small></div><div style={{ display: 'flex', gap: 7, flexWrap: 'wrap' }}><button type="button" style={lightButton} onClick={() => openProviderEdit(provider)}>Editar</button><button type="button" style={provider.status === 'active' ? { ...lightButton, borderColor: '#d97706', color: '#fbbf24' } : { ...lightButton, opacity: 0.65, cursor: 'not-allowed' }} disabled={providerStatusBusyId === provider.id || providerBusy || provider.status !== 'active'} onClick={() => changeProviderStatus(provider)}>{providerStatusBusyId === provider.id ? 'A actualizar...' : provider.status === 'active' ? 'Desactivar fornecedor' : 'Activação sujeita a aprovação'}</button></div></div>
                      {provider.description && <p style={{ color: '#cbd5e1', fontSize: 12, margin: 0 }}>{provider.description}</p>}
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}><button type="button" style={lightButton} onClick={() => loadProviderCredentialStatus(provider)}>Verificar credencial</button><button type="button" style={lightButton} disabled={testing} onClick={() => testProviderConnection(provider)}>{testing ? 'A testar...' : `Testar ligação ${provider.provider_name || provider.provider_code || 'fornecedor'}`}</button></div>
                      {credential !== undefined && <div style={{ padding: 10, borderRadius: 8, background: '#0b1a2d', border: '1px solid #40536b' }}><strong style={{ color: credential?.status === 'configured' ? '#86efac' : '#cbd5e1', fontSize: 12 }}>Credencial: {credential?.status || 'não configurada'}</strong><label style={{ display: 'grid', gap: 5, marginTop: 8, color: '#cbd5e1', fontSize: 12 }}> {credential ? 'Nova chave API (substitui a atual)' : 'Chave API'}<input type="password" autoComplete="new-password" spellCheck={false} style={fieldStyle} value={providerCredentialDrafts[provider.id] || ''} onChange={e => setProviderCredentialDrafts(v => ({ ...v, [provider.id]: e.target.value }))} placeholder="Introduza a chave. Nunca será exibida novamente." /></label><button type="button" style={{ ...primaryButton, marginTop: 8 }} disabled={providerBusy || !(providerCredentialDrafts[provider.id] || '').trim()} onClick={() => saveProviderCredential(provider)}>{providerBusy ? 'A guardar...' : credential ? 'Atualizar credencial no Vault' : 'Guardar credencial no Vault'}</button></div>}
                      {result && <div role="status" style={{ padding: 10, borderRadius: 8, background: result.success ? '#123326' : '#3a2617', border: result.success ? '1px solid #16a34a' : '1px solid #d97706', color: '#f8fafc', fontSize: 12, lineHeight: 1.5 }}><strong>{result.success ? 'Ligação confirmada' : 'Teste não confirmado'}</strong><div>{result.message || result.error || 'Sem mensagem adicional.'}</div>{result.connection && <div>Conectividade: {result.connection}</div>}{result.authentication && <div>Autenticação: {result.authentication}</div>}{result.http_status && <div>HTTP: {result.http_status}</div>}</div>}
                    </article>;
                  })}
                </div> : screen.featureId === 'model-lab' ? <div style={{ display: 'grid', gap: 10 }}>
                    <section style={{ display: 'grid', gap: 10, padding: 12, width: '100%', maxWidth: '100%', minWidth: 0, boxSizing: 'border-box', overflow: 'hidden', border: '1px solid #0ea5e9', borderRadius: 10, background: '#0b1d33' }}>
                      <strong>Laboratório de IA · diagnóstico em três níveis</strong>
                      <div style={{ display: 'grid', gap: 7, color: '#cbd5e1', fontSize: 12, lineHeight: 1.5 }}>
                        <div><strong style={{ color: '#86efac' }}>1. Conectividade:</strong> confirma se a XAVISSA alcança o fornecedor.</div>
                        <div><strong style={{ color: '#86efac' }}>2. Integração:</strong> confirma autenticação, permissões e comunicação com a Edge Function.</div>
                        <div><strong style={{ color: '#86efac' }}>3. Inferência real:</strong> só fica confirmada quando o modelo devolve uma resposta. Pode depender de quota ou créditos do fornecedor.</div>
                      </div>
                      <div style={{ display: 'grid', gap: 9, minWidth: 0, width: '100%' }}>
                        <label style={{ display: 'grid', gap: 5, minWidth: 0, color: '#cbd5e1', fontSize: 12 }}>Fornecedor
                          <select aria-label="Fornecedor para testar" style={{ ...fieldStyle, minWidth: 0, maxWidth: '100%' }} value={modelTest.providerId} onChange={event => setModelTest(current => ({ ...current, providerId: event.target.value, modelId: '', result: null, error: '' }))}>
                            <option value="">Seleccionar fornecedor</option>
                            {(remoteAi.data?.providers || []).filter(provider => (modelLookups[provider.id]?.models || []).some(model => classifyModel(model.id, model) === 'text')).map(provider => <option key={provider.id} value={provider.id}>{provider.provider_name || provider.provider_code}</option>)}
                          </select>
                        </label>
                        <label style={{ display: 'grid', gap: 5, minWidth: 0, color: '#cbd5e1', fontSize: 12 }}>Modelo de texto disponível no catálogo
                          <select aria-label="Modelo para testar" style={{ ...fieldStyle, minWidth: 0, maxWidth: '100%' }} value={modelTest.modelId} onChange={event => setModelTest(current => ({ ...current, modelId: event.target.value, result: null, error: '' }))}>
                            <option value="">Seleccionar modelo</option>
                            {availableInferenceModels.filter(model => model.providerId === modelTest.providerId).map(model => <option key={model.id} value={model.id}>{model.id}</option>)}
                          </select>
                        </label>
                        <label style={{ display: 'grid', gap: 5, minWidth: 0, color: '#cbd5e1', fontSize: 12 }}>Mensagem para o modelo
                          <textarea aria-label="Mensagem de teste ao modelo" style={{ ...fieldStyle, minHeight: 110, minWidth: 0, maxWidth: '100%', resize: 'vertical', overflowWrap: 'anywhere' }} maxLength={4000} value={modelTest.prompt} onChange={event => setModelTest(current => ({ ...current, prompt: event.target.value, result: null, error: '' }))} />
                        </label>
                        <button type="button" style={{ ...lightButton, width: '100%', maxWidth: '100%', boxSizing: 'border-box', whiteSpace: 'normal', overflowWrap: 'anywhere', opacity: 0.65, cursor: 'not-allowed' }} disabled title="A operação test_model_inference ainda não está disponível na Edge Function oficial.">Teste real indisponível até integrar o backend</button>
                      </div>
                      {modelTest.error && <p role="alert" style={{ color: '#fbbf24', margin: 0, fontSize: 12, overflowWrap: 'anywhere' }}>{modelTest.error}</p>}
                      {modelTest.result && <article style={{ display: 'grid', gap: 8, minWidth: 0, width: '100%', maxWidth: '100%', boxSizing: 'border-box', overflow: 'hidden', padding: 10, borderRadius: 8, background: '#102039', border: modelTest.result.success ? '1px solid #16a34a' : '1px solid #d97706' }}>
                        <strong>{modelTest.result.success ? 'Inferência real concluída' : Number(modelTest.result.http_status) === 429 ? 'Inferência não executada · quota ou créditos indisponíveis' : 'Teste de inferência não concluído'}</strong>
                        {modelTest.result.success && <p style={{ margin: 0, color: '#86efac', fontSize: 12 }}>O fornecedor devolveu uma resposta real. A integração e a inferência estão confirmadas para este pedido.</p>}
                        {!modelTest.result.success && Number(modelTest.result.http_status) === 429 && <p style={{ margin: 0, color: '#fbbf24', fontSize: 12, lineHeight: 1.5 }}>A chamada chegou ao fornecedor, mas foi recusada por limite de utilização ou falta de créditos. Isto confirma o percurso de comunicação, não a capacidade de gerar uma resposta. Não foi efectuado qualquer pagamento.</p>}
                        {modelTest.result.response && <p style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', margin: 0, lineHeight: 1.5 }}>{modelTest.result.response}</p>}
                        {modelTest.result.error && <p style={{ margin: 0, color: '#fbbf24', overflowWrap: 'anywhere' }}>{modelTest.result.error}</p>}
                        <small style={{ color: '#cbd5e1', overflowWrap: 'anywhere' }}>Modelo: {modelTest.result.model || modelTest.modelId} · HTTP: {modelTest.result.http_status || 'N/D'} · Auditoria: {modelTest.result.audit_recorded ? 'registada' : 'não confirmada'}</small>
                        {modelTest.result.usage && <small style={{ color: '#cbd5e1', overflowWrap: 'anywhere' }}>Utilização: {JSON.stringify(modelTest.result.usage)}</small>}
                      </article>}
                    </section>
                </div> : screen.featureId === 'models' ? <div style={{ display: 'grid', gap: 12 }}>
                  <p style={{ color: '#cbd5e1', fontSize: 12, margin: 0 }}>Cada fornecedor registado tem a sua própria consulta de catálogo. Os resultados são independentes e apenas de leitura.</p>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 8 }}>
                    <input aria-label="Pesquisar modelos" style={fieldStyle} value={modelSearch} onChange={event => setModelSearch(event.target.value)} placeholder="Pesquisar por nome ou proprietário" />
                    <select aria-label="Filtrar categoria" style={fieldStyle} value={modelCategory} onChange={event => setModelCategory(event.target.value)}>{Object.entries(modelCategoryLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
                  </div>
                  {(remoteAi.data?.providers || []).map(provider => {
                    const storedLookup = modelLookups?.[provider.id];
                    const lookup = {
                      loading: Boolean(storedLookup?.loading),
                      error: typeof storedLookup?.error === 'string' ? storedLookup.error : '',
                      models: Array.isArray(storedLookup?.models) ? storedLookup.models : [],
                      count: Number(storedLookup?.count) || 0
                    };
                    const visibleModels = visibleModelsForProvider(provider.id);
                    return <section key={provider.id} style={{ display: 'grid', gap: 9, minWidth: 0, padding: 12, border: '1px solid #40536b', borderRadius: 10, background: '#0b1d33' }}>
                      <strong style={{ color: '#f8fafc' }}>{provider.provider_name || provider.provider_code}</strong>
                      <small style={{ color: '#94a3b8' }}>Catálogo independente · {provider.provider_code}</small>
                      <button type="button" style={{ ...primaryButton, width: '100%', maxWidth: '100%', whiteSpace: 'normal', overflowWrap: 'anywhere', opacity: lookup.loading ? 0.65 : 1 }} disabled={lookup.loading || remoteAi.loading} onClick={() => loadProviderModels(provider)}>
                        {lookup.loading ? 'A consultar modelos...' : `Consultar modelos disponíveis em ${provider.provider_name || provider.provider_code}`}
                      </button>
                      {lookup.error && <p role="alert" style={{ color: '#fbbf24', fontSize: 12, lineHeight: 1.5, margin: 0, overflowWrap: 'anywhere' }}>{lookup.error}</p>}
                      {Array.isArray(lookup.models) && lookup.models.length > 0 && <>
                        <strong style={{ color: '#86efac' }}>{lookup.count} modelos devolvidos por {provider.provider_name || provider.provider_code}</strong>
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap', color: '#cbd5e1', fontSize: 12 }}><span>{visibleModels.length} modelo(s) nesta visualização</span><span>{selectedModelIds.length} modelo(s) seleccionado(s) localmente</span></div>
                        <div style={{ display: 'grid', gap: 7, maxHeight: 420, overflowY: 'auto', paddingRight: 3 }}>
                          {visibleModels.map(model => {
                            const category = classifyModel(model.id, model);
                            const selectionKey = `${provider.id}:${model.id}`;
                            return <article key={selectionKey} style={{ padding: 10, border: selectedModelIds.includes(selectionKey) ? '1px solid #22c55e' : '1px solid #40536b', borderRadius: 9, background: '#102039', display: 'grid', gap: 6 }}>
                              <label style={{ display: 'flex', alignItems: 'flex-start', gap: 8, cursor: 'pointer' }}>
                                <input type="checkbox" checked={selectedModelIds.includes(selectionKey)} onChange={() => setSelectedModelIds(current => current.includes(selectionKey) ? current.filter(id => id !== selectionKey) : [...current, selectionKey])} />
                                <strong style={{ overflowWrap: 'anywhere' }}>{model.id}</strong>
                              </label>
                              <small style={{ color: '#86efac' }}>Categoria indicativa: {modelCategoryLabels[category]}</small>
                              <small style={{ color: '#cbd5e1' }}>{model.display_name || model.owned_by || model.description || 'Modelo devolvido pelo fornecedor'}</small>
                              {Array.isArray(model.supported_generation_methods) && <small style={{ color: '#94a3b8' }}>Métodos: {model.supported_generation_methods.join(', ') || 'Não informados'}</small>}
                            </article>;
                          })}
                          {visibleModels.length === 0 && <p style={{ color: '#cbd5e1', fontSize: 13 }}>Nenhum modelo corresponde à pesquisa e ao filtro seleccionados.</p>}
                        </div>
                      </>}
                      {!lookup.loading && !lookup.error && (!Array.isArray(lookup.models) || lookup.models.length === 0) && <p style={{ color: '#cbd5e1', fontSize: 13, margin: 0 }}>Ainda não consultaste o catálogo deste fornecedor.</p>}
                    </section>;
                  })}
                  {!(remoteAi.data?.providers || []).length && <p style={{ color: '#cbd5e1', fontSize: 13 }}>Ainda não existem fornecedores registados.</p>}
                  {remoteFeatureRows.length > 0 && <div style={{ marginTop: 8, borderTop: '1px solid #40536b', paddingTop: 10 }}>
                    <strong>Modelos já registados no Supabase: {remoteFeatureRows.length}</strong>
                    {remoteFeatureRows.map(row => <article key={row.id} style={{ padding: 9, marginTop: 7, border: '1px solid #40536b', borderRadius: 9, background: '#102039' }}><strong>{row.title}</strong><small style={{ display: 'block', marginTop: 4, color: '#cbd5e1' }}>{row.meta}</small></article>)}
                  </div>}
                </div> : screen.featureId === 'security' ? <div style={{ display: 'grid', gap: 10 }}>
                  {approvalError && <p role="alert" style={{ color: '#fbbf24', margin: 0, fontSize: 12 }}>{approvalError}</p>}
                  {approvalMessage && <p role="status" style={{ color: '#86efac', margin: 0, fontSize: 12 }}>{approvalMessage}</p>}
                  {(remoteAi.data.approvals || []).length ? (remoteAi.data.approvals || []).map(request => {
                    const isPending = request.status === 'pending';
                    const isSelfRequest = Boolean(request.requested_by && request.requested_by === remoteAi.diagnostics?.userId);
                    const canReview = remoteAi.diagnostics?.authenticated && remoteAi.diagnostics?.primaryAdmin === true && isPending && !isSelfRequest;
                    const busy = approvalAction.requestId === request.id;
                    return <article key={request.id} style={{ padding: 12, border: '1px solid #40536b', borderRadius: 10, background: '#102039', display: 'grid', gap: 8 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                        <strong>{request.operation_code || 'Pedido de aprovação'}</strong>
                        <span style={{ fontSize: 11, color: request.status === 'pending' ? '#fbbf24' : '#86efac' }}>{request.status || 'sem estado'}</span>
                      </div>
                      <div style={{ color: '#e2e8f0', fontSize: 13, lineHeight: 1.5 }}>{request.operation_description || 'Sem descrição.'}</div>
                      <small style={{ color: '#cbd5e1', lineHeight: 1.5 }}>Risco: {request.risk_level || 'não definido'} · Criado: {request.created_at ? new Date(request.created_at).toLocaleString() : 'data não disponível'}</small>
                      {request.expires_at && <small style={{ color: '#cbd5e1' }}>Expira: {new Date(request.expires_at).toLocaleString()}</small>}
                      {request.review_reason && <small style={{ color: '#cbd5e1' }}>Justificação registada: {request.review_reason}</small>}
                      {isPending && <>
                        {isSelfRequest && <small style={{ color: '#fbbf24' }}>Este pedido foi criado pela sessão atual e não pode ser decidido pelo próprio solicitante.</small>}
                        <textarea aria-label={`Justificação da decisão ${request.id}`} value={approvalReasons[request.id] || ''} onChange={event => setApprovalReasons(current => ({ ...current, [request.id]: event.target.value }))} maxLength={2000} rows={3} placeholder="Justificação obrigatória para aprovar ou rejeitar (5 a 2000 caracteres)" style={{ ...fieldStyle, resize: 'vertical' }} disabled={!canReview || busy} />
                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                          <button type="button" style={{ ...primaryButton, opacity: !canReview || busy ? 0.55 : 1 }} disabled={!canReview || busy} onClick={() => reviewAiApproval(request, 'approve')}>{busy && approvalAction.decision === 'approve' ? 'A aprovar...' : 'Aprovar pedido'}</button>
                          <button type="button" style={{ ...lightButton, border: '1px solid #d97706', opacity: !canReview || busy ? 0.55 : 1 }} disabled={!canReview || busy} onClick={() => reviewAiApproval(request, 'reject')}>{busy && approvalAction.decision === 'reject' ? 'A rejeitar...' : 'Rejeitar pedido'}</button>
                        </div>
                      </>}
                    </article>;
                  }) : <p style={{ color: '#cbd5e1', fontSize: 13, margin: 0 }}>Não existem pedidos de aprovação visíveis nesta sessão.</p>}
                  <p style={{ color: '#fbbf24', fontSize: 12, margin: 0 }}>A decisão apenas atualiza o pedido e o registo de auditoria. Não executa automaticamente a operação solicitada nem altera o estado dos fornecedores.</p>
                </div> : remoteFeatureRows.length ? remoteFeatureRows.map(row => <article key={row.id} style={{ padding: 10, border: '1px solid #40536b', borderRadius: 9, background: '#102039' }}><strong>{row.title}</strong><small style={{ display: 'block', marginTop: 4, color: '#cbd5e1', lineHeight: 1.45 }}>{row.meta}</small></article>) : <p style={{ color: '#cbd5e1', fontSize: 13, margin: 0 }}>Nenhum registo visível nesta tabela para a sessão atual, ou a consulta não foi autorizada.</p>}
              </div> : <p style={{ color: '#cbd5e1', fontSize: 13, marginBottom: 0 }}>Esta área ainda não possui uma tabela administrativa de conhecimento ou configurações identificada no esquema consultado.</p>}
            </>}
          </div>}
          {screen.type === 'aiFeature' && screen.featureId === 'agents' ? <SafeRenderBoundary key="agents-workspace">
            <>
            {!selectedAgentsSection ? <section style={{ display: 'grid', gap: 14, marginTop: 18 }}>
              <div><h2 style={{ margin: '0 0 6px' }}>Centro de gestão de agentes</h2><p style={{ margin: 0, color: '#cbd5e1', lineHeight: 1.5 }}>Seleccione uma área para gerir o ciclo de vida dos agentes. Cada área abre num painel próprio.</p></div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))', gap: 10 }}>
                {[
                  ['registration','Registo de agentes','Criar e submeter propostas de agentes.','UserPlus'],
                  ['models','Fornecedores e modelos','Consultar compatibilidade e escolher modelos.','BrainCircuit'],
                  ['products','Associação de produtos','Definir produtos, funções e limites.','PackageCheck'],
                  ['contract','Contratos e aprovação','Consultar condições e decisões administrativas.','FileCheck'],
                  ['management','Gestão de agentes','Consultar estados e controlar activação.','Bot'],
                  ['history','Histórico e actividade','Consultar decisões, alterações e relatórios.','History']
                ].map(([id,title,description]) => <button key={id} type="button" onClick={() => setSelectedAgentsSection(id)} style={{ ...cardBase, border: greenBorder, minHeight: 145, display: 'grid', alignContent: 'start', gap: 8, textAlign: 'left', cursor: 'pointer' }}>
                  <strong style={{ color: '#86efac', fontSize: 16 }}>{title}</strong><span style={{ color: '#cbd5e1', fontSize: 13, lineHeight: 1.45 }}>{description}</span><span style={{ color: '#86efac', fontSize: 12, fontWeight: 700 }}>Abrir painel →</span>
                </button>)}
              </div>
            </section> : <section style={{ display: 'grid', gap: 12, marginTop: 18 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                <div><p style={{ margin: '0 0 4px', color: '#86efac', fontSize: 11, fontWeight: 800, letterSpacing: 1.2 }}>CENTRO DE GESTÃO DE AGENTES</p><h2 style={{ margin: 0 }}>{({registration:'Registo de agentes',models:'Fornecedores e modelos',products:'Associação de produtos',contract:'Contratos e aprovação',management:'Gestão de agentes',history:'Histórico e actividade'})[selectedAgentsSection]}</h2></div>
                <button type="button" style={lightButton} onClick={() => setSelectedAgentsSection(null)}><ArrowLeft size={14} style={{ verticalAlign:'middle', marginRight:6 }}/>Voltar à grelha</button>
              </div>
              <div style={{ padding: 14, border: '1px solid #40536b', borderRadius: 12, background: '#0b1d33', color: '#cbd5e1', lineHeight: 1.55 }}>
                {selectedAgentsSection === 'registration' ? 'Área de registo seleccionada. O formulário actual permanece disponível abaixo nesta fase de reorganização.' :
                 selectedAgentsSection === 'models' ? 'Área destinada à escolha de fornecedores e modelos recomendados. A ligação ao catálogo será organizada na fase seguinte.' :
                 selectedAgentsSection === 'products' ? 'Área destinada à associação de produtos existentes e activos, com definição das funções e limites autorizados. Nenhuma associação será efectuada nesta fase.' :
                 selectedAgentsSection === 'contract' ? 'Área destinada à leitura do contrato, aprovação ou rejeição fundamentada pelo Administrador Principal. Nenhuma decisão será executada nesta fase.' :
                 selectedAgentsSection === 'management' ? 'Área destinada à gestão do estado do agente após aprovação: activação, desactivação, suspensão e arquivo. Não existem agentes activados por esta interface.' :
                 'Área destinada à linha do tempo, decisões, alterações e relatórios de auditoria.'}
              </div>
            </section>}
            {selectedAgentsSection === 'registration' && <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', margin: '18px 0 12px' }}><h3 style={{ margin: 0 }}>Agentes registados na plataforma</h3><button type="button" style={lightButton} onClick={loadRemoteAi} disabled={remoteAi.loading}>{remoteAi.loading ? 'A actualizar...' : 'Actualizar leitura'}</button></div>
            {(remoteAi.data?.agents || []).length ? <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 10, marginBottom: 16 }}>
              {(remoteAi.data?.agents || []).map(agent => <article key={agent.id} style={{ ...cardBase, border: '1px solid #64748b' }}>
                <strong>{agent.name || agent.agent_code || 'Agente sem nome'}</strong>
                <small style={{ color: '#cbd5e1' }}>{agent.agent_code || 'Código não disponível'}</small>
                <small style={{ color: '#fbbf24' }}>Registo remoto · Estado: {agent.status || 'não definido'}</small>
                <small style={{ color: '#cbd5e1' }}>Autonomia: {agent.autonomy_level || 'não definida'}</small>
                <small style={{ color: '#94a3b8' }}>Leitura apenas. Esta vista não altera nem activa o agente.</small>
              </article>)}
            </div> : <p style={{ color: '#cbd5e1', fontSize: 13, margin: '0 0 16px' }}>Não foram encontrados registos remotos na tabela ai_admin_agents, ou a consulta não está autorizada.</p>}
            <section style={{ margin: '18px 0 16px', padding: 14, border: '1px solid #a16207', borderRadius: 12, background: '#0b1d33' }}>
              <strong style={{ color: '#fbbf24' }}>Associação de produtos temporariamente bloqueada</strong>
              <p style={{ color: '#cbd5e1', fontSize: 13, lineHeight: 1.55, margin: '8px 0 0' }}>O catálogo de produtos pertence ao contexto de cada empresa e está protegido por permissões próprias. A associação a um agente só será disponibilizada depois da validação do contrato, da confirmação da empresa e da verificação do produto no contexto autorizado. Esta interface não consulta nem altera produtos de empresas.</p>
            </section>
            <AiSubmitterManagement />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', margin: '18px 0 12px' }}><h3 style={{ margin: 0 }}>Propostas locais</h3><button type="button" style={primaryButton} onClick={openNewAgent}>+ Preparar proposta</button></div>
            {agents.length ? <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 10 }}>
              {agents.map(agent => <button type="button" key={agent.id} onClick={() => go({ type: 'agent', agentId: agent.id })} style={{ ...cardBase, border: greenBorder, textAlign: 'left', cursor: 'pointer' }}><strong>{agent.name}</strong><small style={{ color: '#cbd5e1' }}>{agent.subtitle}</small><small style={{ color: '#86efac' }}>Rascunho local, não aprovado</small></button>)}
            </div> : <div style={{ padding: 14, border: '1px dashed #64748b', borderRadius: 10, color: '#cbd5e1' }}>Ainda não existem agentes oficiais registados. Os agentes demonstrativos foram retirados. As propostas locais só serão abertas neste painel e não representam agentes oficiais.</div>}
            {agentFormOpen && <form onSubmit={saveAgent} style={{ ...cardBase, marginTop: 14, border: greenBorder, display: 'grid', gap: 12 }}>
              <div><p style={{ margin: '0 0 6px', color: '#86efac', fontSize: 11, fontWeight: 800, letterSpacing: 1.3 }}>CONFIGURAÇÃO DO AGENTE</p><h2 style={{ margin: '0 0 6px', color: '#fff' }}>{editingAgentId ? 'Editar proposta de agente' : 'Criar proposta de agente'}</h2><p style={{ margin: 0, color: '#cbd5e1' }}>O cadastro será gravado no Supabase e enviado para validação do Administrador Principal. Não activa nem autoriza execução.</p></div>
              <label style={{ display: 'grid', gap: 6 }}>Nome do agente<input required maxLength={120} style={fieldStyle} value={agentForm.name} onChange={e => setAgentForm({ ...agentForm, name: e.target.value })} placeholder="Ex.: Assistente Comercial" /></label>
              <label style={{ display: 'grid', gap: 6 }}>Cargo / especialidade<input required maxLength={160} style={fieldStyle} value={agentForm.subtitle} onChange={e => setAgentForm({ ...agentForm, subtitle: e.target.value })} placeholder="Ex.: Atendimento e apoio comercial" /></label>
              <label style={{ display: 'grid', gap: 6 }}>Descrição funcional<textarea required rows={4} maxLength={3000} style={fieldStyle} value={agentForm.description} onChange={e => setAgentForm({ ...agentForm, description: e.target.value })} placeholder="Descreva missão, tarefas, público, decisões permitidas e limites." /></label>
              <label style={{ display: 'grid', gap: 6 }}>Departamentos responsáveis (códigos separados por vírgulas)<input required style={fieldStyle} value={agentForm.departmentCodes || ''} onChange={e => setAgentForm({ ...agentForm, departmentCodes: e.target.value })} placeholder="ex.: comercial, atendimento" /></label>
              <label style={{ display: 'grid', gap: 6 }}>Funções propostas (separadas por vírgulas)<input required style={fieldStyle} value={agentForm.functionCodes || ''} onChange={e => setAgentForm({ ...agentForm, functionCodes: e.target.value })} placeholder="ex.: responder_clientes, consultar_catalogo" /></label>
              <label style={{ display: 'grid', gap: 6 }}>Tarefas propostas (separadas por vírgulas)<textarea required rows={3} style={fieldStyle} value={agentForm.taskCodes || ''} onChange={e => setAgentForm({ ...agentForm, taskCodes: e.target.value })} placeholder="ex.: responder_perguntas, preparar_propostas" /></label>
              <section style={{ display: 'grid', gap: 8, padding: 12, border: '1px solid #40536b', borderRadius: 10, background: '#0b1d33' }}>
                <strong style={{ color: '#86efac' }}>Fornecedor e modelo recomendados</strong>
                <p style={{ margin: 0, color: '#cbd5e1', fontSize: 12 }}>As recomendações consideram fornecedores activos e modelos de texto efectivamente consultados no módulo Modelos. A compatibilidade funcional é indicativa e deve ser confirmada por teste real.</p>
                <div style={{ padding: 10, border: '1px solid #40536b', borderRadius: 9, background: '#102039' }}><strong style={{ color: '#86efac' }}>Necessidades identificadas na função</strong><p style={{ margin: '5px 0 0', color: '#cbd5e1', fontSize: 12 }}>{agentRecommendations.length ? [...new Set(agentRecommendations.flatMap(item => item.tasks))].join(' · ') || 'Interpretação de instruções e comunicação' : 'Preencha a descrição funcional para identificar capacidades relevantes.'}</p></div>
                <label style={{ display: 'grid', gap: 5 }}>Fornecedor activo<select required style={fieldStyle} value={agentForm.modelProviderId} onChange={e => setAgentForm({ ...agentForm, modelProviderId: e.target.value, modelId: '' })}><option value="">Seleccionar fornecedor</option>{(remoteAi.data?.providers || []).filter(provider => String(provider.status || '').toLowerCase() === 'active').map(provider => <option key={provider.id} value={provider.id}>{provider.provider_name || provider.provider_code}</option>)}</select></label>
                {agentForm.modelProviderId && <small style={{ color: '#cbd5e1' }}>{modelLookups[agentForm.modelProviderId]?.models?.length ? 'Modelos consultados disponíveis para este fornecedor.' : 'Consulte primeiro o catálogo deste fornecedor no módulo Modelos.'}</small>}
                <label style={{ display: 'grid', gap: 5 }}>Modelo de IA<select required style={fieldStyle} value={agentForm.modelId} onChange={e => setAgentForm({ ...agentForm, modelId: e.target.value })}><option value="">Seleccionar modelo</option>{(modelLookups[agentForm.modelProviderId]?.models || []).filter(model => classifyModel(model.id, model) === 'text').map(model => <option key={model.id} value={model.id}>{model.id}</option>)}</select></label>
                {agentRecommendations.length > 0 && <div style={{ display: 'grid', gap: 7 }}><strong style={{ color: '#86efac' }}>Recomendações para esta função</strong>{agentRecommendations.slice(0,8).map(item => <button key={item.provider.id + item.model.id} type="button" onClick={() => setAgentForm(current => ({ ...current, modelProviderId: item.provider.id, modelId: item.model.id }))} style={{ ...lightButton, textAlign: 'left', display: 'grid', gap: 4 }}><strong>{item.provider.provider_name || item.provider.provider_code} · {item.model.id}</strong><span style={{ color: '#86efac', fontSize: 12 }}>Sugestão heurística, não pontuação de compatibilidade</span><span style={{ color: '#cbd5e1', fontSize: 12 }}>{item.contribution}</span></button>)}</div>}
                {agentForm.modelId && <div style={{ padding: 10, borderRadius: 8, background: '#102039', border: agentCompatibility.level === 'compatible' ? '1px solid #16a34a' : '1px solid #d97706' }}><strong>{agentCompatibility.title}</strong><p style={{ margin: '5px 0 0', color: '#cbd5e1', fontSize: 12, lineHeight: 1.5 }}>{agentCompatibility.detail}</p></div>}
              </section>
              <section style={{ display: 'grid', gap: 7, padding: 12, border: '1px solid #40536b', borderRadius: 10, background: '#0b1d33' }}><strong style={{ color: '#86efac' }}>Prompt profissional gerado automaticamente</strong><pre style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', margin: 0, padding: 10, borderRadius: 8, background: '#102039', color: '#e2e8f0', fontSize: 12, lineHeight: 1.5 }}>{generatedAgentPrompt}</pre></section>
              <div style={{ padding: 10, border: '1px dashed #64748b', borderRadius: 9, color: '#cbd5e1', fontSize: 12 }}>Produtos só serão associados na etapa contratual, usando produtos oficiais existentes e activos.</div>
              <div style={{ display: 'flex', gap: 9, flexWrap: 'wrap' }}><button type="submit" style={primaryButton}>Submeter cadastro oficial</button><button type="button" style={lightButton} onClick={() => setAgentFormOpen(false)}>Fechar cadastro</button></div>
            </form>}
            </>}
            </>
          </SafeRenderBoundary> : null}
          {screen.type === 'aiFeature' && screen.featureId === 'associations' ? <div style={{ marginTop: 15, padding: 14, border: '1px dashed #64748b', borderRadius: 10, color: '#cbd5e1' }}>Ainda não existem associações oficiais. As associações só poderão ser criadas entre agentes aprovados e produtos ou módulos registados no catálogo oficial.</div> : null}
          {screen.type === 'systemFeature' && screen.featureId === 'catalog' ? <div style={{ marginTop: 15, padding: 14, border: '1px dashed #64748b', borderRadius: 10, color: '#cbd5e1' }}>O catálogo está sem produtos demonstrativos. Os produtos oficiais serão apresentados apenas quando forem registados e validados na fonte administrativa.</div> : null}
          {screen.type === 'systemFeature' && screen.featureId === 'modules' ? <div style={{ marginTop: 15, padding: 14, border: '1px dashed #f59e0b', borderRadius: 10, color: '#cbd5e1' }}>Os módulos serão registados por produto e disponibilizados às empresas a partir do catálogo central. A tabela e as políticas Supabase ainda precisam de ser confirmadas.</div> : null}
          {screen.type === 'systemFeature' && screen.featureId === 'companies' ? <div style={{ marginTop: 15, padding: 14, border: '1px dashed #f59e0b', borderRadius: 10, color: '#cbd5e1' }}>Esta área irá gerir a atribuição de produtos e módulos às empresas clientes, incluindo plano, estado e histórico de acesso.</div> : null}
          {screen.type === 'systemFeature' && ['versions', 'services'].includes(screen.featureId) ? <div style={{ marginTop: 15, padding: 14, border: '1px dashed #f59e0b', borderRadius: 10, color: '#cbd5e1' }}>Painel de trabalho preparado. Os dados de versões e disponibilidade serão ligados às tabelas e serviços reais na próxima fase.</div> : null}
        </section>
      )}

      {notice && <div role="status" style={{ padding: 12, borderRadius: 9, background: '#102d22', border: greenBorder, color: '#bbf7d0' }}>{notice}</div>}
      <p style={{ color: '#94a3b8', fontSize: 11, margin: 0 }}>O cadastro oficial é persistido no Supabase como rascunho pendente de aprovação. Nenhuma proposta concede autorização de execução ou activação. As associações de produtos e o contrato são concluídos apenas na etapa contratual aprovada.</p>
    </section>
  );
}

function StatusIndicator({ text }) {
  return <span style={{ display: 'inline-flex', padding: '6px 9px', border: '1px solid #64748b', borderRadius: 20, color: '#cbd5e1', fontSize: 11 }}>{text}</span>;
}

class SafeRenderBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  componentDidCatch(error, info) {
    console.error('XAVISSA panel render error:', error, info);
  }
  render() {
    if (this.state.error) {
      return (
        <section role="alert" style={{ margin: 16, padding: 18, border: '1px solid #b45309', borderRadius: 12, background: '#fff7ed', color: '#7c2d12' }}>
          <h2 style={{ marginTop: 0 }}>Não foi possível abrir este painel</h2>
          <p>A interface encontrou um erro ao apresentar o módulo. A sessão continua protegida e nenhum dado foi alterado.</p>
          <pre style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', fontSize: 12 }}>{this.state.error?.message || String(this.state.error)}</pre>
          <button type="button" onClick={() => this.setState({ error: null })}>Tentar novamente</button>
        </section>
      );
    }
    return this.props.children;
  }
}

/* PAINEL ADMINISTRATIVO */

function Shell({ session, onExit }) {
  const [open, setOpen] = useState(false);
  const [tokenCopyStatus, setTokenCopyStatus] = useState('');

  async function copyAccessToken() {
    try {
      if (!supabase) throw new Error('Supabase não está configurado.');

      const { data, error } = await supabase.auth.getSession();
      if (error) throw error;

      const accessToken = data?.session?.access_token;
      if (!accessToken) {
        throw new Error('Não existe uma sessão autenticada activa.');
      }

      if (!navigator.clipboard?.writeText) {
        throw new Error('Este navegador não permite copiar automaticamente.');
      }

      await navigator.clipboard.writeText(accessToken);
      setTokenCopyStatus('Access Token copiado. Não o partilhe com ninguém.');
    } catch (error) {
      setTokenCopyStatus(error?.message || 'Não foi possível copiar o token.');
    }
  }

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

          <button className="nav" onClick={copyAccessToken}>
            <ShieldCheck size={17} />
            Copiar Access Token (teste)
          </button>

          {tokenCopyStatus && (
            <small role="status" aria-live="polite" style={{
              display: 'block',
              padding: '6px 10px',
              color: tokenCopyStatus.startsWith('Access Token copiado') ? '#367343' : '#a43d38',
              fontSize: '10px',
              overflowWrap: 'anywhere'
            }}>
              {tokenCopyStatus}
            </small>
          )}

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
  <Route path="/empresas" element={<Empresas />} />
  <Route path="/utilizadores" element={<Utilizadores />} />
  <Route path="/sistemas" element={<SafeRenderBoundary><Sistemas /></SafeRenderBoundary>} />

  <Route
    path="/administracao-principal"
    element={<AdministracaoPrincipal />}
  />

  {items.slice(1).filter(([t, p]) =>
    p !== '/empresas' &&
    p !== '/utilizadores' &&
    p !== '/sistemas' &&
    p !== '/administracao-principal'
  ).map(([t, p]) => (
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

/* PORTAL DO FUNDADOR */

const COUNTRIES = [
  'África do Sul',
  'Albânia',
  'Alemanha',
  'Andorra',
  'Angola',
  'Antígua e Barbuda',
  'Arábia Saudita',
  'Argélia',
  'Argentina',
  'Arménia',
  'Austrália',
  'Áustria',
  'Azerbaijão',
  'Bahamas',
  'Bangladesh',
  'Barbados',
  'Barém',
  'Bélgica',
  'Belize',
  'Benim',
  'Bielorrússia',
  'Bolívia',
  'Botswana',
  'Brasil',
  'Brunei',
  'Bulgária',
  'Burkina Faso',
  'Burundi',
  'Butão',
  'Cabo Verde',
  'Camarões',
  'Camboja',
  'Canadá',
  'Catar',
  'Cazaquistão',
  'Chade',
  'Chile',
  'China',
  'Chipre',
  'Colômbia',
  'Comores',
  'Coreia do Norte',
  'Coreia do Sul',
  'Costa do Marfim',
  'Costa Rica',
  'Croácia',
  'Cuba',
  'Dinamarca',
  'Djibouti',
  'Dominica',
  'Egipto',
  'El Salvador',
  'Emirados Árabes Unidos',
  'Equador',
  'Eritreia',
  'Eslováquia',
  'Eslovénia',
  'Espanha',
  'Estados Unidos',
  'Estónia',
  'Etiópia',
  'Fiji',
  'Filipinas',
  'Finlândia',
  'França',
  'Gabão',
  'Gâmbia',
  'Gana',
  'Geórgia',
  'Granada',
  'Grécia',
  'Guatemala',
  'Guiana',
  'Guiné',
  'Guiné-Bissau',
  'Guiné Equatorial',
  'Haiti',
  'Honduras',
  'Hungria',
  'Iémen',
  'Índia',
  'Indonésia',
  'Irão',
  'Iraque',
  'Irlanda',
  'Islândia',
  'Israel',
  'Itália',
  'Jamaica',
  'Japão',
  'Jordânia',
  'Kuwait',
  'Laos',
  'Lesoto',
  'Letónia',
  'Líbano',
  'Libéria',
  'Líbia',
  'Liechtenstein',
  'Lituânia',
  'Luxemburgo',
  'Madagáscar',
  'Malásia',
  'Malawi',
  'Maldivas',
  'Mali',
  'Malta',
  'Marrocos',
  'Maurícia',
  'Mauritânia',
  'México',
  'Micronésia',
  'Moçambique',
  'Moldávia',
  'Mónaco',
  'Mongólia',
  'Montenegro',
  'Myanmar',
  'Namíbia',
  'Nauru',
  'Nepal',
  'Nicarágua',
  'Níger',
  'Nigéria',
  'Noruega',
  'Nova Zelândia',
  'Omã',
  'Países Baixos',
  'Palau',
  'Panamá',
  'Papua-Nova Guiné',
  'Paquistão',
  'Paraguai',
  'Peru',
  'Polónia',
  'Portugal',
  'Quénia',
  'Quirguistão',
  'Reino Unido',
  'República Centro-Africana',
  'República Checa',
  'República Democrática do Congo',
  'República do Congo',
  'República Dominicana',
  'Roménia',
  'Ruanda',
  'Rússia',
  'Samoa',
  'Santa Lúcia',
  'São Marino',
  'São Tomé e Príncipe',
  'Senegal',
  'Serra Leoa',
  'Sérvia',
  'Seychelles',
  'Singapura',
  'Síria',
  'Somália',
  'Sri Lanka',
  'Suazilândia',
  'Sudão',
  'Sudão do Sul',
  'Suécia',
  'Suíça',
  'Suriname',
  'Tailândia',
  'Taiwan',
  'Tajiquistão',
  'Tanzânia',
  'Timor-Leste',
  'Togo',
  'Tonga',
  'Trindade e Tobago',
  'Tunísia',
  'Turquemenistão',
  'Turquia',
  'Tuvalu',
  'Ucrânia',
  'Uganda',
  'Uruguai',
  'Uzbequistão',
  'Vanuatu',
  'Vaticano',
  'Venezuela',
  'Vietname',
  'Zâmbia',
  'Zimbabwe'
];

const MOZAMBIQUE_PROVINCES = {
  'Niassa': [
    'Lichinga',
    'Cuamba',
    'Marrupa',
    'Mandimba',
    'Mavago',
    'Mecula',
    'Mecanhelas',
    'Majune',
    'Muembe',
    'Ngauma',
    'Nipepe',
    'Sanga',
    'Metarica',
    'Lago'
  ],
  'Cabo Delgado': [
    'Pemba',
    'Ancuabe',
    'Balama',
    'Chiúre',
    'Ibo',
    'Macomia',
    'Mecúfi',
    'Meluco',
    'Metuge',
    'Mocímboa da Praia',
    'Montepuez',
    'Mueda',
    'Muidumbe',
    'Namuno',
    'Nangade',
    'Palma',
    'Quissanga'
  ],
  'Nampula': [
    'Nampula',
    'Angoche',
    'Eráti',
    'Ilha de Moçambique',
    'Lalaua',
    'Malema',
    'Meconta',
    'Mecubúri',
    'Memba',
    'Mogincual',
    'Mogovolas',
    'Moma',
    'Monapo',
    'Mossuril',
    'Muecate',
    'Murrupula',
    'Nacala-a-Velha',
    'Nacala-Porto',
    'Nacarôa',
    'Rapale',
    'Ribáuè'
  ],
  'Zambézia': [
    'Quelimane',
    'Alto Molócuè',
    'Chinde',
    'Derre',
    'Gilé',
    'Gurúè',
    'Ile',
    'Inhassunge',
    'Lugela',
    'Maganja da Costa',
    'Milange',
    'Mocuba',
    'Mopeia',
    'Morrumbala',
    'Mulevala',
    'Namacurra',
    'Namarroi',
    'Nicoadala',
    'Pebane'
  ],
  'Tete': [
    'Tete',
    'Angónia',
    'Cahora-Bassa',
    'Changara',
    'Chifunde',
    'Chiuta',
    'Dôa',
    'Macanga',
    'Marávia',
    'Moatize',
    'Mutarara',
    'Tsangano',
    'Zumbo'
  ],
  'Manica': [
    'Chimoio',
    'Bárue',
    'Gondola',
    'Guro',
    'Macate',
    'Machaze',
    'Macossa',
    'Manica',
    'Mossurize',
    'Sussundenga',
    'Tambara',
    'Vanduzi'
  ],
  'Sofala': [
    'Beira',
    'Búzi',
    'Caia',
    'Chemba',
    'Cheringoma',
    'Chibabava',
    'Dondo',
    'Gorongosa',
    'Machanga',
    'Maringué',
    'Marromeu',
    'Muanza',
    'Nhamatanda'
  ],
  'Inhambane': [
    'Inhambane',
    'Funhalouro',
    'Govuro',
    'Homoíne',
    'Inharrime',
    'Inhassoro',
    'Jangamo',
    'Mabote',
    'Massinga',
    'Morrumbene',
    'Panda',
    'Vilankulo',
    'Zavala'
  ],
  'Gaza': [
    'Xai-Xai',
    'Bilene',
    'Chibuto',
    'Chicualacuala',
    'Chigubo',
    'Chókwè',
    'Guijá',
    'Limpopo',
    'Mabalane',
    'Manjacaze',
    'Massingir',
    'Mapai',
    'Mandlakazi'
  ],
  'Maputo Província': [
    'Boane',
    'Magude',
    'Manhiça',
    'Marracuene',
    'Matola',
    'Matutuíne',
    'Moamba',
    'Namaacha'
  ],
  'Maputo Cidade': [
    'KaMpfumo',
    'Nlhamankulu',
    'KaMaxakeni',
    'KaMavota',
    'KaMubukwana',
    'KaTembe',
    'KaNyaka'
  ]
};

function FounderPortal({ session, onExit }) {
  const [registration, setRegistration] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const countryRef = useRef(null);

  const [countrySearch, setCountrySearch] = useState('Moçambique');
  const [countryOpen, setCountryOpen] = useState(false);

  const [form, setForm] = useState({
    name: '',
    trade_name: '',
    nuit: '',
    email: session?.user?.email || '',
    phone: session?.user?.user_metadata?.phone || '',
    address: '',
    country: 'Moçambique',
    category: '',
    province: '',
    district: '',
    neighborhood: '',
    street: '',
    address_number: '',
    reference_point: '',
    vat_rate: '',
    branch_name: 'Sede',
    branch_code: 'SEDE',
    branch_address: '',
    branch_phone: session?.user?.user_metadata?.phone || ''
  });

  const mozambique = form.country === 'Moçambique';

  const availableDistricts = MOZAMBIQUE_PROVINCES[form.province] || [];

  async function loadRegistration() {
    if (!supabase) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');

    try {
      const { data, error } = await supabase.rpc(
        'get_my_company_registration'
      );

      if (error) throw error;

      const result = Array.isArray(data) ? data[0] : data;

      setRegistration(result || null);

      if (result?.company) {
        const company = result.company;

        setForm(previous => ({
          ...previous,
          name: company.name || '',
          trade_name: company.trade_name || '',
          nuit: company.nuit || '',
          email: company.email || previous.email,
          phone: company.phone || previous.phone,
          address: company.address || '',
          country: company.country || 'Moçambique',
          category: company.category || '',
          province: company.province || '',
          district: company.district || '',
          neighborhood: company.neighborhood || '',
          street: company.street || '',
          address_number: company.address_number || '',
          reference_point: company.reference_point || '',
          vat_rate: company.vat_rate == null
            ? ''
            : String(company.vat_rate)
        }));

        setCountrySearch(company.country || 'Moçambique');
      }

    } catch (err) {
      console.error('Erro ao consultar candidatura:', err);

      setError(
        'Não foi possível consultar o estado da candidatura. Tente novamente.'
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadRegistration();
  }, []);

  useEffect(() => {
    function handleOutsideClick(event) {
      if (
        countryRef.current &&
        !countryRef.current.contains(event.target)
      ) {
        setCountryOpen(false);
      }
    }

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('touchstart', handleOutsideClick);

    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('touchstart', handleOutsideClick);
    };
  }, []);

  function updateField(e) {
    const { name, value } = e.target;

    setForm(previous => ({
      ...previous,
      [name]: value
    }));
  }

  function selectCountry(country) {
    setForm(previous => ({
      ...previous,
      country,
      province: '',
      district: ''
    }));

    setCountrySearch(country);
    setCountryOpen(false);
  }

  const filteredCountries = COUNTRIES.filter(country =>
    country.toLowerCase().normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .includes(
        countrySearch.toLowerCase().normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
      )
  );

  async function submitRegistration(e) {
    e.preventDefault();

    setError('');
    setMessage('');

    if (!session?.user?.email_confirmed_at &&
        !session?.user?.confirmed_at) {
      setError(
        'Confirme primeiro o endereço de email antes de registar a empresa.'
      );
      return;
    }

    if (
      !form.name.trim() ||
      !form.nuit.trim() ||
      !form.email.trim() ||
      !form.phone.trim() ||
      !form.address.trim() ||
      !form.country.trim() ||
      !form.category.trim() ||
      !form.province.trim() ||
      !form.district.trim()
    ) {
      setError('Preencha todos os campos obrigatórios.');
      return;
    }

    let vatRate = null;

    if (form.vat_rate.trim() !== '') {
      vatRate = Number(form.vat_rate);

      if (!Number.isFinite(vatRate) || vatRate < 0 || vatRate > 100) {
        setError('Introduza uma taxa de IVA válida entre 0 e 100.');
        return;
      }
    }

    setBusy(true);

    try {
      const rejected = registration?.company?.status === 'rejected';

      const functionName = rejected
        ? 'resubmit_company_registration'
        : 'submit_company_registration';

      const { error } = await supabase.rpc(functionName, {
        p_name: form.name.trim(),
        p_trade_name: form.trade_name.trim(),
        p_nuit: form.nuit.trim(),
        p_email: form.email.trim(),
        p_phone: form.phone.trim(),
        p_address: form.address.trim(),
        p_country: form.country.trim(),
        p_category: form.category.trim(),
        p_province: form.province.trim(),
        p_district: form.district.trim(),
        p_branch_name: form.branch_name.trim(),
        p_branch_code: form.branch_code.trim(),
        p_branch_address: form.branch_address.trim(),
        p_branch_phone: form.branch_phone.trim(),
        p_neighborhood: form.neighborhood.trim() || null,
        p_street: form.street.trim() || null,
        p_address_number: form.address_number.trim() || null,
        p_reference_point: form.reference_point.trim() || null,
        p_vat_rate: vatRate
      });

      if (error) throw error;

      setMessage(
        'A candidatura foi submetida com sucesso. Aguarde a avaliação do Super Administrador.'
      );

      await loadRegistration();

    } catch (err) {
      console.error('Erro ao submeter empresa:', err);

      setError(
        err.message || 'Não foi possível submeter a candidatura.'
      );
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <div className="loading">
        <div className="mark">X</div>
        <p>A consultar a sua candidatura...</p>
      </div>
    );
  }

  const company = registration?.company || null;
  const companyStatus = company?.status;

  if (companyStatus === 'pending') {
    return (
      <main className="login">
        <section className="loginbox">
          <Brand />

          <p className="eyebrow">REGISTO EMPRESARIAL</p>

          <h1>Candidatura em análise</h1>

          <p className="muted">
            A sua empresa foi registada e está a aguardar
            avaliação pelo Super Administrador.
          </p>

          <div className="notice">
            Empresa: {company.trade_name || company.name}
            <br />
            Estado: Pendente
          </div>

          <button
            className="primary"
            onClick={loadRegistration}
          >
            <RefreshCw size={17} />
            Actualizar estado
          </button>

          <button className="primary" onClick={onExit}>
            <LogOut size={17} />
            Terminar sessão
          </button>
        </section>
      </main>
    );
  }

  if (companyStatus === 'active') {
    return (
      <main className="login">
        <section className="loginbox">
          <Brand />

          <ShieldCheck size={42} />

          <h1>Empresa aprovada!</h1>

          <p className="muted">
            A sua empresa foi aprovada pela administração da XAVISSA.
          </p>

          <div className="notice">
            {company.trade_name || company.name}
          </div>

          <button className="primary" onClick={onExit}>
            <LogOut size={17} />
            Terminar sessão
          </button>
        </section>
      </main>
    );
  }

  return (
    <main className="login">
      <section
        className="loginbox"
        style={{
          width: '100%',
          maxWidth: '680px',
          boxSizing: 'border-box'
        }}
      >
        <Brand />

        <p className="eyebrow">PORTAL DO FUNDADOR</p>

        <h1>
          {companyStatus === 'rejected'
            ? 'Corrigir candidatura'
            : 'Registar empresa'}
        </h1>

        <p className="muted">
          Preencha os dados da sua empresa para solicitar
          a activação na plataforma XAVISSA.
        </p>

        {companyStatus === 'rejected' && (
          <div className="notice">
            <strong>Candidatura rejeitada</strong>
            <p>{company.rejection_reason || 'Consulte a administração.'}</p>
            Pode corrigir os dados e submeter novamente.
          </div>
        )}

        <form onSubmit={submitRegistration}>

          <h3>Identificação da empresa</h3>

          {[
            ['name', 'Nome legal da empresa', true],
            ['trade_name', 'Nome comercial', false],
            ['nuit', 'NUIT', true],
            ['email', 'Email empresarial', true],
            ['phone', 'Telefone empresarial', true],
            ['category', 'Categoria da actividade', true]
          ].map(([field, label, required]) => (
            <div key={field} style={{ marginBottom: '14px' }}>
              <label htmlFor={`company-${field}`}>{label}</label>

              <input
                id={`company-${field}`}
                name={field}
                type={field === 'email' ? 'email' : 'text'}
                value={form[field]}
                onChange={updateField}
                required={required}
                autoComplete="off"
                style={{
                  width: '100%',
                  minHeight: '46px',
                  boxSizing: 'border-box',
                  fontSize: '16px'
                }}
              />
            </div>
          ))}

          <h3 style={{ marginTop: '28px' }}>Localização da empresa</h3>

          <div
            ref={countryRef}
            style={{ position: 'relative', marginBottom: '14px' }}
          >
            <label htmlFor="country-search">País</label>

            <input
              id="country-search"
              type="text"
              value={countrySearch}
              placeholder="Pesquisar país..."
              autoComplete="off"
              onFocus={() => {
                setCountryOpen(true);
                setCountrySearch(form.country);
              }}
              onChange={e => {
                setCountrySearch(e.target.value);
                setCountryOpen(true);
              }}
              onKeyDown={e => {
                if (e.key === 'Escape') {
                  setCountryOpen(false);
                  setCountrySearch(form.country);
                }

                if (e.key === 'Enter' && filteredCountries.length > 0) {
                  e.preventDefault();
                  selectCountry(filteredCountries[0]);
                }
              }}
              role="combobox"
              aria-expanded={countryOpen}
              aria-controls="country-options"
              aria-autocomplete="list"
              style={{
                width: '100%',
                minHeight: '48px',
                boxSizing: 'border-box',
                fontSize: '16px'
              }}
            />

            {countryOpen && (
              <div
                id="country-options"
                role="listbox"
                style={{
                  position: 'absolute',
                  zIndex: 1000,
                  top: '100%',
                  left: 0,
                  right: 0,
                  maxHeight: '230px',
                  overflowY: 'auto',
                  background: '#fff',
                  border: '1px solid #dce3dc',
                  borderRadius: '12px',
                  marginTop: '4px',
                  boxShadow: '0 8px 24px rgba(0,0,0,0.12)'
                }}
              >
                {filteredCountries.length === 0 ? (
                  <div style={{ padding: '14px' }}>
                    Nenhum país encontrado.
                  </div>
                ) : (
                  filteredCountries.map(country => (
                    <button
                      key={country}
                      type="button"
                      role="option"
                      aria-selected={form.country === country}
                      onClick={() => selectCountry(country)}
                      style={{
                        display: 'block',
                        width: '100%',
                        minHeight: '44px',
                        textAlign: 'left',
                        padding: '12px 15px',
                        border: 'none',
                        borderBottom: '1px solid #edf0ed',
                        background: form.country === country
                          ? '#edf5ed'
                          : '#fff',
                        color: '#17251a',
                        fontSize: '16px',
                        cursor: 'pointer'
                      }}
                    >
                      {country}
                      {form.country === country ? ' ✓' : ''}
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          <div style={{ marginBottom: '14px' }}>
            <label htmlFor="province">Província / Estado / Região</label>

            {mozambique ? (
              <select
                id="province"
                name="province"
                value={form.province}
                onChange={e => {
                  setForm(previous => ({
                    ...previous,
                    province: e.target.value,
                    district: ''
                  }));
                }}
                required
                style={{
                  width: '100%',
                  minHeight: '48px',
                  fontSize: '16px',
                  boxSizing: 'border-box'
                }}
              >
                <option value="">Seleccione a província</option>

                {Object.keys(MOZAMBIQUE_PROVINCES).map(province => (
                  <option key={province} value={province}>
                    {province}
                  </option>
                ))}
              </select>
            ) : (
              <input
                id="province"
                name="province"
                value={form.province}
                onChange={updateField}
                placeholder="Introduza a região ou província"
                required
                style={{
                  width: '100%',
                  minHeight: '48px',
                  boxSizing: 'border-box',
                  fontSize: '16px'
                }}
              />
            )}
          </div>

          <div style={{ marginBottom: '14px' }}>
            <label htmlFor="district">Distrito / Cidade</label>

            {mozambique && availableDistricts.length > 0 ? (
              <select
                id="district"
                name="district"
                value={form.district}
                onChange={updateField}
                required
                style={{
                  width: '100%',
                  minHeight: '48px',
                  fontSize: '16px',
                  boxSizing: 'border-box'
                }}
              >
                <option value="">Seleccione o distrito ou cidade</option>

                {availableDistricts.map(district => (
                  <option key={district} value={district}>
                    {district}
                  </option>
                ))}
              </select>
            ) : (
              <input
                id="district"
                name="district"
                value={form.district}
                onChange={updateField}
                placeholder="Introduza o distrito ou cidade"
                required
                style={{
                  width: '100%',
                  minHeight: '48px',
                  boxSizing: 'border-box',
                  fontSize: '16px'
                }}
              />
            )}
          </div>

          <h3 style={{ marginTop: '28px' }}>Endereço detalhado</h3>

          {[
            ['address', 'Endereço geral', true],
            ['neighborhood', 'Bairro / Povoação', false],
            ['street', 'Rua / Avenida', false],
            ['address_number', 'Número / Quarteirão', false],
            ['reference_point', 'Ponto de referência', false]
          ].map(([field, label, required]) => (
            <div key={field} style={{ marginBottom: '14px' }}>
              <label htmlFor={`address-${field}`}>{label}</label>

              <input
                id={`address-${field}`}
                name={field}
                value={form[field]}
                onChange={updateField}
                required={required}
                style={{
                  width: '100%',
                  minHeight: '46px',
                  boxSizing: 'border-box',
                  fontSize: '16px'
                }}
              />
            </div>
          ))}

          <h3 style={{ marginTop: '28px' }}>Informação fiscal</h3>

          <div style={{ marginBottom: '14px' }}>
            <label htmlFor="vat_rate">Taxa de IVA (%)</label>

            <input
              id="vat_rate"
              name="vat_rate"
              type="number"
              min="0"
              max="100"
              step="0.01"
              value={form.vat_rate}
              onChange={updateField}
              placeholder="Deixe vazio se não aplicável"
              style={{
                width: '100%',
                minHeight: '46px',
                boxSizing: 'border-box',
                fontSize: '16px'
              }}
            />

            <small className="muted">
              Campo opcional. Pode deixar em branco caso a taxa
              não esteja definida ou não seja aplicável.
            </small>
          </div>

          <h3 style={{ marginTop: '28px' }}>Dados da sede</h3>

          {[
            ['branch_name', 'Nome da sede'],
            ['branch_code', 'Código da sede'],
            ['branch_address', 'Endereço da sede'],
            ['branch_phone', 'Telefone da sede']
          ].map(([field, label]) => (
            <div key={field} style={{ marginBottom: '14px' }}>
              <label htmlFor={`branch-${field}`}>{label}</label>

              <input
                id={`branch-${field}`}
                name={field}
                value={form[field]}
                onChange={updateField}
                required
                style={{
                  width: '100%',
                  minHeight: '46px',
                  boxSizing: 'border-box',
                  fontSize: '16px'
                }}
              />
            </div>
          ))}

          <button
            className="primary"
            type="submit"
            disabled={busy}
            style={{
              width: '100%',
              marginTop: '18px',
              minHeight: '50px'
            }}
          >
            {busy
              ? 'A submeter...'
              : companyStatus === 'rejected'
                ? 'Reenviar candidatura'
                : 'Submeter empresa'}

            {!busy && <ArrowRight size={17} />}
          </button>
        </form>

        {error && (
          <div className="notice" role="alert">
            {error}
          </div>
        )}

        {message && (
          <div className="notice" role="status">
            {message}
          </div>
        )}

        <button
          className="primary"
          onClick={onExit}
          style={{ marginTop: '15px', width: '100%' }}
        >
          <LogOut size={17} />
          Terminar sessão
        </button>
      </section>
    </main>
  );
}
function AiSubmitterPortal({ session, onExit }) {
  const [models, setModels] = useState([]);
  const [form, setForm] = useState({ name: '', agentCode: '', description: '', instructions: '', modelId: '', riskLevel: 'moderate' });
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    let active = true;
    async function loadModels() {
      try {
        const { data, error } = await supabase
          .rpc('list_active_ai_models_for_submitter');
        if (error) throw error;
        if (active) setModels(data || []);
      } catch (error) {
        if (active) setMessage({ type: 'error', text: error?.message || 'Não foi possível consultar modelos activos.' });
      } finally {
        if (active) setLoading(false);
      }
    }
    loadModels();
    return () => { active = false; };
  }, []);

  const update = (key, value) => setForm(current => ({ ...current, [key]: value }));

  const submit = async event => {
    event.preventDefault();
    const name = form.name.trim();
    const code = form.agentCode.trim().toLowerCase();
    const description = form.description.trim();
    const instructions = form.instructions.trim();
    if (name.length < 2 || name.length > 120) return setMessage({ type: 'error', text: 'O nome deve ter entre 2 e 120 caracteres.' });
    if (!/^[a-z][a-z0-9_]{2,63}$/.test(code)) return setMessage({ type: 'error', text: 'O código deve começar por letra e conter 3 a 64 caracteres: letras minúsculas, números ou underscore.' });
    if (description.length < 10 || description.length > 2000) return setMessage({ type: 'error', text: 'A descrição deve ter entre 10 e 2000 caracteres.' });
    if (instructions.length < 10 || instructions.length > 12000) return setMessage({ type: 'error', text: 'As instruções devem ter entre 10 e 12000 caracteres.' });
    if (form.modelId && !models.some(model => model.id === form.modelId)) return setMessage({ type: 'error', text: 'Seleccione um modelo activo da lista.' });
    setBusy(true);
    setMessage({ type: '', text: '' });
    try {
      const { data, error } = await supabase.rpc('submit_ai_admin_agent_proposal', {
        p_name: name,
        p_agent_code: code,
        p_description: description,
        p_instructions: instructions,
        p_model_id: form.modelId || null,
        p_risk_level: form.riskLevel
      });
      if (error) throw error;
      if (data?.success !== true || !data?.approval_request_id) throw new Error('O servidor não confirmou a submissão da proposta.');
      setMessage({ type: 'success', text: 'Proposta submetida para revisão do Administrador Principal. O agente permanece em rascunho e não pode executar nem ser activado.' });
      setForm({ name: '', agentCode: '', description: '', instructions: '', modelId: '', riskLevel: 'moderate' });
    } catch (error) {
      setMessage({ type: 'error', text: error?.message || 'Não foi possível submeter a proposta. Confirme se o mecanismo foi instalado e autorizado.' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="login">
      <section className="loginbox" style={{ width: '100%', maxWidth: 760, boxSizing: 'border-box' }}>
        <Brand />
        <p className="eyebrow">XAVISSA AI · SUBMISSÃO</p>
        <h1>Proposta de agente IA</h1>
        <p className="muted">Sessão: {session?.user?.email || session?.user?.id}. Submeta uma proposta para avaliação. A submissão não cria autorização de execução nem activa o agente.</p>
        <form onSubmit={submit} style={{ display: 'grid', gap: 12 }}>
          <label style={{ display: 'grid', gap: 5 }}>Nome do agente
            <input required maxLength={120} value={form.name} onChange={event => update('name', event.target.value)} />
          </label>
          <label style={{ display: 'grid', gap: 5 }}>Código único
            <input required maxLength={64} value={form.agentCode} onChange={event => update('agentCode', event.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '_'))} placeholder="exemplo_agente_ia" />
          </label>
          <label style={{ display: 'grid', gap: 5 }}>Descrição funcional
            <textarea required minLength={10} maxLength={2000} rows={4} value={form.description} onChange={event => update('description', event.target.value)} />
          </label>
          <label style={{ display: 'grid', gap: 5 }}>Instruções e limites do agente
            <textarea required minLength={10} maxLength={12000} rows={6} value={form.instructions} onChange={event => update('instructions', event.target.value)} />
          </label>
          <label style={{ display: 'grid', gap: 5 }}>Modelo de IA activo
            <select value={form.modelId} onChange={event => update('modelId', event.target.value)} style={fieldStyle}>
              <option value="">A definir pelo revisor</option>
              {models.map(model => <option key={model.id} value={model.id}>{model.model_name || model.model_code || model.id}</option>)}
            </select>
            <small className="muted">{loading ? 'A consultar modelos...' : 'A selecção é uma recomendação sujeita a revisão.'}</small>
          </label>
          <label style={{ display: 'grid', gap: 5 }}>Nível de risco proposto
            <select value={form.riskLevel} onChange={event => update('riskLevel', event.target.value)} style={fieldStyle}>
              <option value="low">Baixo</option><option value="moderate">Moderado</option><option value="high">Alto</option><option value="critical">Crítico</option>
            </select>
          </label>
          <button className="primary" type="submit" disabled={busy}>{busy ? 'A submeter...' : 'Submeter para revisão'}</button>
        </form>
        {message.text && <div className="notice" role="status">{message.text}</div>}
        <div className="secure"><ShieldCheck size={15} /> Acesso limitado. Aprovação e activação continuam reservadas ao fluxo administrativo autorizado.</div>
        <button className="primary" type="button" onClick={onExit}><LogOut size={17} /> Terminar sessão</button>
      </section>
    </main>
  );
}

/* VERIFICAÇÃO DE PERMISSÕES */

function AccessControl({ session, onExit }) {
  const [status, setStatus] = useState('checking');

  useEffect(() => {
    let active = true;
    let checking = false;
    let intervalId = null;

    async function verifyAccess() {
      if (checking) return;
      checking = true;

      if (!supabase || !session?.user?.id) {
        if (active) setStatus('blocked');
        checking = false;
        return;
      }

      try {
        // Verificar primeiro o estado global da conta.
        const profileResult = await supabase
          .from('user_profiles')
          .select('account_status, platform_role')
          .eq('id', session.user.id)
          .maybeSingle();

        if (profileResult.error || !profileResult.data) {
          if (active) setStatus('blocked');
          return;
        }

        if (profileResult.data.account_status !== 'approved') {
          if (active) setStatus('blocked');
          if (active) await onExit();
          return;
        }

        const [platformResult, primaryResult] = await Promise.all([
          supabase.rpc('is_platform_admin'),
          supabase.rpc('is_primary_admin')
        ]);

        if (platformResult.error || primaryResult.error) {
          throw new Error('Falha na verificação de permissões.');
        }

        const authorized =
          platformResult.data === true &&
          primaryResult.data === true;

        if (authorized) {
          if (active) setStatus('authorized');
          return;
        }

        const submitterResult = await supabase
          .from('ai_admin_submitters')
          .select('status')
          .eq('user_id', session.user.id)
          .maybeSingle();

        if (submitterResult.error) {
          // Migração ainda não instalada ou acesso indisponível: não conceder acesso.
          if (active) setStatus('denied');
          return;
        }

        if (active) {
          setStatus(submitterResult.data?.status === 'active' ? 'submitter' : 'denied');
        }
      } catch {
        // Falha de verificação nunca concede acesso ao painel.
        if (active) setStatus('blocked');
      } finally {
        checking = false;
      }
    }

    setStatus('checking');
    verifyAccess();

    // Revalidar periodicamente e quando o utilizador regressar à aplicação.
    intervalId = window.setInterval(verifyAccess, 30000);

    function handleVisibilityChange() {
      if (document.visibilityState === 'visible') verifyAccess();
    }

    window.addEventListener('focus', verifyAccess);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      active = false;
      if (intervalId) window.clearInterval(intervalId);
      window.removeEventListener('focus', verifyAccess);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [session?.user?.id, onExit]);

  if (status === 'checking') {
    return (
      <div className="loading">
        <div className="mark">X</div>
        <p>A verificar o estado e as permissões da conta...</p>
      </div>
    );
  }

  if (status === 'blocked') {
    return (
      <main className="loading">
        <section className="card">
          <h2>Acesso indisponível</h2>
          <p>Não foi possível validar o estado desta conta ou ela não está aprovada para utilizar o XAVISSA. Termine a sessão e tente novamente. Se o problema continuar, contacte o administrador da plataforma.</p>
          <button onClick={onExit} style={{ marginTop: '15px' }}>
            Terminar sessão
          </button>
        </section>
      </main>
    );
  }

  if (status === 'submitter') {
    return <AiSubmitterPortal session={session} onExit={onExit} />;
  }

  if (status === 'denied') {
    return (
      <FounderPortal
        session={session}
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
