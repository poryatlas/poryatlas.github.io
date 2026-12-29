export const projects = [
  {
    id: 'lapra', name: 'LapraShift', repo: 'laprashift', language: 'Rust',
    en: 'Choose a local proxy for one Windows app and leave the system proxy alone.',
    zh: '给一个 Windows 应用单独指定本地代理，保留系统代理设置。',
    scene: ['Lapras and a rider heading for a lighthouse', '乘龙载着训练家向灯塔前进']
  }, {
    id: 'hoopa', name: 'Hoopa', repo: 'Hoopa', language: 'Go',
    en: 'Give each SSH session its own route on Linux.',
    zh: '在 Linux 上为不同的 SSH 会话选择各自的网络出口。',
    scene: ['A golden ring opening onto a sunlit valley', '金环另一侧是阳光下的山谷']
  }, {
    id: 'azalea', name: 'Azalea.nvim', repo: 'azalea.nvim', language: 'Lua',
    en: 'Set up Neovim for code navigation and Git over SSH.',
    zh: '为远程开发配置 Neovim，支持代码导航和 SSH 上的 Git 操作。',
    scene: ['Slowpoke in a well beside flowering azaleas', '杜鹃花旁的井里探出一只呆呆兽']
  }, {
    id: 'devon', name: 'Devon.nvim', repo: 'devon.nvim', language: 'Lua',
    en: 'Build tables, trees and log windows for Neovim plugins in plain Lua.',
    zh: '用纯 Lua 为 Neovim 插件构建表格、树形视图和日志窗口。',
    scene: ['Beldum above the roof of Devon Corporation', '铁哑铃悬在得文公司楼顶']
  }, {
    id: 'alola', name: 'Alola', repo: 'alola', stage: { en: 'Design', zh: '设计中' },
    en: 'Compare Sun and Moon palettes for Neovim, T3 Code and Pi.',
    zh: '对比为 Neovim、T3 Code 和 Pi 设计的日月配色。',
    darkArt: 'alola-moon',
    scene: ['A fan dancer overlooking terraced fields and a volcano', '舞者手执折扇，远眺梯田与火山']
  }, {
    id: 'sheba', name: 'Sheba', repo: 'sheba', language: 'Python',
    en: 'Manage models, skills and MCP servers for Codex and Pi across projects.',
    zh: '按项目管理 Codex 和 Pi 的模型、技能和 MCP 服务器。',
    scene: ['Munchlax collecting tools on a teleport pad', '小卡比兽在传送台上收集工具']
  }
]
export const project = id => projects.find(p => p.id === id)
export const repository = p => 'https://github.com/poryatlas/' + p.repo
