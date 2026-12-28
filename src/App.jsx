import { useEffect, useState, useRef } from 'react';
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
  Archive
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
        setMsg('Não foi possível iniciar sessão. Verifique os dados e tente novamente.');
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
        'Empresa aprovada com sucesso. O fundador e o gestor principal foram activados.'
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
<Route path="/empresas" element={<Empresas />} />
        {items.slice(1).filter(([t, p]) => p !== '/empresas').map(([t, p]) => (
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
