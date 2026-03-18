import type React from 'react';
import { useNavigate } from 'react-router-dom';

/**
 * 工作导航页 - 集成所有工作模块的快速入口
 */

type NavModule = {
  key: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  route?: string;
  href?: string;
  color: 'cyan' | 'purple' | 'success' | 'warning' | 'danger';
  tags: string[];
};

const MODULES: NavModule[] = [
  {
    key: 'analysis',
    title: '个股分析',
    description: '输入股票代码，AI 多维度分析趋势、技术指标、资金面，生成买卖信号与操作建议',
    icon: (
      <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
      </svg>
    ),
    route: '/',
    color: 'cyan',
    tags: ['A股', '港股', '美股', '技术分析'],
  },
  {
    key: 'chat',
    title: '策略问股',
    description: '基于 11 种交易策略的 AI Agent 多轮对话，支持缠论、波浪理论、龙头战法等',
    icon: (
      <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
              d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
      </svg>
    ),
    route: '/chat',
    color: 'purple',
    tags: ['Agent', '多策略', '多轮对话'],
  },
  {
    key: 'backtest',
    title: '回测验证',
    description: '对历史分析结果进行回测，验证 AI 预测准确率、止盈止损命中率等关键指标',
    icon: (
      <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
              d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
      </svg>
    ),
    route: '/backtest',
    color: 'success',
    tags: ['胜率', '准确率', '历史验证'],
  },
  {
    key: 'settings',
    title: '系统设置',
    description: '管理 LLM 模型配置、数据源 API、推送通道、股票池、分析参数等全局设置',
    icon: (
      <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
              d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
      </svg>
    ),
    route: '/settings',
    color: 'warning',
    tags: ['LLM', '推送', '数据源', '配置'],
  },
  {
    key: 'notification',
    title: '消息推送',
    description: '支持企业微信、飞书、Telegram、钉钉、邮件、Discord 等 11+ 推送通道',
    icon: (
      <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
              d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
      </svg>
    ),
    route: '/settings',
    color: 'cyan',
    tags: ['微信', '飞书', 'Telegram', '邮件'],
  },
  {
    key: 'bot',
    title: 'Bot 指令',
    description: '通过钉钉/飞书/Discord Bot 发送 /analyze、/batch、/market 等指令远程操控',
    icon: (
      <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
              d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
      </svg>
    ),
    color: 'purple',
    tags: ['钉钉', '飞书', 'Discord', '远程'],
  },
  {
    key: 'market-review',
    title: '大盘综述',
    description: '自动生成市场日报：大盘指数、板块涨跌、涨停跌停、市场情绪、全球联动',
    icon: (
      <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
              d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
    color: 'success',
    tags: ['指数', '板块', '市场情绪'],
  },
  {
    key: 'strategies',
    title: '交易策略库',
    description: '11 种内置策略：趋势跟踪、缠论、波浪、箱体震荡、情绪周期、龙头战法等',
    icon: (
      <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
              d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
      </svg>
    ),
    route: '/chat',
    color: 'warning',
    tags: ['缠论', '波浪', '龙头', '量价'],
  },
  {
    key: 'vision',
    title: '图片识股',
    description: '拖拽上传持仓截图，Vision AI 自动识别股票代码并添加到监控池',
    icon: (
      <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
              d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
      </svg>
    ),
    route: '/settings',
    color: 'purple',
    tags: ['Vision', 'AI识别', '截图'],
  },
  {
    key: 'api',
    title: 'REST API',
    description: '完整的 RESTful API：分析触发、历史查询、实时行情、Agent 对话、回测等',
    icon: (
      <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
              d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
      </svg>
    ),
    href: '/docs',
    color: 'cyan',
    tags: ['FastAPI', 'OpenAPI', 'SSE'],
  },
  {
    key: 'scheduler',
    title: '定时任务',
    description: '支持 APScheduler 定时执行、GitHub Actions 每日自动运行、自定义调度时间',
    icon: (
      <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
              d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
    color: 'success',
    tags: ['定时', 'GitHub Actions', '调度'],
  },
  {
    key: 'data-sources',
    title: '数据源管理',
    description: '5 大行情数据源（AkShare/Tushare/Pytdx/Baostock/YFinance）+ 4 大新闻搜索引擎',
    icon: (
      <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
              d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4m0 5c0 2.21-3.582 4-8 4s-8-1.79-8-4" />
      </svg>
    ),
    route: '/settings',
    color: 'danger',
    tags: ['行情', '新闻', '多源容错'],
  },
];

const COLOR_MAP = {
  cyan: {
    bg: 'rgba(0, 212, 255, 0.08)',
    border: 'rgba(0, 212, 255, 0.25)',
    iconBg: 'rgba(0, 212, 255, 0.15)',
    text: 'var(--color-cyan)',
    glow: 'rgba(0, 212, 255, 0.15)',
    tagBg: 'rgba(0, 212, 255, 0.1)',
    tagBorder: 'rgba(0, 212, 255, 0.2)',
  },
  purple: {
    bg: 'rgba(111, 97, 241, 0.08)',
    border: 'rgba(111, 97, 241, 0.25)',
    iconBg: 'rgba(111, 97, 241, 0.15)',
    text: 'var(--color-purple)',
    glow: 'rgba(111, 97, 241, 0.15)',
    tagBg: 'rgba(111, 97, 241, 0.1)',
    tagBorder: 'rgba(111, 97, 241, 0.2)',
  },
  success: {
    bg: 'rgba(0, 255, 136, 0.06)',
    border: 'rgba(0, 255, 136, 0.2)',
    iconBg: 'rgba(0, 255, 136, 0.12)',
    text: 'var(--color-success)',
    glow: 'rgba(0, 255, 136, 0.12)',
    tagBg: 'rgba(0, 255, 136, 0.08)',
    tagBorder: 'rgba(0, 255, 136, 0.15)',
  },
  warning: {
    bg: 'rgba(255, 170, 0, 0.06)',
    border: 'rgba(255, 170, 0, 0.2)',
    iconBg: 'rgba(255, 170, 0, 0.12)',
    text: 'var(--color-warning)',
    glow: 'rgba(255, 170, 0, 0.12)',
    tagBg: 'rgba(255, 170, 0, 0.08)',
    tagBorder: 'rgba(255, 170, 0, 0.15)',
  },
  danger: {
    bg: 'rgba(255, 68, 102, 0.06)',
    border: 'rgba(255, 68, 102, 0.2)',
    iconBg: 'rgba(255, 68, 102, 0.12)',
    text: 'var(--color-danger)',
    glow: 'rgba(255, 68, 102, 0.12)',
    tagBg: 'rgba(255, 68, 102, 0.08)',
    tagBorder: 'rgba(255, 68, 102, 0.15)',
  },
};

const ModuleCard: React.FC<{ module: NavModule; index: number }> = ({ module, index }) => {
  const navigate = useNavigate();
  const colors = COLOR_MAP[module.color];

  const handleClick = () => {
    if (module.route) {
      navigate(module.route);
    } else if (module.href) {
      window.open(module.href, '_blank');
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className="text-left w-full group"
      style={{
        animationDelay: `${index * 50}ms`,
      }}
    >
      <div
        className="relative rounded-xl p-5 transition-all duration-300 cursor-pointer
                    hover:scale-[1.02] hover:-translate-y-1 animate-fade-in"
        style={{
          background: 'var(--bg-card)',
          border: `1px solid ${colors.border}`,
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.boxShadow = `0 8px 32px ${colors.glow}`;
          e.currentTarget.style.borderColor = colors.text;
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.boxShadow = 'none';
          e.currentTarget.style.borderColor = colors.border;
        }}
      >
        {/* 图标 + 标题 */}
        <div className="flex items-start gap-3 mb-3">
          <div
            className="flex-shrink-0 w-11 h-11 rounded-lg flex items-center justify-center transition-transform duration-300 group-hover:scale-110"
            style={{
              background: colors.iconBg,
              color: colors.text,
            }}
          >
            {module.icon}
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-[15px] font-semibold text-primary leading-tight mb-1">
              {module.title}
            </h3>
            <p className="text-[12px] leading-relaxed text-secondary line-clamp-2">
              {module.description}
            </p>
          </div>
        </div>

        {/* 标签 */}
        <div className="flex flex-wrap gap-1.5 mt-3">
          {module.tags.map((tag) => (
            <span
              key={tag}
              className="text-[10px] px-2 py-0.5 rounded-md font-medium"
              style={{
                background: colors.tagBg,
                border: `1px solid ${colors.tagBorder}`,
                color: colors.text,
              }}
            >
              {tag}
            </span>
          ))}
        </div>

        {/* 箭头指示 */}
        {(module.route || module.href) && (
          <div
            className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-all duration-300 group-hover:translate-x-0.5"
            style={{ color: colors.text }}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </div>
        )}
      </div>
    </button>
  );
};

const NavigationPage: React.FC = () => {
  const coreModules = MODULES.filter(m => ['analysis', 'chat', 'backtest', 'settings'].includes(m.key));
  const toolModules = MODULES.filter(m => !['analysis', 'chat', 'backtest', 'settings'].includes(m.key));

  return (
    <div className="min-h-screen p-6 md:p-10 max-w-[1400px] mx-auto">
      {/* 页面标题 */}
      <div className="mb-10 animate-fade-in">
        <p className="label-uppercase mb-2">WORKSPACE</p>
        <h1 className="text-2xl md:text-3xl font-bold title-gradient mb-2">
          工作导航
        </h1>
        <p className="text-secondary text-sm">
          集成所有工作模块的快速入口，一站式管理你的 AI 股票分析工作流
        </p>
      </div>

      {/* 核心模块 */}
      <section className="mb-10">
        <h2 className="text-xs font-semibold tracking-widest uppercase text-muted mb-4 flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-cyan" />
          核心模块
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {coreModules.map((mod, i) => (
            <ModuleCard key={mod.key} module={mod} index={i} />
          ))}
        </div>
      </section>

      {/* 工具与服务 */}
      <section className="mb-10">
        <h2 className="text-xs font-semibold tracking-widest uppercase text-muted mb-4 flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-purple" />
          工具与服务
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {toolModules.map((mod, i) => (
            <ModuleCard key={mod.key} module={mod} index={i + coreModules.length} />
          ))}
        </div>
      </section>

      {/* 快捷信息 */}
      <section className="mb-6">
        <div className="terminal-card p-5">
          <h2 className="text-xs font-semibold tracking-widest uppercase text-muted mb-4 flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-success" />
            快速参考
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm">
            <div>
              <h3 className="text-cyan font-medium mb-2">Bot 常用指令</h3>
              <div className="space-y-1 text-secondary text-[13px]">
                <p><code className="text-primary bg-elevated px-1.5 py-0.5 rounded text-xs">/analyze 600519</code> 分析个股</p>
                <p><code className="text-primary bg-elevated px-1.5 py-0.5 rounded text-xs">/batch</code> 批量分析</p>
                <p><code className="text-primary bg-elevated px-1.5 py-0.5 rounded text-xs">/market</code> 大盘综述</p>
                <p><code className="text-primary bg-elevated px-1.5 py-0.5 rounded text-xs">/ask 600519 缠论</code> 策略问股</p>
              </div>
            </div>
            <div>
              <h3 className="text-purple font-medium mb-2">支持市场</h3>
              <div className="space-y-1 text-secondary text-[13px]">
                <p><span className="text-danger">●</span> A 股 — 沪深北交所全覆盖</p>
                <p><span className="text-warning">●</span> 港股 — hk00700 格式</p>
                <p><span className="text-success">●</span> 美股 — AAPL 字母格式</p>
                <p><span className="text-cyan">●</span> ETF — 510300 等指数基金</p>
              </div>
            </div>
            <div>
              <h3 className="text-success font-medium mb-2">运行方式</h3>
              <div className="space-y-1 text-secondary text-[13px]">
                <p><code className="text-primary bg-elevated px-1.5 py-0.5 rounded text-xs">--webui</code> Web 服务 + 分析</p>
                <p><code className="text-primary bg-elevated px-1.5 py-0.5 rounded text-xs">--webui-only</code> 仅 Web 服务</p>
                <p><code className="text-primary bg-elevated px-1.5 py-0.5 rounded text-xs">--schedule</code> 定时执行</p>
                <p><code className="text-primary bg-elevated px-1.5 py-0.5 rounded text-xs">--backtest</code> 回测模式</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default NavigationPage;
