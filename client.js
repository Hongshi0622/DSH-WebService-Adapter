window.__ModuleLoader__.load({
  id: '@local/sub-search',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const NS = 'settings.subSearch';
    const providers = {
      searxng: ['SearXNG', 'http://127.0.0.1:8080'], openalex: ['OpenAlex', 'https://api.openalex.org'],
      'semantic-scholar': ['Semantic Scholar', 'https://api.semanticscholar.org'], jina: ['Jina', 'https://s.jina.ai'],
      exa: ['Exa', 'https://api.exa.ai'], tavily: ['Tavily', 'https://api.tavily.com'],
      firecrawl: ['Firecrawl', 'https://api.firecrawl.dev'], parallel: ['Parallel', 'https://api.parallel.ai'],
      brave: ['Brave', 'https://api.search.brave.com'], serpapi: ['SerpApi', 'https://serpapi.com'], you: ['You.com', 'https://ydc-index.io'], 'google-cse': ['Google CSE (Legacy)', 'https://customsearch.googleapis.com'], perplexity: ['Perplexity', 'https://api.perplexity.ai'],
      baidu: ['百度千帆 · Baidu', 'https://qianfan.baidubce.com'], zhihu: ['知乎 · Zhihu', 'https://developer.zhihu.com'], 'zhihu-global': ['知乎 · Global', 'https://developer.zhihu.com'], zhipu: ['Zhipu', 'https://open.bigmodel.cn'], kimi: ['Kimi', 'https://api.moonshot.cn'],
      tinyfish: ['TinyFish', 'https://api.search.tinyfish.ai'],
    };
    // Free access can be quota-limited, require a key or payment method, and change over time.
    const freeProviders = new Set(['iflow', 'openalex', 'semantic-scholar', 'jina', 'exa', 'tavily', 'firecrawl', 'parallel', 'brave', 'serpapi', 'tinyfish', 'zhihu', 'zhihu-global']);
    const fieldFor = id => `${id.replace(/-/g, '_')}BaseUrl`;
    const anonymousField = id => `${id.replace(/-/g, '_')}Anonymous`;
    const optionalKeys = ['openalex', 'semantic-scholar', 'jina'];
    const nativeFetch = ['iflow', 'jina', 'exa', 'tavily', 'firecrawl', 'parallel', 'zhipu', 'kimi', 'tinyfish'];
    const refs = { iflow: 'SUB_SEARCH_IFLOW', bing: 'SUB_SEARCH_BING', ...Object.fromEntries(Object.keys(providers).filter(id => id !== 'searxng').map(id => [id, `SUB_SEARCH_${id.toUpperCase().replace(/-/g, '_')}`])), 'zhihu-global': 'SUB_SEARCH_ZHIHU' };
    const defaults = Object.fromEntries(Object.entries(providers).map(([id, [, url]]) => [fieldFor(id), url]));
    Object.assign(defaults, { jinaFetchBaseUrl: 'https://r.jina.ai', tinyfishFetchBaseUrl: 'https://api.fetch.tinyfish.ai' });
    // Keep in sync with the Host Config schema: explicit values, not inherited overrides.
    const schemaDefaults = { provider: 'iflow', googleCx: '', iflowBaseUrl: 'https://platform.iflow.cn', bingBaseUrl: 'https://api.bing.microsoft.com', bingRssBaseUrl: 'https://www.bing.com', ...defaults, ...Object.fromEntries(optionalKeys.map(id => [anonymousField(id), true])), maxResults: 10 };
    const toDraft = value => ({ provider: value.provider || 'iflow', googleCx: value.googleCx ?? '', iflowBaseUrl: value.iflowBaseUrl || '', bingBaseUrl: value.bingBaseUrl || '', bingRssBaseUrl: value.bingRssBaseUrl || '', ...Object.fromEntries(Object.entries(defaults).map(([field, fallback]) => [field, value[field] ?? fallback])), ...Object.fromEntries(optionalKeys.map(id => [anonymousField(id), value[anonymousField(id)] ?? true])), maxResults: String(value.maxResults ?? 10) });
    function unwrap(response) { if (!response.ok) throw new Error(response.error?.message || 'Remote operation failed'); return response.value; }
    const en = {
      baiduHint: 'Baidu standard search accepts up to 72 characters (a Chinese character counts as two).', googleCx: 'Search engine ID', googleCxHint: 'Required Programmable Search Engine ID. CSE is closed to new customers and existing customers must migrate by January 1, 2027.', anonymousHint: 'Anonymous mode uses no API key. A stored key is retained but not sent; save settings to apply.', anonymousKeyHint: 'Anonymous mode is selected. The stored key is retained but will not be sent after saving.', noKeyHint: 'This provider does not use an API key.', nativeFetch: 'Search and page retrieval use the selected provider.', directFetch: 'This provider supports search only. Page retrieval falls back to direct HTTP from this machine; local and intranet addresses may be accessed. Sign-in, JavaScript-only pages and PDF are not supported.', selfHostedHint: 'HTTPS is recommended. HTTP is allowed for self-hosted SearXNG but traffic is unencrypted and can be intercepted or modified.', fetchUrl: 'Fetch base URL', providerUrl: 'Search base URL', anonymous: 'Anonymous', keyed: 'API key', invalidSelfHostedUrl: 'Enter a trusted HTTP or HTTPS URL without credentials, query parameters or a fragment.',
      title: 'Sub Search settings', intro: 'Choose the service used by Sub Search. Save settings and credentials separately.',
      providerSection: 'Search provider', provider: 'Provider', providerHint: 'Free access may have limits or an expiry, require an account, key or payment method, and may incur charges afterwards. Terms can change. Page retrieval varies by provider.', freeAvailable: 'Free available', rssAvailable: 'Free with RSS mode',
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
      keyOwnerMismatch: 'This unsaved key was entered for another provider. Edit it before saving for the selected provider.', resetRejected: 'The Host rejected the restore. It may be blocked by a higher-layer override or invalid configuration; the service does not provide a more specific reason. Your draft is retained.', resetUnavailable: 'Settings are unavailable or read-only. Your draft is retained.', resetUnexpected: 'The restore could not be verified and settings may already have changed. Reload and check the current settings before retrying; your draft is retained until you leave.',
      reset: 'Restore defaults', resetTitle: 'Restore default settings?', resetExplain: 'Saved settings and unsaved settings drafts shown below will be replaced by plugin defaults. Higher-layer overrides may prevent saving.', resetKeys: 'No API keys will be deleted or changed. Any unsaved key input is retained; check the selected provider before saving it.', resetSaved: 'Current effective value', resetDraft: 'Unsaved draft', resetAfter: 'Default', resetNone: 'No settings differ from the defaults.', resetCancel: 'Cancel', resetConfirm: 'Restore defaults', resetDone: 'Defaults restored.', resetFailed: 'Defaults could not be restored. Your draft is retained; settings may have changed or a higher layer may override them.', resetChanged: 'Settings changed elsewhere. Close this dialog and discard changes to review the latest values.', resetOn: 'On', resetOff: 'Off', empty: '(empty)',
    };
    const zh = {
      baiduHint: '百度标准搜索查询最多 72 个字符（一个汉字按两个字符计算）。', googleCx: '搜索引擎 ID', googleCxHint: '必须填写 Programmable Search Engine ID。CSE 已停止向新用户开放，老用户须在 2027 年 1 月 1 日前迁移。', anonymousHint: '匿名模式不使用 API 密钥。已保存的密钥会保留但不会发送；保存设置后生效。', anonymousKeyHint: '已选择匿名模式。已保存的密钥会保留，保存设置后不会发送。', noKeyHint: '此服务商无需 API 密钥。', nativeFetch: '搜索和网页抓取均使用所选服务商。', directFetch: '此服务商仅支持搜索。网页抓取回退到本机直接 HTTP，可访问本机与内网；不支持登录、纯 JavaScript 页面或 PDF。', selfHostedHint: '建议使用 HTTPS。自托管 SearXNG 可使用 HTTP，但传输未加密，可能被截取或篡改。', fetchUrl: '抓取基础 URL', providerUrl: '搜索基础 URL', anonymous: '匿名', keyed: 'API 密钥', invalidSelfHostedUrl: '请输入不含用户信息、查询参数或片段的可信 HTTP 或 HTTPS 地址。',
      title: 'Sub Search设置', intro: '选择 Sub Search 使用的服务。设置与 API 密钥分别保存。',
      providerSection: '搜索提供商', provider: '提供商', providerHint: '可免费使用可能有额度或期限限制，也可能需要账号、密钥或绑定付款方式；超出额度或试用期后可能收费，具体以服务商为准。抓取能力因服务商而异。', freeAvailable: '可免费', rssAvailable: '启用 RSS 模式可免费',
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
      keyOwnerMismatch: '此未保存密钥原本输入给其他提供商。请先修改，再为当前提供商保存。', resetRejected: 'Host 拒绝了恢复，可能受到上层覆盖或配置校验限制；服务未提供更具体原因。草稿已保留。', resetUnavailable: '设置不可用或为只读，草稿已保留。', resetUnexpected: '无法确认恢复结果，设置可能已发生变化。请重新加载并检查当前设置后再试；离开页面前草稿会保留。',
      reset: '恢复默认', resetTitle: '恢复默认设置？', resetExplain: '以下已保存设置及未保存的设置草稿将被恢复为插件默认值。上层覆盖可能导致保存被拒绝。', resetKeys: '不会删除或更改任何 API 密钥。未保存的密钥输入会保留；保存密钥前请确认所选提供商。', resetSaved: '当前生效值', resetDraft: '未保存草稿', resetAfter: '默认值', resetNone: '设置与默认值没有差异。', resetCancel: '取消', resetConfirm: '恢复默认', resetDone: '已恢复默认值。', resetFailed: '恢复默认失败，草稿已保留；设置可能已更改或受到上层覆盖。', resetChanged: '设置已在其他位置更改。请关闭弹窗并放弃更改，以查看最新值。', resetOn: '开启', resetOff: '关闭', empty: '（空）',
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
.sub-search-page .ss-dialog{width:min(600px,calc(100vw - 32px));max-height:calc(100dvh - 32px);padding:24px;border:.5px solid var(--dsw-alias-border-l2);border-radius:12px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);box-shadow:0 12px 40px var(--dsw-alias-border-l2)}
.sub-search-page .ss-dialog::backdrop{background:color-mix(in srgb,var(--dsw-alias-label-primary) 45%,transparent)}.sub-search-page .ss-dialog h3{font-size:16px;line-height:24px;margin-bottom:12px}.sub-search-page .ss-dialog p+p{margin-top:8px}.sub-search-page .ss-diffs{margin:16px 0;padding:0;list-style:none}.sub-search-page .ss-diffs li{padding:8px 0;border-bottom:.5px solid var(--dsw-alias-border-l2);overflow-wrap:anywhere}.sub-search-page .ss-diffs strong{display:block}.sub-search-page .ss-diffs div{font-size:12px;color:var(--dsw-alias-label-secondary)}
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
          const [keyOwner, setKeyOwner] = React.useState(null);
          const [infos, setInfos] = React.useState(null);
          const [credentialState, setCredentialState] = React.useState('loading');
          const [notice, setNotice] = React.useState(null);
          const [keyNotice, setKeyNotice] = React.useState(null);
          const [invalid, setInvalid] = React.useState(null);
          const [busy, setBusy] = React.useState(false);
          const [credentialBusy, setCredentialBusy] = React.useState(false);
          const [resetPreview, setResetPreview] = React.useState(null);
          const dialogRef = React.useRef(null);
          const resetButton = React.useRef(null);
          React.useEffect(() => {
            if (!resetPreview) return;
            const dialog = dialogRef.current;
            dialog?.showModal();
            return () => { if (dialog?.open) dialog.close(); resetButton.current?.focus(); };
          }, [resetPreview]);
          React.useEffect(() => { if (snapshot.status !== 'ready') setResetPreview(null); }, [snapshot.status]);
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
            if (snapshot.status === 'ready' && snapshot.value && !busy && !resetPreview && (draft === null || (!dirty && snapshot.revision !== baseRevision))) adopt(snapshot);
          }, [snapshot, draft, dirty, baseRevision, busy, resetPreview]);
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
          const rss = draft.provider === 'bing-rss';
          const optional = optionalKeys.includes(draft.provider);
          const free = rss || draft.provider === 'searxng' || (optional && draft[anonymousField(draft.provider)]);
          const providerName = draft.provider === 'iflow' ? 'iFlow' : rss ? 'Bing RSS' : draft.provider === 'bing' ? 'Bing Legacy' : providers[draft.provider]?.[0] || draft.provider;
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
            if (draft.provider === 'google-cse' && !draft.googleCx.trim()) { setInvalid('googleCx'); setNotice({ kind: 'error', text: t('googleCxHint') }); return; }
            for (const field of ['iflowBaseUrl', 'bingBaseUrl', 'bingRssBaseUrl', ...Object.keys(defaults)]) {
              try {
                const url = new URL(draft[field]);
                if ((url.protocol !== 'https:' && !(field === 'searxngBaseUrl' && url.protocol === 'http:')) || url.username || url.password || url.search || url.hash) throw new Error();
              } catch (_) {
                const owner = field === 'iflowBaseUrl' ? 'iflow' : field === 'bingBaseUrl' ? 'bing' : field === 'bingRssBaseUrl' ? 'bing-rss' : field === 'jinaFetchBaseUrl' ? 'jina' : field === 'tinyfishFetchBaseUrl' ? 'tinyfish' : Object.keys(providers).find(id => fieldFor(id) === field);
                const label = { iflowBaseUrl: 'iflowUrl', bingBaseUrl: 'bingUrl', bingRssBaseUrl: 'rssUrl', jinaFetchBaseUrl: 'fetchUrl', tinyfishFetchBaseUrl: 'fetchUrl' }[field] || 'providerUrl';
                if (owner && owner !== draft.provider) { setDraft(previous => ({ ...previous, provider: owner })); setKey(''); setKeyNotice(null); }
                setInvalid(field); setNotice({ kind: 'error', text: `${owner || ''} · ${t(label)}: ${t(field === 'searxngBaseUrl' ? 'invalidSelfHostedUrl' : 'invalidUrl')}` }); return;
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
          const openReset = () => {
            if (disabled || conflict) return;
            const current = form.getSnapshot();
            if (current.status !== 'ready' || current.revision !== snapshot.revision) { setNotice({ kind: 'error', text: t('resetChanged') }); return; }
            setNotice(null);
            setResetPreview({ revision: current.revision, saved: toDraft(current.value), draft: { ...draft } });
          };
          const restoreDefaults = async () => {
            if (!resetPreview || busy || !snapshot.writable) return;
            const current = form.getSnapshot();
            if (current.status !== 'ready' || !current.writable) { setNotice({ kind: 'error', text: t('resetUnavailable') }); return; }
            if (current.revision !== resetPreview.revision) { setNotice({ kind: 'error', text: t('resetChanged') }); return; }
            const target = toDraft(schemaDefaults);
            const ops = Object.entries(schemaDefaults).filter(([field]) => resetPreview.saved[field] !== target[field]).map(([field, value]) => ({ op: 'set', path: [field], value }));
            setBusy(true); setNotice(null);
            try {
              const accepted = ops.length ? await form.mutate(ops, resetPreview.revision) : true;
              if (!mounted.current) return;
              const latest = form.getSnapshot();
              if (!accepted) {
                const reason = latest.status !== 'ready' || !latest.writable ? 'resetUnavailable' : latest.revision !== resetPreview.revision ? 'resetChanged' : 'resetRejected';
                setNotice({ kind: 'error', text: t(reason) }); return;
              }
              if (latest.status !== 'ready' || Object.keys(schemaDefaults).some(field => toDraft(latest.value)[field] !== target[field])) { setNotice({ kind: 'error', text: t('resetUnexpected') }); return; }
              setDraft(target); setBase(target); setBaseRevision(latest.revision); setInvalid(null);
              setBusy(false); setResetPreview(null); setNotice({ kind: 'success', text: t('resetDone') });
            } catch (_) { if (mounted.current) setNotice({ kind: 'error', text: t('resetUnexpected') }); }
            finally { if (mounted.current) setBusy(false); }
          };
          const changeKey = async remove => {
            if (keyDisabled) return;
            if (!remove && keyOwner !== draft.provider) return;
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
          const resetFieldLabel = field => {
            const labels = { provider: 'provider', maxResults: 'count', googleCx: 'googleCx', iflowBaseUrl: 'iflowUrl', bingBaseUrl: 'bingUrl', bingRssBaseUrl: 'rssUrl', jinaFetchBaseUrl: 'fetchUrl', tinyfishFetchBaseUrl: 'fetchUrl' };
            if (field === 'jinaFetchBaseUrl' || field === 'tinyfishFetchBaseUrl') return `${field === 'jinaFetchBaseUrl' ? 'Jina' : 'TinyFish'} · ${t('fetchUrl')}`;
            if (labels[field]) return t(labels[field]);
            const owner = Object.keys(providers).find(id => fieldFor(id) === field || anonymousField(id) === field);
            return owner ? `${providers[owner][0]} · ${t(field === anonymousField(owner) ? 'anonymous' : 'providerUrl')}` : field;
          };
          const row = (id, label, hint, control) => h('div', { className: 'ss-row' }, h('div', { className: 'ss-copy' }, h('label', { className: 'ss-label', htmlFor: id }, label), hint && h('p', { className: 'ss-hint', id: `${id}-hint` }, hint)), h('div', { className: 'ss-control' }, control));
          const urlField = draft.provider === 'iflow' ? 'iflowBaseUrl' : rss ? 'bingRssBaseUrl' : draft.provider === 'bing' ? 'bingBaseUrl' : fieldFor(draft.provider);
          const urlLabel = draft.provider === 'iflow' ? 'iflowUrl' : rss ? 'rssUrl' : draft.provider === 'bing' ? 'bingUrl' : 'providerUrl';
          const guide = draft.provider === 'iflow' ? ['iflowLink', 'https://platform.iflow.cn/docs/web-search'] : rss ? ['rssLink', 'https://www.bing.com/search?q=example&format=rss'] : draft.provider === 'bing' ? ['legacyLink', 'https://learn.microsoft.com/en-us/lifecycle/announcements/bing-search-api-retirement'] : null;
          const fetchField = draft.provider === 'jina' ? 'jinaFetchBaseUrl' : draft.provider === 'tinyfish' ? 'tinyfishFetchBaseUrl' : null;
          return shell(h(React.Fragment, null,
            !snapshot.writable && h('p', { className: 'ss-banner', role: 'status' }, t('readOnly')),
            conflict && h('div', { className: 'ss-banner', role: 'alert' }, h('span', null, t('conflict')), h('button', { type: 'button', onClick: discard, disabled: locked }, t('discard'))),
            h('form', { onSubmit: save, noValidate: true, 'aria-busy': busy },
              h('section', { className: 'ss-section', 'aria-labelledby': 'ss-provider-title' },
                h('h3', { className: 'ss-title', id: 'ss-provider-title' }, t('providerSection')),
                row('ss-provider', t('provider'), t('providerHint'), h('select', { id: 'ss-provider', value: rss ? 'bing' : draft.provider, 'aria-describedby': 'ss-provider-hint', onChange: e => edit('provider', e.target.value), disabled }, h('option', { value: 'iflow' }, `iFlow · ${t('freeAvailable')}`), h('option', { value: 'bing' }, `Bing · ${t('rssAvailable')}`), ...Object.entries(providers).map(([id, [name]]) => h('option', { value: id, key: id }, freeProviders.has(id) ? `${name} · ${t('freeAvailable')}` : name)))),
                (draft.provider === 'bing' || rss || optional) && h('div', { className: 'ss-row ss-switch-row' },
                  h('div', { className: 'ss-copy' }, h('label', { className: 'ss-label', htmlFor: 'ss-free-mode' }, t(optional ? 'anonymous' : 'free')), h('p', { className: 'ss-hint', id: 'ss-free-hint' }, t(optional ? 'anonymousHint' : 'freeHint'))),
                  h('div', { className: 'ss-mode' }, h('span', { className: 'ss-badge', 'aria-hidden': true }, t(optional ? (free ? 'anonymous' : 'keyed') : (rss ? 'rssMode' : 'legacyMode'))), h('button', { type: 'button', id: 'ss-free-mode', className: 'ss-switch', role: 'switch', 'aria-label': t(optional ? 'anonymous' : 'free'), 'aria-checked': free, 'aria-describedby': 'ss-free-hint', disabled, onClick: () => optional ? edit(anonymousField(draft.provider), !free) : edit('provider', rss ? 'bing' : 'bing-rss') }, h('span', { className: 'ss-switch-thumb', 'aria-hidden': true })))),
                h('div', { className: 'ss-note' }, h('p', { className: 'ss-hint' }, t(draft.provider === 'iflow' ? 'iflowNotice' : rss ? 'freeNotice' : draft.provider === 'bing' ? 'legacyNotice' : nativeFetch.includes(draft.provider) ? 'nativeFetch' : 'directFetch')), draft.provider === 'baidu' && h('p', { className: 'ss-hint' }, t('baiduHint')), guide && h('a', { href: guide[1], target: '_blank', rel: 'noopener noreferrer' }, t(guide[0])))),
              h('section', { className: 'ss-section', 'aria-labelledby': 'ss-connection-title' },
                h('h3', { className: 'ss-title', id: 'ss-connection-title' }, t('connectionSection')),
                h('div', { className: 'ss-panel' },
                  row('ss-base-url', t(urlLabel), t(draft.provider === 'searxng' ? 'selfHostedHint' : rss ? 'rssUrlHint' : 'urlHint'), h('input', { id: 'ss-base-url', type: 'url', spellCheck: false, autoComplete: 'off', required: true, value: draft[urlField], onChange: e => edit(urlField, e.target.value), disabled, 'aria-describedby': 'ss-base-url-hint', 'aria-invalid': invalid === urlField })),
                  draft.provider === 'google-cse' && row('ss-google-cx', t('googleCx'), t('googleCxHint'), h('input', { id: 'ss-google-cx', type: 'text', value: draft.googleCx, onChange: e => edit('googleCx', e.target.value), disabled, 'aria-describedby': 'ss-google-cx-hint', 'aria-invalid': invalid === 'googleCx' })),
                  fetchField && row('ss-fetch-url', t('fetchUrl'), t('urlHint'), h('input', { id: 'ss-fetch-url', type: 'url', spellCheck: false, autoComplete: 'off', required: true, value: draft[fetchField], onChange: e => edit(fetchField, e.target.value), disabled, 'aria-describedby': 'ss-fetch-url-hint', 'aria-invalid': invalid === fetchField })),
                  row('ss-count', t('count'), t('countHint'), h('input', { id: 'ss-count', type: 'number', min: 1, max: 50, step: 1, inputMode: 'numeric', required: true, value: draft.maxResults, onChange: e => edit('maxResults', e.target.value), disabled, 'aria-describedby': 'ss-count-hint', 'aria-invalid': invalid === 'maxResults' }))),
                feedback(notice, 'ss-settings-feedback'),
                h('div', { className: 'ss-actions' }, dirty && h('span', { className: 'ss-hint' }, t('unsaved')), h('button', { type: 'button', ref: resetButton, disabled: disabled || conflict, onClick: openReset }, t('reset')), h('button', { type: 'button', disabled: locked || (!dirty && !conflict), onClick: discard }, t('discard')), h('button', { type: 'submit', className: 'ss-primary', disabled: disabled || conflict || !dirty }, t(busy ? 'saving' : 'save'))))),
            h('section', { className: 'ss-section', 'aria-labelledby': 'ss-key-title', 'aria-busy': credentialBusy },
              h('h3', { className: 'ss-title', id: 'ss-key-title' }, t('keySection')),
              h('div', { className: 'ss-panel' }, h('div', { className: 'ss-key-field' },
                h('div', { className: 'ss-key-head' }, h('label', { className: 'ss-label', htmlFor: 'ss-api-key' }, `${providerName} · ${t('key')}`), (free || (credentialState === 'ready' && info)) && h('span', { className: 'ss-badge' }, t(free ? 'notRequired' : info.configured ? 'configured' : 'missing'))),
                h('p', { className: 'ss-hint', id: 'ss-key-hint' }, t(rss ? 'freeKeyHint' : draft.provider === 'searxng' ? 'noKeyHint' : free ? 'anonymousKeyHint' : 'keyHint')),
                !free && credentialState === 'loading' && h('p', { className: 'ss-hint', role: 'status' }, t('credentialLoading')),
                !free && credentialState === 'error' && h('div', { className: 'ss-actions' }, h('p', { className: 'ss-inline-error', role: 'alert' }, t('credentialError')), h('button', { type: 'button', onClick: () => { void refreshCredentials(); }, disabled: locked }, t('retry'))),
                !free && info && !info.writable && h('p', { className: 'ss-hint' }, t('keyReadOnly')),
                key && keyOwner !== draft.provider && h('p', { className: 'ss-inline-error', role: 'status' }, t('keyOwnerMismatch')),
                h('input', { id: 'ss-api-key', type: 'password', autoComplete: 'new-password', spellCheck: false, value: key, placeholder: free ? '' : t(info?.configured ? 'keyConfiguredPlaceholder' : 'keyPlaceholder'), 'aria-describedby': 'ss-key-hint', onChange: e => { setKey(e.target.value); setKeyOwner(draft.provider); setKeyNotice(null); }, disabled: keyDisabled }),
                !free && h('div', { className: 'ss-actions' }, h('button', { type: 'button', disabled: keyDisabled || !info?.configured, onClick: () => { void changeKey(true); } }, t('removeKey')), h('button', { type: 'button', disabled: keyDisabled || !key.trim() || keyOwner !== draft.provider, onClick: () => { void changeKey(false); } }, t(credentialBusy ? 'saving' : 'saveKey'))),
                feedback(keyNotice, 'ss-key-feedback')))),
            h('section', { className: 'ss-section', 'aria-labelledby': 'ss-activation-title' }, h('h3', { className: 'ss-title', id: 'ss-activation-title' }, t('activationSection')), h('p', { className: 'ss-hint' }, t('activationHint')), !nativeFetch.includes(draft.provider) && h('p', { className: 'ss-hint' }, t('directFetch'))),
            resetPreview && h('dialog', { ref: dialogRef, className: 'ss-dialog', 'aria-labelledby': 'ss-reset-title', 'aria-describedby': 'ss-reset-explain ss-reset-keys', onCancel: e => { e.preventDefault(); if (!busy) setResetPreview(null); }, onClick: e => { if (e.target === e.currentTarget && !busy) { const r = e.currentTarget.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) setResetPreview(null); } } },
              h('h3', { id: 'ss-reset-title' }, t('resetTitle')),
              h('p', { className: 'ss-hint', id: 'ss-reset-explain' }, t('resetExplain')),
              h('p', { className: 'ss-hint', id: 'ss-reset-keys' }, t('resetKeys')),
              (() => { const target = toDraft(schemaDefaults); const fields = Object.keys(schemaDefaults).filter(field => resetPreview.saved[field] !== target[field] || resetPreview.draft[field] !== target[field]); const show = (value, field) => value === '' ? t('empty') : typeof value === 'boolean' ? t(value ? 'resetOn' : 'resetOff') : field === 'provider' ? (value === 'iflow' ? 'iFlow' : value === 'bing-rss' ? 'Bing RSS' : value === 'bing' ? 'Bing Legacy' : providers[value]?.[0] || String(value)) : String(value); return fields.length ? h('ul', { className: 'ss-diffs' }, ...fields.map(field => h('li', { key: field }, h('strong', null, resetFieldLabel(field)), h('div', null, `${t('resetSaved')}: ${show(resetPreview.saved[field], field)}`), resetPreview.draft[field] !== resetPreview.saved[field] && h('div', null, `${t('resetDraft')}: ${show(resetPreview.draft[field], field)}`), h('div', null, `${t('resetAfter')}: ${show(target[field], field)}`)))) : h('p', { className: 'ss-hint' }, t('resetNone')); })(),
              snapshot.revision !== resetPreview.revision && h('p', { className: 'ss-feedback ss-error', role: 'alert' }, t('resetChanged')),
              feedback(notice, 'ss-reset-feedback'),
              h('div', { className: 'ss-actions' }, h('button', { type: 'button', autoFocus: true, disabled: busy, onClick: () => setResetPreview(null) }, t('resetCancel')), h('button', { type: 'button', className: 'ss-primary', disabled: busy || !snapshot.writable || snapshot.revision !== resetPreview.revision, onClick: () => { void restoreDefaults(); } }, t(busy ? 'saving' : 'resetConfirm'))))));
        }
        ctx.slots.inject('settings.section', () => ctx.slots.register({ name: 'settings.section', id: 'sub-search', order: 100, label: () => t('title'), locale: NS }, Section));
      },
    };
  },
});
