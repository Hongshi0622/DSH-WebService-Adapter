# DSH-WebService-Adapter
By Matcha.

## 这是什么？
一个适配DeepSeek Harness的开源插件，主要用于集成各个第三方网页抓取/网页搜索工具并应用到DeepSeek Harness中。  

## 如何使用？
1. 复制本仓库链接<https://github.com/Hongshi0622/DSH-WebService-Adapter>  
2. 前往你的 DeepSeek Harness→侧边栏→插件→右上角「+」 ，将这个链接粘贴进去，点击安装。等待安装完成并启用插件。  
3. 回到插件页面，进入 网页搜索与获取 插件，将里面你需要的服务改为 Sub Search ，点保存。  
4. 回到侧边栏，点击左下角 设置 ，找到 Sub Search设置 ，在里面配置你的提供商，保存。  

接下来你就可以愉快的使用了！

## 当前支持的提供商
> 本列表中使用「+」代表支持，「-」代表不支持  

| Provider | Base URL | Web Search | Web Fetch | Free to use | Notes |
|:---:|:---:|:---:|:---:|:---:|:---:|
| iFlow | [https://platform.iflow.cn](https://platform.iflow.cn) | + | + | + | 可试用。注册赠送 100 积分；需 API Key。搜索和抓取消耗不同积分。 |
| Bing RSS | [https://www.bing.com](https://www.bing.com) | + | - | + | 免 Key。在 Bing 下开启免费模式；可能返回空结果，使用受微软条款限制。抓取回退本机 HTTP。 |
| Bing Legacy | [https://api.bing.microsoft.com](https://api.bing.microsoft.com) | + | - | - | 官方接口不可用。微软旧版 API 已停用；保留此模式仅用于自定义兼容代理，需 Key。 |
| SearXNG | [http://127.0.0.1:8080](http://127.0.0.1:8080) | + | - | + | 软件免费，自部署。需要自行运行实例并启用 JSON 输出；服务器仍可能产生成本。默认地址指运行 DSH 的机器。 |
| OpenAlex | [https://api.openalex.org](https://api.openalex.org) | + | - | + | 可免费。支持匿名；免费 Key 可提高额度。抓取回退本机 HTTP。 |
| Semantic Scholar | [https://api.semanticscholar.org](https://api.semanticscholar.org) | + | - | + | 可免费。支持匿名或使用 Key，受共享限流影响。抓取回退本机 HTTP。 |
| Jina | 搜索：[https://s.jina.ai](https://s.jina.ai)；抓取：[https://r.jina.ai](https://r.jina.ai) | + | + | + | 可免费。可匿名；API Key 可选。匿名使用的限流通常更严格。 |
| Exa | [https://api.exa.ai](https://api.exa.ai) | + | + | + | 有免费额度。需 Key；Starter 提供每月免费额度及注册奖励。插件使用默认搜索模式，费用不一定等同于 Lite 搜索。 |
| Tavily | [https://api.tavily.com](https://api.tavily.com) | + | + | + | 有免费额度。需 Key；免费计划每月 1,000 credits，无需绑卡。不同操作消耗不同。 |
| Firecrawl | [https://api.firecrawl.dev](https://api.firecrawl.dev) | + | + | + | 有免费额度。需 Key；免费计划每月 1,000 credits。搜索和抓取共用额度。 |
| Parallel | [https://api.parallel.ai](https://api.parallel.ai) | + | + | + | 有条件免费。插件使用需要 Key 的 REST API；Build 计划提供每月免费额度，但需绑定卡。匿名免费 MCP 并非当前接入方式。 |
| Brave Search | [https://api.search.brave.com](https://api.search.brave.com) | + | - | + | 有免费调用额度。需 Key；官方页面标示每月最多 $20 免费调用，具体资格及付款条件以账户为准。抓取回退本机 HTTP。 |
| SerpApi | [https://serpapi.com](https://serpapi.com) | + | - | + | 有免费额度。需 Key；官方免费计划列出每月 250 次搜索。抓取回退本机 HTTP。 |
| You.com | [https://ydc-index.io](https://ydc-index.io) | + | - | - | REST 免费额度待确认。插件使用需要 Key 的 REST API；官方免 Key 免费入口是 MCP，不等于当前接入方式。 |
| Google CSE | [https://customsearch.googleapis.com](https://customsearch.googleapis.com) | + | - | + | 仅存量客户有免费额度。需 Key 和搜索引擎 ID；已停止向新客户开放，现有客户须在 2027-01-01 前迁移。 |
| Perplexity | [https://api.perplexity.ai](https://api.perplexity.ai) | + | - | - | 免费额度未确认。需 Key；当前接入 Search API，抓取回退本机 HTTP。 |
| 百度千帆 AI 搜索 | [https://qianfan.baidubce.com](https://qianfan.baidubce.com) | + | - | - | 免费额度待确认。需 Key；当前使用百度搜索标准版。查询长度受上游限制。 |
| 知乎站内搜索 | [https://developer.zhihu.com](https://developer.zhihu.com) | + | - | + | 有每日免费额度。需 Access Secret；额度以账户实际显示为准，可能调整。 |
| 知乎全网搜索 | [https://developer.zhihu.com](https://developer.zhihu.com) | + | - | + | 有每日免费额度。与站内搜索共用 Access Secret；适用额度以账户为准。 |
| 智谱搜索 | [https://open.bigmodel.cn](https://open.bigmodel.cn) | + | + | - | 免费额度待确认。需 Key；具体权限和计费以账户为准。 |
| Kimi | [https://api.moonshot.cn](https://api.moonshot.cn) | + | + | - | 免费额度未确认。需 Key；搜索与抓取按成功调用分别计费。 |
| TinyFish | 搜索：[https://api.search.tinyfish.ai](https://api.search.tinyfish.ai)；抓取：[https://api.fetch.tinyfish.ai](https://api.fetch.tinyfish.ai) | + | + | + | 有免费额度。需 Key；官方文档列出抓取每日免费额度，搜索额度及账户条件以官方当前方案为准。 |

## LLM内容披露
受限于本人代码水平，部分内容不可避免地使用了LLM辅助生成。在发布版本前，我尽可能地模拟了用户真实使用操作，没有发现明显问题。难免存在遗漏的BUG，请及时反馈。
