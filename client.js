window.__ModuleLoader__.load({
  id: '@local/sub-search',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const NS = 'settings.subSearch';
    const refs = { iflow: 'SUB_SEARCH_IFLOW', bing: 'SUB_SEARCH_BING' };
    const toDraft = value => ({ provider: value.provider || 'iflow', iflowBaseUrl: value.iflowBaseUrl || '', bingBaseUrl: value.bingBaseUrl || '', bingRssBaseUrl: value.bingRssBaseUrl || '', maxResults: String(value.maxResults ?? 10) });
    function unwrap(response) { if (!response.ok) throw new Error(response.error?.message || 'Remote operation failed'); return response.value; }
    const en = {
      title: 'Sub Search settings', intro: 'Choose the service used by Sub Search. Save settings and credentials separately.',
      providerSection: 'Search provider', provider: 'Provider', providerHint: 'iFlow supports search and page extraction. Bing offers RSS and Legacy API compatibility.',
      free: 'Free mode', freeHint: 'Use Bing RSS without an API key.', rssMode: 'Bing RSS', legacyMode: 'Legacy API',
      freeNotice: 'RSS may return no results and is subject to Microsoft’s usage terms. Page retrieval uses direct HTTP, not Bing.',
      legacyNotice: 'The official Bing Search API was retired in 2025. This mode is only for a compatible proxy; page retrieval uses direct HTTP.',
      iflowNotice: 'iFlow trial credits still require an API key. Search and page extraction are provided by iFlow.',
      rssLink: 'RSS endpoint and usage terms', legacyLink: 'API retirement notice', iflowLink: 'iFlow API documentation',
      connectionSection: 'Connection and results', iflowUrl: 'iFlow base URL', bingUrl: 'Bing Legacy base URL', rssUrl: 'Bing RSS base URL',
      urlHint: 'Use a trusted HTTPS address without credentials, query parameters or a fragment. Your API key is sent to this address.',
      rssUrlHint: 'Use an HTTPS base address. Sub Search adds /search and the RSS query parameters.',
      count: 'Maximum results', countHint: '1–50 results; default: 10. A provider may return fewer results.',
      keySection: 'API key', key: 'API key', keyHint: 'Stored separately from settings and never read back. This key belongs to the provider selected above, even before settings are saved.',
      keyPlaceholder: 'Enter a new API key', keyConfiguredPlaceholder: 'Enter a replacement key',
      freeKeyHint: 'Bing RSS needs no API key. Any previously saved Bing key is retained for Legacy mode.',
      configured: 'Configured', missing: 'Not configured', notRequired: 'Not required', keyReadOnly: 'This credential is read-only.',
      saveKey: 'Save key', removeKey: 'Remove stored key', save: 'Save settings', saving: 'Saving…', discard: 'Discard changes',
      saved: 'Settings saved.', keySaved: 'Key saved.', keyRemoved: 'Stored key removed. An environment credential may still apply.',
      loading: 'Loading settings…', credentialLoading: 'Loading credential status…', unavailable: 'Sub Search settings are unavailable. Check that the plugin is enabled.',
      readOnly: 'Settings are read-only. Credential permissions are managed separately.', invalidCount: 'Enter a whole number from 1 to 50.',
      invalidUrl: 'Enter a trusted HTTPS URL without credentials, query parameters or a fragment.',
      failed: 'Could not save settings. Your draft is retained; check permissions or overrides and try again.',
      credentialError: 'Could not load credential status.', keyFailed: 'Could not update the key. Try again.', blankKey: 'Enter a non-empty API key.', retry: 'Retry',
      conflict: 'Settings changed elsewhere. Discard changes to load the latest values before editing again.', unsaved: 'Unsaved changes',
      activationSection: 'Use in Harness', activationHint: 'After saving, open Plugins → Web search and fetch and select Sub Search for Web Search and Web Fetch.',
      localFetchHint: 'In Bing modes, direct HTTP retrieval can access local and intranet addresses. It does not support sign-in, JavaScript-only pages or PDF.',
    };
    const zh = {
      title: 'Sub Search设置', intro: '选择 Sub Search 使用的服务。设置与 API 密钥分别保存。',
      providerSection: '搜索提供商', provider: '提供商', providerHint: 'iFlow 支持搜索与正文提取；Bing 提供 RSS 搜索及 Legacy API 兼容模式。',
      free: '免费模式', freeHint: '使用 Bing RSS 搜索，无需 API 密钥。', rssMode: 'Bing RSS', legacyMode: 'Legacy API',
      freeNotice: 'RSS 可能返回空结果，并受微软使用条款限制。网页抓取使用直接 HTTP，而非 Bing 服务。',
      legacyNotice: '微软官方 Bing Search API 已于 2025 年停用。此模式仅供兼容代理使用；网页抓取通过直接 HTTP 提供。',
      iflowNotice: 'iFlow 即使使用试用积分也需要 API 密钥。搜索和正文提取均由 iFlow 提供。',
      rssLink: 'RSS 地址与使用条款', legacyLink: 'API 停用公告', iflowLink: 'iFlow API 文档',
      connectionSection: '连接与结果', iflowUrl: 'iFlow 基础 URL', bingUrl: 'Bing Legacy 基础 URL', rssUrl: 'Bing RSS 基础 URL',
      urlHint: '仅使用可信的 HTTPS 地址，不含用户信息、查询参数或片段。API 密钥将发送到此地址。',
      rssUrlHint: '使用 HTTPS 基础地址。Sub Search 会追加 /search 路径及 RSS 查询参数。',
      count: '最大结果数', countHint: '范围为 1–50，默认 10。服务商实际返回的结果可能更少。',
      keySection: 'API 密钥', key: 'API 密钥', keyHint: '密钥与设置独立存储且无法回读。此处管理上方当前所选服务商的密钥，无论设置是否已保存。',
      keyPlaceholder: '输入新的 API 密钥', keyConfiguredPlaceholder: '输入密钥以替换已保存的密钥',
      freeKeyHint: 'Bing RSS 无需密钥。之前保存的 Bing 密钥会保留，供 Legacy 模式使用。',
      configured: '已配置', missing: '未配置', notRequired: '无需密钥', keyReadOnly: '此凭据为只读。',
      saveKey: '保存密钥', removeKey: '移除已存储的密钥', save: '保存设置', saving: '保存中…', discard: '放弃更改',
      saved: '设置已保存。', keySaved: '密钥已保存。', keyRemoved: '已移除存储的密钥；环境变量中的凭据仍可能生效。',
      loading: '正在加载设置…', credentialLoading: '正在加载凭据状态…', unavailable: 'Sub Search 设置不可用，请检查插件是否已启用。',
      readOnly: '设置为只读；密钥的写入权限独立管理。', invalidCount: '请输入 1 到 50 之间的整数。',
      invalidUrl: '请输入不含用户信息、查询参数或片段的可信 HTTPS 地址。',
      failed: '设置保存失败，草稿已保留。请检查权限或上层覆盖后重试。',
      credentialError: '无法加载凭据状态。', keyFailed: '密钥更新失败，请重试。', blankKey: '请输入非空 API 密钥。', retry: '重试',
      conflict: '设置已在其他位置更改。请先放弃更改以加载最新设置，再继续编辑。', unsaved: '有未保存的更改',
      activationSection: '在 Harness 中使用', activationHint: '保存后，进入“插件 → 网页搜索与抓取”，将 Web Search 和 Web Fetch 的提供商都设为 Sub Search。',
      localFetchHint: 'Bing 模式的直接 HTTP 抓取可访问本机与内网，不支持需要登录、JavaScript 的页面或 PDF。',
    };
    // Row spacing and typography follow General settings; grouped fields follow
    // the official WebSearchCard. Controls remain local: no Client runtime imports.
    const css = `
.sub-search-page{width:100%;min-width:0;color:var(--dsw-alias-label-primary);font-size:14px;line-height:20px}
.sub-search-page *{box-sizing:border-box}.sub-search-page h2,.sub-search-page h3,.sub-search-page p{margin:0}
.sub-search-page .ss-header{margin-bottom:24px}.sub-search-page h2{font-size:18px;font-weight:600;line-height:26px;margin-bottom:6px}
.sub-search-page .ss-hint{font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}
.sub-search-page .ss-section+.ss-section,.sub-search-page form+.ss-section{margin-top:32px}.sub-search-page .ss-title{font-size:14px;line-height:20px;font-weight:500;margin-bottom:8px}
.sub-search-page .ss-row{display:flex;align-items:center;justify-content:space-between;gap:24px;padding:16px 0;border-bottom:.5px solid var(--dsw-alias-border-l2)}
.sub-search-page .ss-row:last-child{border-bottom:0}.sub-search-page .ss-copy{min-width:0;flex:1}.sub-search-page .ss-copy>.ss-hint{margin-top:4px}
.sub-search-page .ss-label{display:block;font-size:14px;line-height:20px;font-weight:400}.sub-search-page .ss-control{flex:none;width:min(48%,280px);min-width:160px}
.sub-search-page .ss-panel{padding:0 16px;border-radius:8px;background:var(--dsw-alias-bg-layer-1)}
.sub-search-page input,.sub-search-page select{display:block;width:100%;min-width:0;height:34px;padding:0 10px;border:.5px solid var(--dsw-alias-border-l2);border-radius:6px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;line-height:20px}
.sub-search-page select{cursor:pointer;padding-right:28px}.sub-search-page input[aria-invalid=true]{border-color:var(--dsw-alias-state-error-primary)}
.sub-search-page button{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:32px;padding:5px 12px;border:.5px solid var(--dsw-alias-border-l2);border-radius:6px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;line-height:20px;cursor:pointer}
.sub-search-page button.ss-primary{background:var(--dsw-alias-brand-primary);border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-bg-base)}
.sub-search-page button:disabled,.sub-search-page input:disabled,.sub-search-page select:disabled{opacity:.5;cursor:not-allowed}
.sub-search-page :is(button,input,select,a):focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}
.sub-search-page .ss-switch{width:36px;min-width:36px;height:20px;min-height:20px;padding:2px;border:0;border-radius:12px;background:var(--dsw-alias-state-idle-primary);justify-content:flex-start}
.sub-search-page .ss-switch[aria-checked=true]{background:var(--dsw-alias-brand-primary)}.sub-search-page .ss-switch-thumb{display:block;width:16px;height:16px;border-radius:50%;background:var(--dsw-alias-bg-base);transition:transform .12s}.sub-search-page .ss-switch[aria-checked=true] .ss-switch-thumb{transform:translateX(16px)}
.sub-search-page .ss-mode{display:flex;align-items:center;gap:10px}.sub-search-page .ss-badge{display:inline-flex;align-items:center;padding:1px 7px;border:.5px solid var(--dsw-alias-border-l2);border-radius:5px;color:var(--dsw-alias-label-secondary);font-size:11px;line-height:18px;white-space:nowrap}
.sub-search-page .ss-note{display:flex;flex-direction:column;gap:6px;margin:10px 0 0}.sub-search-page a{font-size:12px;color:var(--dsw-alias-brand-primary);text-decoration:none;align-self:flex-start}.sub-search-page a:hover{text-decoration:underline}
.sub-search-page .ss-actions{display:flex;align-items:center;justify-content:flex-end;flex-wrap:wrap;gap:8px;margin-top:16px}.sub-search-page .ss-actions .ss-hint{margin-right:auto}
.sub-search-page .ss-key-field{padding:12px 0}.sub-search-page .ss-key-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:8px}.sub-search-page .ss-key-field input{margin-top:10px}.sub-search-page .ss-key-field .ss-actions{margin-top:12px}
.sub-search-page .ss-feedback{margin-top:12px;font-size:12px;line-height:18px;overflow-wrap:anywhere}.sub-search-page .ss-error{color:var(--dsw-alias-state-error-primary)}.sub-search-page .ss-success{color:var(--dsw-alias-state-success-primary)}
.sub-search-page .ss-inline-error{margin-top:6px;font-size:12px;line-height:18px;color:var(--dsw-alias-state-error-primary)}
.sub-search-page .ss-banner{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;padding:10px 12px;margin-bottom:16px;border:.5px solid var(--dsw-alias-border-l2);border-radius:6px;font-size:12px;line-height:18px;color:var(--dsw-alias-state-warn-primary)}
@media(hover:hover){.sub-search-page button:hover:not(:disabled):not(.ss-primary):not(.ss-switch){background:var(--dsw-alias-bg-layer-2)}}
@media(max-width:560px){.sub-search-page .ss-row{align-items:stretch;flex-direction:column;gap:10px}.sub-search-page .ss-control{width:100%;min-width:0}.sub-search-page .ss-switch-row{flex-direction:row;align-items:center}.sub-search-page .ss-panel{padding:0 12px}.sub-search-page .ss-actions{justify-content:flex-start}.sub-search-page .ss-actions .ss-hint{width:100%}}
@media(prefers-reduced-motion:reduce){.sub-search-page .ss-switch-thumb{transition:none}}
`;
    return {
      inject: ['slots', 'locale', 'configForms', 'remote', 'remote.credentials'],
      apply(ctx) {
        const t = ctx.locale.bind(NS);
        ctx.effect(() => ctx.locale.register(NS, { en, zh }), 'sub-search: locales');
        const form = ctx.configForms.get('sub-search');
        function Section() {
          const snapshot = React.useSyncExternalStore(listener => form.subscribe(listener), () => form.getSnapshot(), () => form.getSnapshot());
          const [draft, setDraft] = React.useState(null);
          const [base, setBase] = React.useState(null);
          const [baseRevision, setBaseRevision] = React.useState(undefined);
          const [key, setKey] = React.useState('');
          const [infos, setInfos] = React.useState(null);
          const [credentialState, setCredentialState] = React.useState('loading');
          const [notice, setNotice] = React.useState(null);
          const [keyNotice, setKeyNotice] = React.useState(null);
          const [invalid, setInvalid] = React.useState(null);
          const [busy, setBusy] = React.useState(false);
          const [credentialBusy, setCredentialBusy] = React.useState(false);
          const mounted = React.useRef(false);
          const credentialSequence = React.useRef(0);
          const dirty = draft !== null && JSON.stringify(draft) !== JSON.stringify(base);
          const adopt = value => {
            const next = toDraft(value.value);
            if (draft?.provider !== next.provider) { setKey(''); setKeyNotice(null); }
            setDraft(next); setBase(next); setBaseRevision(value.revision); setInvalid(null); setNotice(null);
          };
          // Do not overwrite a staged edit with an external update; fence writes to
          // the revision the user actually started editing.
          React.useEffect(() => {
            if (snapshot.status === 'ready' && snapshot.value && !busy && (draft === null || (!dirty && snapshot.revision !== baseRevision))) adopt(snapshot);
          }, [snapshot, draft, dirty, baseRevision, busy]);
          const refreshCredentials = React.useCallback(async () => {
            const sequence = ++credentialSequence.current;
            if (mounted.current) setCredentialState('loading');
            try {
              const value = unwrap(await ctx.remote.credentials.describe(Object.values(refs)));
              if (mounted.current && sequence === credentialSequence.current) { setInfos(value); setCredentialState('ready'); }
            } catch (_) {
              if (mounted.current && sequence === credentialSequence.current) setCredentialState('error');
            }
          }, []);
          React.useEffect(() => {
            mounted.current = true; void refreshCredentials();
            const off = ctx.remote.$on('credentials/reference-updated', ref => { if (Object.values(refs).includes(ref)) void refreshCredentials(); });
            return () => { mounted.current = false; credentialSequence.current++; off(); };
          }, [refreshCredentials]);
          const feedback = (value, id) => value && h('p', { id, className: `ss-feedback ss-${value.kind}`, role: value.kind === 'error' ? 'alert' : 'status', 'aria-live': 'polite' }, value.text);
          const shell = children => h('section', { className: 'sub-search-page', 'aria-labelledby': 'ss-page-title' }, h('style', null, css), h('header', { className: 'ss-header' }, h('h2', { id: 'ss-page-title' }, t('title')), h('p', { className: 'ss-hint' }, t('intro'))), children);
          if (snapshot.status === 'loading' || (snapshot.status === 'ready' && !draft)) return shell(h('p', { className: 'ss-hint', role: 'status' }, t('loading')));
          if (snapshot.status !== 'ready') return shell(h('p', { className: 'ss-feedback ss-error', role: 'alert' }, t('unavailable')));
          const conflict = dirty && snapshot.revision !== baseRevision;
          const locked = busy || credentialBusy;
          const disabled = !snapshot.writable || locked;
          const free = draft.provider === 'bing-rss';
          const providerName = draft.provider === 'iflow' ? 'iFlow' : free ? 'Bing RSS' : 'Bing Legacy';
          const info = infos && infos[refs[draft.provider]];
          const keyDisabled = free || credentialState !== 'ready' || !info || !info.writable || locked;
          const edit = (field, value) => {
            setNotice(null); setInvalid(null); setDraft(previous => ({ ...previous, [field]: value }));
            if (field === 'provider') { setKey(''); setKeyNotice(null); }
          };
          const discard = () => { adopt(snapshot); setKey(''); setKeyNotice(null); };
          const save = async event => {
            event.preventDefault();
            if (disabled || conflict) return;
            const n = Number(draft.maxResults);
            if (!/^[0-9]+$/.test(draft.maxResults) || !Number.isSafeInteger(n) || n < 1 || n > 50) { setInvalid('maxResults'); setNotice({ kind: 'error', text: t('invalidCount') }); return; }
            for (const field of ['iflowBaseUrl', 'bingBaseUrl', 'bingRssBaseUrl']) {
              try {
                const url = new URL(draft[field]);
                if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) throw new Error();
              } catch (_) {
                const label = { iflowBaseUrl: 'iflowUrl', bingBaseUrl: 'bingUrl', bingRssBaseUrl: 'rssUrl' }[field];
                setInvalid(field); setNotice({ kind: 'error', text: `${t(label)}: ${t('invalidUrl')}` }); return;
              }
            }
            setBusy(true); setNotice(null); setInvalid(null);
            try {
              const values = { ...draft, maxResults: n };
              const ops = Object.entries(values).map(([field, value]) => ({ op: 'set', path: [field], value }));
              const accepted = await form.mutate(ops, baseRevision);
              if (!mounted.current) return;
              if (accepted) { adopt(form.getSnapshot()); setNotice({ kind: 'success', text: t('saved') }); }
              else setNotice({ kind: 'error', text: t('failed') });
            } catch (_) { if (mounted.current) setNotice({ kind: 'error', text: t('failed') }); }
            finally { if (mounted.current) setBusy(false); }
          };
          const changeKey = async remove => {
            if (keyDisabled) return;
            if (!remove && !key.trim()) { setKeyNotice({ kind: 'error', text: t('blankKey') }); return; }
            const ref = refs[draft.provider];
            setCredentialBusy(true); setKeyNotice(null);
            try {
              if (remove) unwrap(await ctx.remote.credentials.unset(ref));
              else unwrap(await ctx.remote.credentials.set(ref, key));
              if (!mounted.current) return;
              setKey(''); setKeyNotice({ kind: 'success', text: `${providerName}: ${t(remove ? 'keyRemoved' : 'keySaved')}` });
              await refreshCredentials();
            } catch (_) { if (mounted.current) setKeyNotice({ kind: 'error', text: t('keyFailed') }); }
            finally { if (mounted.current) setCredentialBusy(false); }
          };
          const row = (id, label, hint, control) => h('div', { className: 'ss-row' }, h('div', { className: 'ss-copy' }, h('label', { className: 'ss-label', htmlFor: id }, label), hint && h('p', { className: 'ss-hint', id: `${id}-hint` }, hint)), h('div', { className: 'ss-control' }, control));
          const urlField = draft.provider === 'iflow' ? 'iflowBaseUrl' : free ? 'bingRssBaseUrl' : 'bingBaseUrl';
          const urlLabel = draft.provider === 'iflow' ? 'iflowUrl' : free ? 'rssUrl' : 'bingUrl';
          const guide = draft.provider === 'iflow' ? ['iflowLink', 'https://platform.iflow.cn/docs/web-search'] : free ? ['rssLink', 'https://www.bing.com/search?q=example&format=rss'] : ['legacyLink', 'https://learn.microsoft.com/en-us/lifecycle/announcements/bing-search-api-retirement'];
          return shell(h(React.Fragment, null,
            !snapshot.writable && h('p', { className: 'ss-banner', role: 'status' }, t('readOnly')),
            conflict && h('div', { className: 'ss-banner', role: 'alert' }, h('span', null, t('conflict')), h('button', { type: 'button', onClick: discard, disabled: locked }, t('discard'))),
            h('form', { onSubmit: save, noValidate: true, 'aria-busy': busy },
              h('section', { className: 'ss-section', 'aria-labelledby': 'ss-provider-title' },
                h('h3', { className: 'ss-title', id: 'ss-provider-title' }, t('providerSection')),
                row('ss-provider', t('provider'), t('providerHint'), h('select', { id: 'ss-provider', value: draft.provider === 'iflow' ? 'iflow' : 'bing', 'aria-describedby': 'ss-provider-hint', onChange: e => edit('provider', e.target.value), disabled }, h('option', { value: 'iflow' }, 'iFlow'), h('option', { value: 'bing' }, 'Bing'))),
                draft.provider !== 'iflow' && h('div', { className: 'ss-row ss-switch-row' },
                  h('div', { className: 'ss-copy' }, h('label', { className: 'ss-label', htmlFor: 'ss-free-mode' }, t('free')), h('p', { className: 'ss-hint', id: 'ss-free-hint' }, t('freeHint'))),
                  h('div', { className: 'ss-mode' }, h('span', { className: 'ss-badge', 'aria-hidden': true }, t(free ? 'rssMode' : 'legacyMode')), h('button', { type: 'button', id: 'ss-free-mode', className: 'ss-switch', role: 'switch', 'aria-label': t('free'), 'aria-checked': free, 'aria-describedby': 'ss-free-hint', disabled, onClick: () => edit('provider', free ? 'bing' : 'bing-rss') }, h('span', { className: 'ss-switch-thumb', 'aria-hidden': true })))),
                h('div', { className: 'ss-note' }, h('p', { className: 'ss-hint' }, t(draft.provider === 'iflow' ? 'iflowNotice' : free ? 'freeNotice' : 'legacyNotice')), h('a', { href: guide[1], target: '_blank', rel: 'noopener noreferrer' }, t(guide[0])))),
              h('section', { className: 'ss-section', 'aria-labelledby': 'ss-connection-title' },
                h('h3', { className: 'ss-title', id: 'ss-connection-title' }, t('connectionSection')),
                h('div', { className: 'ss-panel' },
                  row('ss-base-url', t(urlLabel), t(free ? 'rssUrlHint' : 'urlHint'), h('input', { id: 'ss-base-url', type: 'url', spellCheck: false, autoComplete: 'off', required: true, value: draft[urlField], onChange: e => edit(urlField, e.target.value), disabled, 'aria-describedby': 'ss-base-url-hint', 'aria-invalid': invalid === urlField })),
                  row('ss-count', t('count'), t('countHint'), h('input', { id: 'ss-count', type: 'number', min: 1, max: 50, step: 1, inputMode: 'numeric', required: true, value: draft.maxResults, onChange: e => edit('maxResults', e.target.value), disabled, 'aria-describedby': 'ss-count-hint', 'aria-invalid': invalid === 'maxResults' }))),
                feedback(notice, 'ss-settings-feedback'),
                h('div', { className: 'ss-actions' }, dirty && h('span', { className: 'ss-hint' }, t('unsaved')), h('button', { type: 'button', disabled: locked || (!dirty && !conflict), onClick: discard }, t('discard')), h('button', { type: 'submit', className: 'ss-primary', disabled: disabled || conflict || !dirty }, t(busy ? 'saving' : 'save'))))),
            h('section', { className: 'ss-section', 'aria-labelledby': 'ss-key-title', 'aria-busy': credentialBusy },
              h('h3', { className: 'ss-title', id: 'ss-key-title' }, t('keySection')),
              h('div', { className: 'ss-panel' }, h('div', { className: 'ss-key-field' },
                h('div', { className: 'ss-key-head' }, h('label', { className: 'ss-label', htmlFor: 'ss-api-key' }, `${providerName} · ${t('key')}`), (free || (credentialState === 'ready' && info)) && h('span', { className: 'ss-badge' }, t(free ? 'notRequired' : info.configured ? 'configured' : 'missing'))),
                h('p', { className: 'ss-hint', id: 'ss-key-hint' }, t(free ? 'freeKeyHint' : 'keyHint')),
                !free && credentialState === 'loading' && h('p', { className: 'ss-hint', role: 'status' }, t('credentialLoading')),
                !free && credentialState === 'error' && h('div', { className: 'ss-actions' }, h('p', { className: 'ss-inline-error', role: 'alert' }, t('credentialError')), h('button', { type: 'button', onClick: () => { void refreshCredentials(); }, disabled: locked }, t('retry'))),
                !free && info && !info.writable && h('p', { className: 'ss-hint' }, t('keyReadOnly')),
                h('input', { id: 'ss-api-key', type: 'password', autoComplete: 'new-password', spellCheck: false, value: key, placeholder: free ? '' : t(info?.configured ? 'keyConfiguredPlaceholder' : 'keyPlaceholder'), 'aria-describedby': 'ss-key-hint', onChange: e => { setKey(e.target.value); setKeyNotice(null); }, disabled: keyDisabled }),
                !free && h('div', { className: 'ss-actions' }, h('button', { type: 'button', disabled: keyDisabled || !info?.configured, onClick: () => { void changeKey(true); } }, t('removeKey')), h('button', { type: 'button', disabled: keyDisabled || !key.trim(), onClick: () => { void changeKey(false); } }, t(credentialBusy ? 'saving' : 'saveKey'))),
                feedback(keyNotice, 'ss-key-feedback')))),
            h('section', { className: 'ss-section', 'aria-labelledby': 'ss-activation-title' }, h('h3', { className: 'ss-title', id: 'ss-activation-title' }, t('activationSection')), h('p', { className: 'ss-hint' }, t('activationHint')), draft.provider !== 'iflow' && h('p', { className: 'ss-hint' }, t('localFetchHint')))));
        }
        ctx.slots.inject('settings.section', () => ctx.slots.register({ name: 'settings.section', id: 'sub-search', order: 100, label: () => t('title'), locale: NS }, Section));
      },
    };
  },
});
