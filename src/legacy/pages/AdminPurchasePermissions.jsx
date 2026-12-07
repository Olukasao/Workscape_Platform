import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Ban,
  Building2,
  CheckCircle2,
  ChevronDown,
  Eye,
  History,
  Loader2,
  PackageCheck,
  Save,
  Search,
  ShieldCheck,
  ShoppingCart,
  UserRound,
  Users,
  X,
} from 'lucide-react';
import api from '../services/api';
import styles from '../styles/AdminPurchasePermissions.module.css';
import { getPerfilLabel } from '../utils/perfis';

/** Grupos em linguagem simples para as permissões avançadas (as chaves vêm do servidor). */
const PERMISSION_GROUPS = [
  { title: 'Entrar e pedir', keys: ['purchase_module.access', 'purchase_request.create', 'purchase_request.view_own'] },
  { title: 'Ver pedidos de outros', keys: ['purchase_request.view_department', 'purchase_request.view_all', 'purchase_attachment.view', 'purchase_financial.view'] },
  { title: 'Almoxarifado (quem compra)', keys: ['purchase_panel.view', 'purchase_request.assign', 'purchase_request.change_status', 'purchase_quote.manage', 'purchase_order.manage', 'purchase_receipt.manage'] },
  { title: 'Aprovação e relatórios', keys: ['purchase_approval.manage', 'purchase_report.export'] },
  { title: 'Administração do módulo', keys: ['purchase_settings.manage', 'purchase_permissions.manage'] },
];

const PROFILE_ICONS = { solicitante: ShoppingCart, almoxarifado: PackageCheck, aprovador: CheckCircle2, administrador_modulo: ShieldCheck };

const formatDateTime = (value) => (value
  ? new Date(value).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
  : '');

const normalizeText = (value) => String(value || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const grantMapKey = (type, id) => `${type}:${id}`;

const SUBJECT_TABS = [
  { type: 'user', label: 'Pessoas', icon: Users },
  { type: 'department', label: 'Setores', icon: Building2 },
  { type: 'role', label: 'Cargos', icon: UserRound },
];

export default function AdminPurchasePermissions() {
  const navigate = useNavigate();
  const token = useMemo(() => sessionStorage.getItem('token'), []);
  const headers = useMemo(() => ({ Authorization: `Bearer ${token}` }), [token]);

  const [data, setData] = useState({ catalog: [], profiles: [], roles: [], departments: [], users: [], grants: [], history: [] });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [tab, setTab] = useState('user');
  const [search, setSearch] = useState('');
  const [onlyWithAccess, setOnlyWithAccess] = useState(false);
  const [selectedId, setSelectedId] = useState('');
  const [form, setForm] = useState({ profile_id: '', access_blocked: false, permissions: {} });
  const [dirty, setDirty] = useState(false);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [profilesOpen, setProfilesOpen] = useState(false);
  const [editProfileId, setEditProfileId] = useState('');
  const [profileForm, setProfileForm] = useState({ name: '', description: '', permissions: {} });

  const labels = useMemo(() => Object.fromEntries(data.catalog.map((item) => [item.key, item.label])), [data.catalog]);

  const grantsByKey = useMemo(() => {
    const map = new Map();
    data.grants.forEach((grant) => {
      map.set(grant.subject_type === 'role' ? grantMapKey('role', grant.subject_key) : grantMapKey(grant.subject_type, grant.subject_id), grant);
    });
    return map;
  }, [data.grants]);

  const grantOf = useCallback((type, subject) => grantsByKey.get(grantMapKey(type, subject.id)), [grantsByKey]);

  const subjects = useMemo(() => {
    let list;
    if (tab === 'role') {
      list = data.roles.map((role) => ({ id: role.id, label: getPerfilLabel(role.id), subtitle: 'Todos com este cargo', isAdminRole: role.id === 'admin' }));
    } else if (tab === 'department') {
      list = data.departments.map((department) => ({ id: department.id, label: department.name, subtitle: 'Todos deste setor' }));
    } else {
      list = data.users.map((user) => ({
        id: user.id,
        label: user.nome,
        subtitle: `${user.setor_nome || 'Sem setor'} · ${getPerfilLabel(user.perfil)}`,
        isAdminRole: user.perfil === 'admin',
        search: `${user.nome} ${user.email} ${user.setor_nome}`,
      }));
    }
    const query = normalizeText(search);
    return list.filter((subject) => {
      if (query && !normalizeText(subject.search || subject.label).includes(query)) return false;
      if (onlyWithAccess) {
        const grant = grantOf(tab, subject);
        return subject.isAdminRole || (grant && !grant.access_blocked && Object.values(grant.permissions || {}).some(Boolean));
      }
      return true;
    });
  }, [data, grantOf, onlyWithAccess, search, tab]);

  const selected = subjects.find((subject) => String(subject.id) === String(selectedId)) || null;

  const loadData = useCallback(async () => {
    if (!token) { navigate('/login', { replace: true }); return; }
    try {
      setError('');
      const { data: response } = await api.get('/admin/purchase-permissions', { headers });
      setData({
        catalog: response.catalog || [],
        profiles: response.profiles || [],
        roles: response.roles || [],
        departments: response.departments || [],
        users: response.users || [],
        grants: response.grants || [],
        history: response.history || [],
      });
    } catch (err) {
      if (err.response?.status === 403) setError('Seu usuário não pode gerenciar as permissões de compras.');
      else if (!err.response) setError('Não foi possível conectar ao servidor do chat.');
      else setError(err.response?.data?.error || 'Não foi possível carregar as permissões.');
    } finally {
      setLoading(false);
    }
  }, [headers, navigate, token]);

  useEffect(() => { loadData(); }, [loadData]);

  // Ao escolher outro alvo (ou recarregar), o formulário volta ao que está salvo.
  useEffect(() => {
    if (!selected) return;
    const grant = grantOf(tab, selected);
    setForm({
      profile_id: grant?.profile_id ? String(grant.profile_id) : '',
      access_blocked: Boolean(grant?.access_blocked),
      permissions: { ...(grant?.permissions || {}) },
    });
    setDirty(false);
  }, [selected?.id, tab, grantOf]); // eslint-disable-line react-hooks/exhaustive-deps

  const changeTab = (next) => { setTab(next); setSelectedId(''); setSearch(''); setFeedback(''); };

  const chooseProfile = (profile) => {
    setForm((current) => ({
      ...current,
      profile_id: profile ? String(profile.id) : '',
      permissions: profile ? { ...profile.permissions } : {},
    }));
    setDirty(true);
  };

  const togglePermission = (key, checked) => {
    setForm((current) => ({ ...current, permissions: { ...current.permissions, [key]: checked } }));
    setDirty(true);
  };

  const save = async () => {
    if (!selected) return;
    const endpoint = tab === 'role'
      ? `/admin/purchase-permissions/roles/${selected.id}`
      : tab === 'department'
        ? `/admin/purchase-permissions/departments/${selected.id}`
        : `/admin/purchase-permissions/users/${selected.id}`;
    try {
      setSaving(true);
      setError('');
      await api.put(endpoint, { profile_id: form.profile_id || null, access_blocked: form.access_blocked, permissions: form.permissions }, { headers });
      setFeedback(`Acesso de ${selected.label} salvo.`);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.error || 'Não foi possível salvar.');
    } finally {
      setSaving(false);
    }
  };

  const openProfileEditor = (profile) => {
    setEditProfileId(String(profile.id));
    setProfileForm({ name: profile.name, description: profile.description || '', permissions: { ...profile.permissions } });
  };

  const saveProfile = async () => {
    if (!editProfileId) return;
    try {
      setSaving(true);
      setError('');
      await api.put(`/admin/purchase-permission-profiles/${editProfileId}`, profileForm, { headers });
      setFeedback('Perfil atualizado. Quem usa este perfil e for salvo de novo recebe as mudanças.');
      setEditProfileId('');
      await loadData();
    } catch (err) {
      setError(err.response?.data?.error || 'Não foi possível salvar o perfil.');
    } finally {
      setSaving(false);
    }
  };

  const activeProfile = data.profiles.find((profile) => String(profile.id) === String(form.profile_id));
  const hasAnyPermission = Object.values(form.permissions || {}).some(Boolean);
  const accessLabel = form.access_blocked ? 'Bloqueado' : activeProfile ? activeProfile.name : hasAnyPermission ? 'Personalizado' : 'Sem acesso';

  if (loading) return <main className={styles.page}><div className={styles.loading}><Loader2 size={20} className={styles.spin} /> Carregando permissões…</div></main>;

  return (
    <main className={styles.page}>
      <header className={styles.hero}>
        <div>
          <span className={styles.eyebrow}><ShoppingCart size={14} /> Compras e Almoxarifado</span>
          <h1>Quem acessa Compras</h1>
          <p>Escolha uma pessoa, um setor ou um cargo e dê um perfil de acesso. Administradores do sistema sempre têm acesso total.</p>
        </div>
        <div className={styles.heroActions}>
          <button type="button" className={styles.ghostButton} onClick={() => navigate('/admin')}><ArrowLeft size={16} /> Voltar</button>
          <button type="button" className={styles.ghostButton} onClick={() => navigate('/solicitacoes')}><Eye size={16} /> Ver como usuário</button>
        </div>
      </header>

      {error && <div className={styles.errorBox}>{error}<button type="button" onClick={() => setError('')} aria-label="Fechar"><X size={14} /></button></div>}
      {feedback && <div className={styles.successBox}><CheckCircle2 size={16} />{feedback}<button type="button" onClick={() => setFeedback('')} aria-label="Fechar"><X size={14} /></button></div>}

      <div className={styles.layout}>
        <section className={styles.listCard}>
          <div className={styles.tabs} role="tablist">
            {SUBJECT_TABS.map(({ type, label, icon: Icon }) => (
              <button key={type} type="button" role="tab" aria-selected={tab === type} className={tab === type ? styles.tabActive : ''} onClick={() => changeTab(type)}>
                <Icon size={15} /> {label}
              </button>
            ))}
          </div>
          <label className={styles.search}>
            <Search size={16} />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={tab === 'user' ? 'Buscar pessoa…' : 'Buscar…'} />
          </label>
          <label className={styles.filterToggle}>
            <input type="checkbox" checked={onlyWithAccess} onChange={(event) => setOnlyWithAccess(event.target.checked)} />
            Mostrar só quem tem acesso
          </label>
          <ul className={styles.subjectList}>
            {subjects.map((subject) => {
              const grant = grantOf(tab, subject);
              const anyAccess = grant && !grant.access_blocked && Object.values(grant.permissions || {}).some(Boolean);
              const badge = subject.isAdminRole ? { text: 'Acesso total', tone: 'admin' }
                : grant?.access_blocked ? { text: 'Bloqueado', tone: 'blocked' }
                  : anyAccess ? { text: grant.profile_name || 'Personalizado', tone: 'ok' }
                    : { text: 'Sem acesso', tone: 'none' };
              return (
                <li key={subject.id}>
                  <button type="button" className={String(selected?.id) === String(subject.id) ? styles.subjectActive : ''} onClick={() => setSelectedId(String(subject.id))}>
                    <span className={styles.avatar}>{String(subject.label).trim().slice(0, 1).toUpperCase()}</span>
                    <span className={styles.subjectText}><strong>{subject.label}</strong><small>{subject.subtitle}</small></span>
                    <span className={`${styles.badge} ${styles[`badge_${badge.tone}`]}`}>{badge.text}</span>
                  </button>
                </li>
              );
            })}
            {!subjects.length && <li className={styles.emptyList}>Ninguém encontrado.</li>}
          </ul>
        </section>

        <section className={styles.detailCard}>
          {!selected ? (
            <div className={styles.placeholder}>
              <ShoppingCart size={34} />
              <strong>Escolha alguém na lista</strong>
              <span>Depois é só clicar no perfil que a pessoa deve ter.</span>
            </div>
          ) : (
            <>
              <div className={styles.detailHeader}>
                <div>
                  <small>{tab === 'user' ? 'Pessoa' : tab === 'department' ? 'Setor' : 'Cargo'}</small>
                  <h2>{selected.label}</h2>
                  <span className={styles.current}>Acesso atual: <b>{accessLabel}</b></span>
                </div>
                <button type="button" className={styles.saveButton} onClick={save} disabled={saving || !dirty}>
                  {saving ? <Loader2 size={16} className={styles.spin} /> : <Save size={16} />}
                  {dirty ? 'Salvar acesso' : 'Salvo'}
                </button>
              </div>

              {selected.isAdminRole && (
                <div className={styles.notice}><ShieldCheck size={16} /> Administradores do sistema têm acesso total a Compras, independente do que for marcado aqui.</div>
              )}

              <h3 className={styles.sectionTitle}>Perfil de acesso</h3>
              <div className={styles.profileGrid}>
                <button type="button" className={`${styles.profileCard} ${!form.profile_id && !hasAnyPermission ? styles.profileSelected : ''}`} onClick={() => chooseProfile(null)}>
                  <span className={styles.profileIcon}><Ban size={20} /></span>
                  <strong>Sem acesso</strong>
                  <small>Não vê Compras na barra lateral.</small>
                </button>
                {data.profiles.map((profile) => {
                  const Icon = PROFILE_ICONS[profile.slug] || ShieldCheck;
                  return (
                    <button key={profile.id} type="button" className={`${styles.profileCard} ${String(form.profile_id) === String(profile.id) ? styles.profileSelected : ''}`} onClick={() => chooseProfile(profile)}>
                      <span className={styles.profileIcon}><Icon size={20} /></span>
                      <strong>{profile.name}</strong>
                      <small>{profile.description}</small>
                    </button>
                  );
                })}
              </div>

              <label className={styles.blockRow}>
                <input type="checkbox" checked={form.access_blocked} onChange={(event) => { setForm((current) => ({ ...current, access_blocked: event.target.checked })); setDirty(true); }} />
                <span><strong>Bloquear de vez</strong><small>Barra o acesso mesmo que o setor ou cargo da pessoa tenha permissão.</small></span>
              </label>

              <button type="button" className={styles.disclosure} aria-expanded={advancedOpen} onClick={() => setAdvancedOpen((open) => !open)}>
                <ChevronDown size={16} className={advancedOpen ? styles.rotated : ''} /> Ajustes avançados <small>escolher permissão por permissão</small>
              </button>
              {advancedOpen && (
                <div className={styles.advanced}>
                  {PERMISSION_GROUPS.map((group) => (
                    <fieldset key={group.title}>
                      <legend>{group.title}</legend>
                      {group.keys.filter((key) => labels[key]).map((key) => (
                        <label key={key}>
                          <input type="checkbox" checked={Boolean(form.permissions?.[key])} onChange={(event) => togglePermission(key, event.target.checked)} />
                          {labels[key]}
                        </label>
                      ))}
                    </fieldset>
                  ))}
                </div>
              )}
            </>
          )}
        </section>
      </div>

      <section className={styles.footerCard}>
        <button type="button" className={styles.disclosure} aria-expanded={profilesOpen} onClick={() => setProfilesOpen((open) => !open)}>
          <ChevronDown size={16} className={profilesOpen ? styles.rotated : ''} /> Editar o que cada perfil permite
        </button>
        {profilesOpen && (
          <div className={styles.profileEditor}>
            <div className={styles.profileChips}>
              {data.profiles.map((profile) => (
                <button key={profile.id} type="button" className={String(editProfileId) === String(profile.id) ? styles.tabActive : ''} onClick={() => openProfileEditor(profile)}>{profile.name}</button>
              ))}
            </div>
            {editProfileId && (
              <div className={styles.profileForm}>
                <label>Nome<input value={profileForm.name} onChange={(event) => setProfileForm((current) => ({ ...current, name: event.target.value }))} /></label>
                <label>Descrição<textarea rows={2} value={profileForm.description} onChange={(event) => setProfileForm((current) => ({ ...current, description: event.target.value }))} /></label>
                <div className={styles.advanced}>
                  {PERMISSION_GROUPS.map((group) => (
                    <fieldset key={group.title}>
                      <legend>{group.title}</legend>
                      {group.keys.filter((key) => labels[key]).map((key) => (
                        <label key={key}>
                          <input type="checkbox" checked={Boolean(profileForm.permissions?.[key])} onChange={(event) => setProfileForm((current) => ({ ...current, permissions: { ...current.permissions, [key]: event.target.checked } }))} />
                          {labels[key]}
                        </label>
                      ))}
                    </fieldset>
                  ))}
                </div>
                <button type="button" className={styles.saveButton} onClick={saveProfile} disabled={saving}><ShieldCheck size={16} /> Salvar perfil</button>
              </div>
            )}
          </div>
        )}

        <button type="button" className={styles.disclosure} aria-expanded={historyOpen} onClick={() => setHistoryOpen((open) => !open)}>
          <ChevronDown size={16} className={historyOpen ? styles.rotated : ''} /> <History size={15} /> Histórico de alterações
        </button>
        {historyOpen && (
          <ul className={styles.history}>
            {data.history.map((entry) => (
              <li key={entry.id}><strong>{entry.action}</strong><span>{entry.user?.nome || 'Sistema'} · {formatDateTime(entry.created_at)}</span></li>
            ))}
            {!data.history.length && <li>Sem alterações registradas.</li>}
          </ul>
        )}
      </section>
    </main>
  );
}
