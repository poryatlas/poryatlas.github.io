{
  "title": "面向 2026 年推理模型的编程 Agent Prompt 设计：关键路径、运行模式与现场观察",
  "summary": "面向 2026 年推理模型的多模型编程 Agent Prompt 体系：以关键路径、四档运行模式与两处开发环境现场观察为基础，附 14 套语言无关可复制 Prompt 与修饰指令。",
  "date": "2027-01-01",
  "tags": []
}

<p class="lead-note">公开发布审阅稿（<a href="../../../notes/multi-model-coding-prompts/index.html">English edition</a> 的对应中文翻译）。欢迎提出意见、复现结果与反证。</p>

## 摘要

本文整理了一套面向多模型编程协作的可复用 Prompt，并阐述每条规则背后的工程依据。内容涵盖四种运行模式（平衡、质量优先、速度优先与成本优先）、七份独立辅助 Prompt，以及一组可组合的修饰指令。全部 Prompt 均与回复语言无关，并将可替换的模型路由表与工作流逻辑解耦，以便迁移至不同的编排宿主与模型家族。

本文的主张力求克制：在前缀缓存命中率较高的长程 Agent 会话中，执行行为而非提示词字数是运行期浪费的首要候选来源，但不同因素的相对排序仍需配对基准测试验证；并行执行仅在关键路径节省超过新增协调开销时才有收益，公开基准亦包含多 Agent 表现低于单 Agent 的编程任务；有界循环必须设置明确且不重置的计数器，并在终止前完成及验证最后一次允许的尝试。下文每项论断均注明证据边界；仅属现场观察的内容亦如实说明。

<nav class="toc" aria-label="文章目录">
<p class="toc-title">目录</p>
<ol>
<li><a href="#1-动机与设计目标">动机与设计目标</a></li>
<li><a href="#2-运行期成本的可能来源">运行期成本的可能来源</a></li>
<li><a href="#3-控制面细节与可移植性">控制面细节与可移植性</a></li>
<li><a href="#4-多模型协作证据与工程策略">多模型协作：证据与工程策略</a></li>
<li><a href="#5-运行模式与导向调节">运行模式与导向调节</a></li>
<li><a href="#6-四档工作流-prompt">四档工作流 Prompt</a></li>
<li><a href="#7-独立辅助-prompt-与修饰指令">独立辅助 Prompt 与修饰指令</a></li>
<li><a href="#8-两处开发环境的现场观察">两处开发环境的现场观察</a></li>
<li><a href="#9-局限性与评估方案">局限性与评估方案</a></li>
<li><a href="#10-参考资料">参考资料</a></li>
</ol>
</nav>

---

## 1. 动机与设计目标

设想两项各自耗时 10 分钟的独立任务。串行执行共需 20 分钟；若改为并行执行，总耗时为较慢分支耗时加上并行引入的**增量**时间开销——冻结共享契约、准备隔离检出、合并变更以及重新运行集成检查。若该增量开销为 12 分钟，并行方案反而需要 22 分钟，且额外付出第二个 Agent 上下文的 Token 成本。（等待较慢分支的时间已体现在取最大值中，不应重复计算。）

<figure class="diagram">
<svg xmlns="http://www.w3.org/2000/svg" width="690" height="340" viewBox="0 0 690 340" role="img" aria-labelledby="fig1-title-zh">
<title id="fig1-title-zh">串行与并行执行的关键路径对比</title>
<defs>
  <pattern id="hatch-red-zh" patternUnits="userSpaceOnUse" width="6" height="6" patternTransform="rotate(32)">
    <path d="M0 0V6" stroke="var(--d-red)" stroke-width="1" opacity="0.16"/>
  </pattern>
</defs>
<rect width="690" height="340" fill="var(--d-bg)"/>
<rect x="22" y="18" width="20" height="2.2" rx="1" fill="var(--d-red)"/>
<text x="48" y="23" fill="var(--d-red)" class="t-mono" font-size="10.5" font-weight="600" letter-spacing="1.1">图 1 · 关键路径算术</text>
<text x="22" y="48" fill="var(--d-ink)" class="t-serif" font-size="19.5" font-weight="500">为什么两路并行反而可能慢于串行</text>
<line x1="22" y1="62" x2="668" y2="62" stroke="var(--d-rule)" stroke-width="1"/>
<line x1="116" y1="76" x2="116" y2="254" stroke="var(--d-faint)" stroke-width="1"/>
<text x="116" y="270" text-anchor="middle" fill="var(--d-muted)" class="t-mono" font-size="11">0m</text>
<line x1="215.2" y1="76" x2="215.2" y2="254" stroke="var(--d-faint)" stroke-width="1" stroke-dasharray="3 4"/>
<text x="215.2" y="270" text-anchor="middle" fill="var(--d-muted)" class="t-mono" font-size="11">5m</text>
<line x1="314.3" y1="76" x2="314.3" y2="254" stroke="var(--d-faint)" stroke-width="1" stroke-dasharray="3 4"/>
<text x="314.3" y="270" text-anchor="middle" fill="var(--d-muted)" class="t-mono" font-size="11">10m</text>
<line x1="413.5" y1="76" x2="413.5" y2="254" stroke="var(--d-faint)" stroke-width="1" stroke-dasharray="3 4"/>
<text x="413.5" y="270" text-anchor="middle" fill="var(--d-muted)" class="t-mono" font-size="11">15m</text>
<line x1="512.7" y1="76" x2="512.7" y2="254" stroke="var(--d-faint)" stroke-width="1" stroke-dasharray="3 4"/>
<text x="512.7" y="270" text-anchor="middle" fill="var(--d-muted)" class="t-mono" font-size="11">20m</text>
<line x1="592" y1="76" x2="592" y2="254" stroke="var(--d-faint)" stroke-width="1" stroke-dasharray="3 4"/>
<text x="592" y="270" text-anchor="middle" fill="var(--d-muted)" class="t-mono" font-size="11">24m</text>
<line x1="512.7" y1="76" x2="512.7" y2="254" stroke="var(--d-muted)" stroke-width="1" stroke-dasharray="2 3" opacity="0.65"/>
<text x="22" y="109" fill="var(--d-ink)" class="t-sans" font-size="13.5" font-weight="600">串行</text>
<text x="22" y="126" fill="var(--d-muted)" class="t-mono" font-size="11">Σ Tᵢ</text>
<rect x="116" y="92" width="198.3" height="38" rx="4" fill="var(--d-sea-bg)" stroke="var(--d-sea)" stroke-width="1.25"/>
<text x="215.2" y="115" text-anchor="middle" fill="var(--d-sea)" class="t-sans" font-size="12.5" font-weight="600">任务 A · 10 分钟</text>
<rect x="314.3" y="92" width="198.3" height="38" rx="4" fill="var(--d-teal-bg)" stroke="var(--d-teal)" stroke-width="1.25"/>
<text x="413.5" y="115" text-anchor="middle" fill="var(--d-teal)" class="t-sans" font-size="12.5" font-weight="600">任务 B · 10 分钟</text>
<text x="522.7" y="116" fill="var(--d-ink)" class="t-mono" font-size="13" font-weight="600">20m</text>
<text x="22" y="182" fill="var(--d-ink)" class="t-sans" font-size="13.5" font-weight="600">并行</text>
<text x="22" y="199" fill="var(--d-muted)" class="t-mono" font-size="10.5">max(Tᵢ) + ΔT</text>
<rect x="116" y="156" width="198.3" height="32" rx="4" fill="var(--d-sea-bg)" stroke="var(--d-sea)" stroke-width="1.25"/>
<text x="215.2" y="176" text-anchor="middle" fill="var(--d-sea)" class="t-sans" font-size="12" font-weight="600">任务 A · 10 分钟</text>
<rect x="116" y="194" width="198.3" height="32" rx="4" fill="var(--d-teal-bg)" stroke="var(--d-teal)" stroke-width="1.25"/>
<text x="215.2" y="214" text-anchor="middle" fill="var(--d-teal)" class="t-sans" font-size="12" font-weight="600">任务 B · 10 分钟</text>
<rect x="314.3" y="156" width="238.0" height="70" rx="4" fill="var(--d-red-bg)"/>
<rect x="314.3" y="156" width="238.0" height="70" rx="4" fill="url(#hatch-red-zh)" stroke="var(--d-red)" stroke-width="1.35"/>
<text x="433.3" y="185" text-anchor="middle" fill="var(--d-red)" class="t-sans" font-size="12.5" font-weight="600">并行增量开销 ΔT · 12 分钟</text>
<text x="433.3" y="205" text-anchor="middle" fill="var(--d-text)" class="t-sans" font-size="10.5">冻结契约 · 隔离检出 · 合并 · 集成复验</text>
<text x="562.3" y="188" fill="var(--d-red)" class="t-mono" font-size="13" font-weight="600">22m</text>
<text x="562.3" y="205" fill="var(--d-red)" class="t-mono" font-size="11">反慢 2m</text>
<rect x="22" y="286" width="646" height="38" rx="4" fill="var(--d-card)" stroke="var(--d-rule)" stroke-width="1"/>
<text x="36" y="309" fill="var(--d-ink)" class="t-mono" font-size="12" font-weight="600">收益前提：ΔT &lt; min(T₁, T₂)</text>
<line x1="256" y1="295" x2="256" y2="315" stroke="var(--d-rule)" stroke-width="1"/>
<text x="270" y="309" fill="var(--d-text)" class="t-sans" font-size="12">并行还需额外支付第二个 Agent 上下文与 Token 成本。</text>
</svg>
<figcaption><strong>图 1.</strong> 串行总耗时为各分支之和，并行耗时为最慢分支加上并行增量开销 ΔT；仅当 ΔT 小于较短分支耗时，并行才能缩短墙钟时间。</figcaption>
</figure>

类似的反直觉权衡贯穿于编程 Agent 的 Prompt 设计之中：例如试图在系统提示中穷举全部边界情况，或在任务规模稍大时便默认开启多路并行。本文所有 Prompt 围绕以下五项目标设计：

1. 高执行效率与低综合成本；
2. 充分发挥模型能力，同时降低使用者的认知负担；
3. 压低全链路 Token 浪费，同时兼顾运行期行为与提示词文本；
4. 通过合理的任务切分与真正的并发执行缩短关键路径；
5. 提供明确可切换的运行模式：平衡、质量优先、速度优先与成本优先。

以下五项架构原则贯穿全文，各节不再重复论证：

- **故障停止替代静默降级。** 遇到模型、提供商、配额、权限或资源故障时立即停止并询问，绝不擅自切换模型、提供商、推理档位或服务档位。
- **排除黑盒复合模式。** 不纳入自带内置规划或长程循环的模式（如专职编排模型或持续推理模式），避免外层显式工作流与其内部循环形成两套竞争的控制逻辑且成本不透明。
- **运行时验证归属验收标准。** 端到端或运行时检查按任务定义，不单独设置常设验证角色。
- **保持协调者精简。** 协调模型负责规划、委派、统筹集成与把关，将实现代码、合并冲突解决与修复全部委派出去，以维持自身上下文紧凑。
- **与语言无关的 Prompt。** 所有 Prompt 均不包含回复语言约束。大多数前沿模型默认沿用提问语言；确需严格限定回复语言的用户，可在宿主或会话设置中自行指定，而不必写入共享 Prompt。

---

## 2. 运行期成本的可能来源

### 2.1 执行行为与提示词长度

在长程 Agent 会话中，重复出现的系统前缀通常由提示缓存命中。在第 8 节观察的两处环境中，连续七日的整体输入缓存命中占比均约 97%。聚合缓存占比既不能度量单条指令的边际成本，也不能直接证明哪一项因素主导总花费，但它足以促使我们在反复删减已缓存的提示词之前，先重点检验执行行为：

| 候选浪费来源 | 典型现象 | 对应设计 |
|---|---|---|
| 冗长的回传载荷与执行者上下文膨胀 | 委派执行者回传数十行过程叙述；评审者输出长篇代码导读；范围过宽的执行者读入大量日志并在中途触发上下文压缩 | 陌生大仓库先做只读结构映射；每个执行者仅承担一项有界交付物，回复限 5 行以内；评审者仅返回裁决与证据化缺陷 |
| 隐性高推理档与重复检查 | 省略推理档位参数而落入默认高档；各并行执行者各自运行完整测试套件，集成后再次全量运行 | 显式声明低档参数；执行者运行局部聚焦检查，完整必测检查仅在每次集成候选版本上运行一次 |
| 返工与无界循环 | 未经人工确认即完成过度设计；将未通过检查的代码送审；"修到零问题"的开放循环无法收敛 | 门禁任务先经设计确认；检查通过后再送审；为修复批次与评审启动次数设定明确且不重置的上限 |
| 前缀不稳定 | 在不支持保留缓存的入口中途切换推理档位；将互斥配置选项同时放入同一提示词 | 每次会话仅粘贴一套预编译方案；保持可复用前缀稳定；将共享上下文置于任务特定范围之前 |
| 负收益拆分 | 协调开销大于并行节省的时间；耗时不足 30 秒的任务仍经历完整派发与回传流程 | 按关键路径决策；小规模或强耦合任务默认由单一执行者完成 |

各厂商的缓存机制存在差异。Google 的缓存文档说明，在其所述序列化方式下更改 `thinking_level` 会使先前缓存的前缀失效；OpenAI 的提示缓存指南则说明支持部分前缀复用，并支持部分保留缓存有效性的参数更新。因此，可移植的原则是保持可复用前缀稳定，并在实际使用的调用入口上实测缓存行为。将共享契约置于任务特定范围之前是良好的结构习惯，但并发冷启动的执行者之间并不保证相互命中缓存，亦不应为达到缓存门槛而人为填充文本。

### 2.2 常驻指令文件的成本

*Evaluating AGENTS.md*（v3）报告称，在所测设置中，仓库上下文文件（包括开发者人工编写的文件）使平均推理成本上升超过 20%，主要原因是 Agent 遵循额外规则并进行了更多探索。该研究并未单独隔离文件长度，也未验证某一特定规则集，但其结论确立了一项简洁原则：每条常驻规则都必须配得上其带来的探索开销，宿主或模型默认行为已覆盖的约束应当删去。

### 2.3 模型能力与人工认知负担

在模型侧，Anthropic 的上下文工程指南建议将指令维持在恰当的抽象层级：明确目标、角色边界、可观测的验收标准与停止条件，避免微操具体实现步骤。Google 的提示指南指出，简短的思考引导在重推理任务中有时可改善效果，同时伴随额外开销；日常编码中清晰一致的结构约束更为关键。显式允许顾问质疑假设、允许评审者报告零缺陷，意在抑制模型顺从倾向与臆造缺陷。

在人工侧，认知负担主要来自频繁打断，以及在并非实质不同、仅为形式对称而生成的选项间作选择。因此，Prompt 要求将重要决定合并为一条简短消息并附带推荐默认值，可逆细节交由协调者自主处理，仅在权衡存在实质差异时列出备选方案。

---

## 3. 控制面细节与可移植性

### 3.1 宿主参数与厂商直连 API

本文中的路由示例基于 2026 年 12 月在某一桌面编排宿主中观测到的模型目录与参数默认值。宿主参数键名及默认值与厂商直连 API 可能不同，使用前应在目标入口核对实际生效的参数。

| 观测细节 | 忽略时的后果 | Prompt 中的处理方式 |
|---|---|---|
| `gemini-helium` 在当前宿主默认 `high` 且未暴露 `minimal`；直连 [Gemini API](https://aistudio.google.com/docs/thinking)（字段 `thinking_level`）支持 `minimal` | 未显式传参时，只读探查角色以 `high` 运行 | 显式传入 `low`（直连 API 可用 `minimal`） |
| `gpt-6.2-sol` 的 `ultrafast` 属于服务档位（API 字段 `service_tier`，见 [OpenAI 文档](https://developers.openai.com/api/docs/guides/ultrafast-mode)），而非推理档位 | 误作推理档位传参，或在成本受控任务中意外启用 | 仅方案 C 在获得事前批准后使用；方案 D 明确排除 |
| `gemini-4-carbon` 上限为 `high`（宿主默认 `high`，直连 API 默认 `medium`） | 要求 `xhigh` 的严格评审报错或被静默降档 | 严格评审指定 `gemini-4-neon` 的 `xhigh` |
| 复合模式（编排模型、持续推理模式） | 双控制环竞争且成本不透明 | 明确排除，仅使用单次有界的固定推理档位 |

### 3.2 各宿主的常驻指令文件

第 7.7 节的全局基础规则适用于常驻加载的指令文件，不同宿主及版本的文件名与发现优先级各异：

| 宿主 | 指令文件 | 官方文档 |
|---|---|---|
| Codex | `AGENTS.md` | [Codex AGENTS.md 指南](https://developers.openai.com/codex/guides/agents-md/) |
| Claude Code | `CLAUDE.md` | [Claude Code 记忆文档](https://code.claude.com/docs/en/memory) |
| Gemini CLI | `GEMINI.md`（可配置） | [Gemini CLI 上下文文件](https://geminicli.com/docs/cli/gemini-md/) |
| OpenCode | `AGENTS.md` 及已配置规则 | [OpenCode 规则文档](https://opencode.ai/docs/instructions/) |

应避免在用户级与仓库级文件中重复加载同一套全局规则。

### 3.3 路由表可独立替换

每套方案均将模型标识与推理档位集中在 `Routing` 一节中。迁移至其他技术栈时，仅替换模型标识及受支持的推理档位，并保留各角色的约束条件（例如探查角色显式 `low`、方案 D 单会话限制、方案 B 跨提供商评审要求）。第 6.5 节给出单提供商适配方式。

---

## 4. 多模型协作：证据与工程策略

### 4.1 关于并行 Agent 的已有证据

Google Research 与 MIT 的 *Towards a Science of Scaling Agent Systems*（v3，260 组配置）表明，任务结构决定多 Agent 系统带来增益还是损耗。在[第 4.2 节主要结果](https://arxiv.org/html/2512.08296v3#S4.SS2)中，中心化架构在可分解的金融推理基准上取得 +80.8% 的相对提升，而在强顺序依赖的 PlanCraft 规划任务上多 Agent 变体下降约 39% 至 70%，且**全部四种多 Agent 变体在 SWE-bench Verified 上均下降 2.1% 至 14.9%**。在[表 5](https://arxiv.org/html/2512.08296v3#S4.T5)中，相对于单 Agent（1.0×），无协调独立多 Agent 的轨迹错误放大倍数为 17.2×，中心化协调为 4.4×：中心化可显著减轻、但不会消除错误放大。上述指标均不度量墙钟耗时，该论文亦指出当单 Agent 表现已较强时，多 Agent 协调呈现边际递减。

业界工程实践同样存在分歧。Cognition 的后续复盘倾向单一代码写入者，将多 Agent 用于阅读、规划与评审；Cursor 的实践则探索了规划者与执行者分层的大规模并行编码。本文采取保守的折中策略：**默认使用单一执行者**，仅在冻结接口契约并指定单一集成执行者的前提下，采用小规模并行波次。每波 2 至 3 路写入者是基于第 8 节现场观察提出的本地假设，并非经基准测试验证的最优值。

对于独立任务，第 1 节的关键路径判据为：

> 串行耗时 ≈ Σ Tᵢ  
> 并行耗时 ≈ max(Tᵢ) + ΔT

其中 ΔT 为并行引入的增量时间开销（派发、争用、集成与复验）。对于存在不均匀依赖关系的任务图，应将串行耗时与受资源约束的调度耗时加 ΔT 比较，且每项延迟仅计一次。

### 4.2 安全并行的前提条件

1. **文件互斥不代表语义独立。** 两个检出修改不同文件且无合并冲突，仍可能共同破坏某项共享不变量。动工前应冻结共享契约、为每份契约指定唯一负责人，契约变更须先获批准。
2. **隔离可写共享资源。** Git worktree 为每个检出提供独立的工作目录、索引与 `HEAD`，但共享对象库、大部分引用及（默认情况下）仓库配置；其无法隔离数据库、网络端口、构建缓存、主机内存或沙箱并发槽位。可写资源须隔离或串行化。
3. **一旦决定并行即并发派发，并确保前置产物已进入下游检出。** 在容量范围内同时启动就绪的独立任务；仅当验证通过的前置依赖已实际存在于下游检出中（而非停留在另一执行者的未提交工作区）时，才启动下游任务。
4. **约束单个执行者的边界。** 每个执行者负责一项有界交付物，有选择地读取文件，摘要冗长日志，遇到范围或契约变更先行上报，运行聚焦检查（遇意外失败至多本地自修一次，否则停止），并在 5 行以内回报结果。

### 4.3 评审设计

**不设缺陷配额。** Anthropic 观察到模型自评存在宽容倾向；*Adversarial Review* 表明基于证据的结构化质疑能减少无依据共识。但该研究采用评审者加批评者的双角色结构，并未验证缺陷配额或本文的单评审者协议；本文为节约延迟与 Token 仅吸收其证据化质疑原则，不引入批评者角色。设定必找缺陷数会诱发臆造问题，因此评审者应探测最可能发生的故障，仅报告具备位置、触发条件及预期与实际对比的缺陷，允许返回零缺陷。

**独立证据优先于模型来源。** *Correlated Errors in Large Language Models* 指出，不同厂商的强模型仍可能高度相关地犯同类错误。双厂商均获授权时，跨提供商评审是合理默认项，但真正起兜底作用的是复现失败、检查未修改调用方及核查测试完整性。评审者仅接收获批需求、精确基线与快照（含新增与未提交文件）、完整 diff 及检查证据，绝不接收编码历史或既往裁决。

**证据绑定至确切快照。** `PASS` 仅对特定的获批契约、基线、集成快照及验证输入有效。上述任一项发生变更（包括评审后的格式化修改）均会使先前检查与裁决失效；无关对话编辑或外部日志不受影响。

### 4.4 既能终止又能验证最后一次尝试的计数器

固定轮次上限属本地工程策略，并非文献结论；*MAST* 对重复循环与终止失败进行了分类，但未给出轮次数值。方案 A 与 B 在每个根任务上跨所有执行者、交接、升级与新会话维护两个计数器：

- **修复批次（至多 2 批）。** 一次修复批次指在意外检查失败、`FAIL` 裁决或已验证版本之后进行的一组纠偏编辑，至该组编辑的首次复验结束（以免另一执行者的无关检查提前关闭批次）。第 1 批由执行者自修，第 2 批之前须先由顾问定位根因。
- **评审启动次数（至多 3 次，含 `BLOCKED`）。** 每次对不同通过检查候选版本的评审，或在补齐缺失证据后的复审，均计 1 次。

若每个通过检查的候选版本仅评审一次，且后续评审均紧随一次计数修复，则满足 `reviews ≤ 1 + fixes ≤ 3`。该不等式是有条件的：`BLOCKED` 评审或因外部基线更新触发的二次评审均会在不消耗修复批次的情况下消耗评审启动次数，因此两个计数器必须独立维护。三条操作规则确保闭环：完成并验证最后一次允许的尝试，在启动下一次被禁止的操作之前停止；若修改后所需的复审会超出上限，则不得开始该次修改；达到上限绝不等同于通过。

| 门禁任务追踪示例 | 正确结果 |
|---|---|
| 评审 1 `FAIL` → 修复 1 → 评审 2 `FAIL` → 顾问诊断 → 修复 2 → 评审 3 `PASS` | 接受，前提是该精确快照检查通过 |
| 局部检查失败 → 修复 1 → 集成检查失败 → 顾问诊断 → 修复 2 → 检查通过 → 评审 1 `FAIL` | 停止并报告缺陷；剩余评审额度不转化为修复额度 |
| 评审 1 因快照缺少新增文件返回 `BLOCKED` | 停止；补齐访问权限后再经授权复审；不扣除修复批次 |
| `PASS` 后测试夹具或基线变动 | 先前证据作废；在剩余额度内重验复审，无额度则拒绝接受 |

<figure class="diagram">
<svg xmlns="http://www.w3.org/2000/svg" width="690" height="426" viewBox="0 0 690 426" role="img" aria-labelledby="fig2-title-zh">
<title id="fig2-title-zh">协调者工作流闭环、净空评审与不重置计数器</title>
<defs>
  <marker id="arr-ink-zh" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M1 1.5L7 4L1 6.5" fill="none" stroke="var(--d-ink)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></marker>
  <marker id="arr-ochre-zh" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M1 1.5L7 4L1 6.5" fill="none" stroke="var(--d-ochre)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></marker>
  <marker id="arr-red-zh" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M1 1.5L7 4L1 6.5" fill="none" stroke="var(--d-red)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></marker>
</defs>
<rect width="690" height="426" fill="var(--d-bg)"/>
<rect x="22" y="18" width="20" height="2.2" rx="1" fill="var(--d-red)"/>
<text x="48" y="23" fill="var(--d-red)" class="t-mono" font-size="10.5" font-weight="600" letter-spacing="1.1">图 2 · 闭环控制与不重置计数器</text>
<text x="22" y="48" fill="var(--d-ink)" class="t-serif" font-size="19.5" font-weight="500">协调者闭环、净空评审与防漂移上限</text>
<line x1="22" y1="62" x2="668" y2="62" stroke="var(--d-rule)" stroke-width="1"/>
<rect x="20" y="106" width="112" height="78" rx="5" fill="var(--d-sea-bg)" stroke="var(--d-sea)" stroke-width="1.35"/>
<text x="76" y="131" text-anchor="middle" fill="var(--d-sea)" class="t-sans" font-size="13" font-weight="600">协调者</text>
<text x="76" y="151" text-anchor="middle" fill="var(--d-text)" class="t-sans" font-size="11">规划与冻结契约</text>
<text x="76" y="167" text-anchor="middle" fill="var(--d-text)" class="t-sans" font-size="11">派发波次 · 把关</text>
<line x1="132" y1="145" x2="155" y2="145" stroke="var(--d-ink)" stroke-width="1.35" marker-end="url(#arr-ink-zh)"/>
<rect x="158" y="84" width="126" height="122" rx="5" fill="var(--d-card)" stroke="var(--d-teal)" stroke-width="1.2" stroke-dasharray="4 3"/>
<text x="221" y="101" text-anchor="middle" fill="var(--d-teal)" class="t-mono" font-size="10" font-weight="600">隔离检出波次</text>
<rect x="168" y="110" width="106" height="38" rx="4" fill="var(--d-teal-bg)" stroke="var(--d-teal)" stroke-width="1.2"/>
<text x="221" y="127" text-anchor="middle" fill="var(--d-teal)" class="t-sans" font-size="11.5" font-weight="600">执行者 1</text>
<text x="221" y="142" text-anchor="middle" fill="var(--d-text)" class="t-mono" font-size="9.5">局部聚焦检查</text>
<rect x="168" y="156" width="106" height="38" rx="4" fill="var(--d-teal-bg)" stroke="var(--d-teal)" stroke-width="1.2"/>
<text x="221" y="173" text-anchor="middle" fill="var(--d-teal)" class="t-sans" font-size="11.5" font-weight="600">执行者 2</text>
<text x="221" y="188" text-anchor="middle" fill="var(--d-text)" class="t-mono" font-size="9.5">回复 ≤5 行</text>
<text x="221" y="220" text-anchor="middle" fill="var(--d-muted)" class="t-sans" font-size="10">首次意外失败至多本地自修 1 次</text>
<line x1="284" y1="145" x2="306" y2="145" stroke="var(--d-ink)" stroke-width="1.35" marker-end="url(#arr-ink-zh)"/>
<rect x="309" y="106" width="122" height="78" rx="5" fill="var(--d-card)" stroke="var(--d-ink)" stroke-width="1.35"/>
<text x="370" y="131" text-anchor="middle" fill="var(--d-ink)" class="t-sans" font-size="13" font-weight="600">单一集成者</text>
<text x="370" y="151" text-anchor="middle" fill="var(--d-text)" class="t-sans" font-size="11">合并冲突</text>
<text x="370" y="167" text-anchor="middle" fill="var(--d-text)" class="t-sans" font-size="11">全量必测检查 (1×)</text>
<line x1="450" y1="76" x2="450" y2="222" stroke="var(--d-plum)" stroke-width="1.35" stroke-dasharray="4 4"/>
<rect x="412" y="75" width="76" height="19" rx="9" fill="var(--d-plum-bg)" stroke="var(--d-plum)" stroke-width="1"/>
<text x="450" y="88" text-anchor="middle" fill="var(--d-plum)" class="t-mono" font-size="9.5" font-weight="600">净空边界</text>
<line x1="431" y1="145" x2="466" y2="145" stroke="var(--d-ink)" stroke-width="1.35" marker-end="url(#arr-ink-zh)"/>
<text x="450" y="216" text-anchor="middle" fill="var(--d-plum)" class="t-sans" font-size="10" stroke="var(--d-bg)" stroke-width="5" paint-order="stroke">仅传 diff 与证据</text>
<rect x="469" y="106" width="110" height="78" rx="5" fill="var(--d-plum-bg)" stroke="var(--d-plum)" stroke-width="1.35"/>
<text x="524" y="131" text-anchor="middle" fill="var(--d-plum)" class="t-sans" font-size="13" font-weight="600">独立评审</text>
<text x="524" y="151" text-anchor="middle" fill="var(--d-text)" class="t-sans" font-size="11">全新只读会话</text>
<text x="524" y="167" text-anchor="middle" fill="var(--d-plum)" class="t-mono" font-size="10.5" font-weight="600">至多 3 次启动</text>
<path d="M579 124 L598 107" fill="none" stroke="var(--d-ink)" stroke-width="1.2"/>
<path d="M579 145 L598 145" fill="none" stroke="var(--d-ink)" stroke-width="1.2"/>
<path d="M579 166 L598 183" fill="none" stroke="var(--d-ink)" stroke-width="1.2"/>
<rect x="600" y="94" width="70" height="26" rx="4" fill="var(--d-green-bg)" stroke="var(--d-green)" stroke-width="1.25"/>
<text x="635" y="111" text-anchor="middle" fill="var(--d-green)" class="t-mono" font-size="11.5" font-weight="600">PASS</text>
<rect x="600" y="132" width="70" height="26" rx="4" fill="var(--d-ochre-bg)" stroke="var(--d-ochre)" stroke-width="1.25"/>
<text x="635" y="149" text-anchor="middle" fill="var(--d-ochre)" class="t-mono" font-size="10.5" font-weight="600">BLOCKED</text>
<rect x="600" y="170" width="70" height="26" rx="4" fill="var(--d-red-bg)" stroke="var(--d-red)" stroke-width="1.25"/>
<text x="635" y="187" text-anchor="middle" fill="var(--d-red)" class="t-mono" font-size="11.5" font-weight="600">FAIL</text>
<path d="M600 189 H586 V256 H356 V187" fill="none" stroke="var(--d-ochre)" stroke-width="1.35" stroke-dasharray="4 3" marker-end="url(#arr-ochre-zh)"/>
<rect x="378" y="242" width="188" height="28" rx="4" fill="var(--d-ochre-bg)" stroke="var(--d-ochre)" stroke-width="1.2"/>
<text x="472" y="260" text-anchor="middle" fill="var(--d-ochre)" class="t-sans" font-size="11.5" font-weight="600">第 1 批：执行者自修</text>
<path d="M586 256 V304 H336 V187" fill="none" stroke="var(--d-red)" stroke-width="1.35" stroke-dasharray="4 3" marker-end="url(#arr-red-zh)"/>
<rect x="444" y="290" width="132" height="28" rx="4" fill="var(--d-ochre-bg)" stroke="var(--d-ochre)" stroke-width="1.2"/>
<text x="510" y="308" text-anchor="middle" fill="var(--d-ochre)" class="t-sans" font-size="11" font-weight="600">顾问定位根因</text>
<rect x="352" y="290" width="80" height="28" rx="4" fill="var(--d-red-bg)" stroke="var(--d-red)" stroke-width="1.2"/>
<text x="392" y="308" text-anchor="middle" fill="var(--d-red)" class="t-sans" font-size="11" font-weight="600">第 2 批修复</text>
<path d="M670 145 H679 V282 H671" fill="none" stroke="var(--d-red)" stroke-width="1.3" stroke-dasharray="3 3" marker-end="url(#arr-red-zh)"/>
<rect x="594" y="246" width="74" height="72" rx="4" fill="var(--d-card)" stroke="var(--d-red)" stroke-width="1.25"/>
<text x="631" y="268" text-anchor="middle" fill="var(--d-red)" class="t-sans" font-size="11.5" font-weight="600">停止询问</text>
<text x="631" y="286" text-anchor="middle" fill="var(--d-muted)" class="t-sans" font-size="9.5">缺少证据</text>
<text x="631" y="299" text-anchor="middle" fill="var(--d-muted)" class="t-sans" font-size="9.5">触及上限</text>
<text x="631" y="312" text-anchor="middle" fill="var(--d-muted)" class="t-sans" font-size="9.5">来回震荡</text>
<rect x="20" y="242" width="292" height="76" rx="4" fill="var(--d-card)" stroke="var(--d-faint)" stroke-width="1"/>
<text x="34" y="263" fill="var(--d-ink)" class="t-sans" font-size="11.5" font-weight="600">修复批次至该组修改首次复验结束</text>
<text x="34" y="282" fill="var(--d-text)" class="t-sans" font-size="10.5">完成并验证最后一次允许的尝试；</text>
<text x="34" y="298" fill="var(--d-text)" class="t-sans" font-size="10.5">在启动下一次超限操作前停止。</text>
<text x="34" y="312" fill="var(--d-red)" class="t-mono" font-size="10" font-weight="600">上限 ≠ 通过 · 修改前先预留复审额度</text>
<rect x="20" y="340" width="650" height="68" rx="4" fill="var(--d-card)" stroke="var(--d-rule)" stroke-width="1"/>
<text x="34" y="362" fill="var(--d-ink)" class="t-mono" font-size="11.5" font-weight="600">不重置计数器（方案 A/B）：≤2 批修复 · ≤3 次评审启动</text>
<text x="34" y="381" fill="var(--d-text)" class="t-sans" font-size="11.5">跨执行者、交接、升级与新会话累计；BLOCKED 消耗评审次数但不消耗修复批次。</text>
<text x="34" y="398" fill="var(--d-red)" class="t-sans" font-size="10.8" font-weight="600">快照绑定：候选代码、基线、契约或验证输入任一变动均使既往检查与 PASS 作废。</text>
</svg>
<figcaption><strong>图 2.</strong> 方案 A 与 B 的有界执行闭环。净空评审仅接收需求、基线、精确快照、完整 diff 与检查证据；修复批次与评审启动次数跨交接与升级均不重置。</figcaption>
</figure>

方案 C 仅使用 2 批修复上限（无常设评审）；方案 D 默认仅 1 批修复；独立的全局基础规则（第 7.7 节）限定无工作流时至多 2 轮设计讨论、1 批修复与 3 次评审。

### 4.5 以故障停止替代降级链

遇模型不可用、限流、超时、权限错误、基础设施故障或内存耗尽时，流程立即停止并询问。这省去了脆弱的多级条件降级逻辑，也防止静默升档或切换至未授权提供商。

---

## 5. 运行模式与导向调节

仅在文本中要求"质量优先"或"控制成本"对模型行为约束力较弱。四档方案通过调整以下六项具体机制实现导向切换：

| 调节机制 | A · 平衡 | B · 质量优先 | C · 速度优先（原型） | D · 成本优先 |
|---|---|---|---|---|
| 设计审批 | 仅门禁变更 | 所有非琐碎任务，由顾问定义契约 | 门禁变更前停止并建议切换至方案 A | 门禁变更前停止并切换至具备审批与评审的工作流 |
| 模型与推理档位 | 执行者 `medium`（按需 `low`/`high`） | 执行者 `high`/`xhigh`；顾问 `high`/`xhigh`；评审严格 `xhigh` | 执行者 `low`；`ultrafast` 须事前批准与预算 | 执行者 `low`、标准服务档；探查显式 `low` |
| 并行策略 | 按关键路径，通常每波 2 至 3 路 | 并行探查、分波隔离写入、单一集成执行者 | 仅限独立假设验证或构建与测试夹具并行 | 无并行 |
| 验证与评审深度 | 执行者局部检查；集成后全量检查；门禁变更独立评审 | 完整行为、集成与产物检查；每项候选版本跨提供商独立评审 | 构建与冒烟测试；标注 `prototype` 及未验证缺口 | 以确定性检查作为门禁 |
| 轮次上限 | 2 批修复，3 次评审启动 | 2 批修复，3 次评审启动 | 2 批修复，顾问至多 1 次 | 1 批修复；仅经明确批准后升级 |
| 评审配对 | 全新只读会话；优先与执行者不同提供商 | 必须与全部执行者来自不同提供商 | 无常设评审 | 无（门禁任务退出成本控制模式） |

<figure class="diagram">
<svg xmlns="http://www.w3.org/2000/svg" width="690" height="420" viewBox="0 0 690 420" role="img" aria-labelledby="fig3-title-zh">
<title id="fig3-title-zh">四档运行模式在六项控制维度上的配置对比</title>
<rect width="690" height="420" fill="var(--d-bg)"/>
<rect x="22" y="18" width="20" height="2.2" rx="1" fill="var(--d-red)"/>
<text x="48" y="23" fill="var(--d-red)" class="t-mono" font-size="10.5" font-weight="600" letter-spacing="1.1">图 3 · 运行模式即六项可调机制</text>
<text x="22" y="48" fill="var(--d-ink)" class="t-serif" font-size="19.5" font-weight="500">A–D 四档方案在门禁、档位与并行度上的差异</text>
<line x1="22" y1="62" x2="668" y2="62" stroke="var(--d-rule)" stroke-width="1"/>
<rect x="186" y="76" width="114" height="270" rx="5" fill="var(--d-sea-bg)" opacity="0.5"/>
<text x="22" y="102" fill="var(--d-muted)" class="t-mono" font-size="11" font-weight="600">控制维度</text>
<rect x="186" y="76" width="114" height="3.5" rx="1.75" fill="var(--d-sea)"/>
<text x="194" y="98" fill="var(--d-ink)" class="t-sans" font-size="12.5" font-weight="600">A · 平衡</text>
<text x="194" y="114" fill="var(--d-sea)" class="t-mono" font-size="10">默认主力</text>
<rect x="308" y="76" width="114" height="3.5" rx="1.75" fill="var(--d-red)"/>
<text x="316" y="98" fill="var(--d-ink)" class="t-sans" font-size="12.5" font-weight="600">B · 质量优先</text>
<text x="316" y="114" fill="var(--d-red)" class="t-mono" font-size="10">契约与全量严审</text>
<rect x="430" y="76" width="114" height="3.5" rx="1.75" fill="var(--d-ochre)"/>
<text x="438" y="98" fill="var(--d-ink)" class="t-sans" font-size="12.5" font-weight="600">C · 速度优先</text>
<text x="438" y="114" fill="var(--d-ochre)" class="t-mono" font-size="10">快速原型</text>
<rect x="552" y="76" width="114" height="3.5" rx="1.75" fill="var(--d-teal)"/>
<text x="560" y="98" fill="var(--d-ink)" class="t-sans" font-size="12.5" font-weight="600">D · 成本优先</text>
<text x="560" y="114" fill="var(--d-teal)" class="t-mono" font-size="10">单路低档</text>
<line x1="22" y1="124" x2="668" y2="124" stroke="var(--d-rule)" stroke-width="1"/>
<line x1="22" y1="163" x2="668" y2="163" stroke="var(--d-faint)" stroke-width="1"/>
<text x="22" y="150" fill="var(--d-ink)" class="t-sans" font-size="12.5" font-weight="600">设计审批</text>
<rect x="194" y="137" width="17" height="6" rx="1.5" fill="var(--d-sea)"/><rect x="215" y="137" width="17" height="6" rx="1.5" fill="var(--d-sea)"/><rect x="236" y="137" width="17" height="6" rx="1.5" fill="var(--d-faint)"/><rect x="257" y="137" width="17" height="6" rx="1.5" fill="var(--d-faint)"/>
<text x="194" y="157" fill="var(--d-text)" class="t-sans" font-size="10.5">仅门禁变更</text>
<rect x="316" y="137" width="17" height="6" rx="1.5" fill="var(--d-red)"/><rect x="337" y="137" width="17" height="6" rx="1.5" fill="var(--d-red)"/><rect x="358" y="137" width="17" height="6" rx="1.5" fill="var(--d-red)"/><rect x="379" y="137" width="17" height="6" rx="1.5" fill="var(--d-red)"/>
<text x="316" y="157" fill="var(--d-text)" class="t-sans" font-size="10.5">非琐碎均审</text>
<rect x="438" y="137" width="17" height="6" rx="1.5" fill="var(--d-ochre)"/><rect x="459" y="137" width="17" height="6" rx="1.5" fill="var(--d-faint)"/><rect x="480" y="137" width="17" height="6" rx="1.5" fill="var(--d-faint)"/><rect x="501" y="137" width="17" height="6" rx="1.5" fill="var(--d-faint)"/>
<text x="438" y="157" fill="var(--d-text)" class="t-sans" font-size="10.5">门禁转 A</text>
<rect x="560" y="137" width="17" height="6" rx="1.5" fill="var(--d-teal)"/><rect x="581" y="137" width="17" height="6" rx="1.5" fill="var(--d-faint)"/><rect x="602" y="137" width="17" height="6" rx="1.5" fill="var(--d-faint)"/><rect x="623" y="137" width="17" height="6" rx="1.5" fill="var(--d-faint)"/>
<text x="560" y="157" fill="var(--d-text)" class="t-sans" font-size="10.5">门禁退出</text>
<line x1="22" y1="199" x2="668" y2="199" stroke="var(--d-faint)" stroke-width="1"/>
<text x="22" y="186" fill="var(--d-ink)" class="t-sans" font-size="12.5" font-weight="600">推理档位</text>
<rect x="194" y="173" width="17" height="6" rx="1.5" fill="var(--d-sea)"/><rect x="215" y="173" width="17" height="6" rx="1.5" fill="var(--d-sea)"/><rect x="236" y="173" width="17" height="6" rx="1.5" fill="var(--d-faint)"/><rect x="257" y="173" width="17" height="6" rx="1.5" fill="var(--d-faint)"/>
<text x="194" y="193" fill="var(--d-text)" class="t-sans" font-size="10.5">med（按需调）</text>
<rect x="316" y="173" width="17" height="6" rx="1.5" fill="var(--d-red)"/><rect x="337" y="173" width="17" height="6" rx="1.5" fill="var(--d-red)"/><rect x="358" y="173" width="17" height="6" rx="1.5" fill="var(--d-red)"/><rect x="379" y="173" width="17" height="6" rx="1.5" fill="var(--d-red)"/>
<text x="316" y="193" fill="var(--d-text)" class="t-sans" font-size="10.5">high / xhigh</text>
<rect x="438" y="173" width="17" height="6" rx="1.5" fill="var(--d-ochre)"/><rect x="459" y="173" width="17" height="6" rx="1.5" fill="var(--d-faint)"/><rect x="480" y="173" width="17" height="6" rx="1.5" fill="var(--d-faint)"/><rect x="501" y="173" width="17" height="6" rx="1.5" fill="var(--d-faint)"/>
<text x="438" y="193" fill="var(--d-text)" class="t-sans" font-size="10.5">low（批后极速）</text>
<rect x="560" y="173" width="17" height="6" rx="1.5" fill="var(--d-teal)"/><rect x="581" y="173" width="17" height="6" rx="1.5" fill="var(--d-faint)"/><rect x="602" y="173" width="17" height="6" rx="1.5" fill="var(--d-faint)"/><rect x="623" y="173" width="17" height="6" rx="1.5" fill="var(--d-faint)"/>
<text x="560" y="193" fill="var(--d-text)" class="t-sans" font-size="10.5">严格 low</text>
<line x1="22" y1="235" x2="668" y2="235" stroke="var(--d-faint)" stroke-width="1"/>
<text x="22" y="222" fill="var(--d-ink)" class="t-sans" font-size="12.5" font-weight="600">并行策略</text>
<rect x="194" y="209" width="17" height="6" rx="1.5" fill="var(--d-sea)"/><rect x="215" y="209" width="17" height="6" rx="1.5" fill="var(--d-sea)"/><rect x="236" y="209" width="17" height="6" rx="1.5" fill="var(--d-sea)"/><rect x="257" y="209" width="17" height="6" rx="1.5" fill="var(--d-faint)"/>
<text x="194" y="229" fill="var(--d-text)" class="t-sans" font-size="10.5">按关键路径 2–3</text>
<rect x="316" y="209" width="17" height="6" rx="1.5" fill="var(--d-red)"/><rect x="337" y="209" width="17" height="6" rx="1.5" fill="var(--d-red)"/><rect x="358" y="209" width="17" height="6" rx="1.5" fill="var(--d-red)"/><rect x="379" y="209" width="17" height="6" rx="1.5" fill="var(--d-red)"/>
<text x="316" y="229" fill="var(--d-text)" class="t-sans" font-size="10.5">分波 + 单合入</text>
<rect x="438" y="209" width="17" height="6" rx="1.5" fill="var(--d-ochre)"/><rect x="459" y="209" width="17" height="6" rx="1.5" fill="var(--d-ochre)"/><rect x="480" y="209" width="17" height="6" rx="1.5" fill="var(--d-faint)"/><rect x="501" y="209" width="17" height="6" rx="1.5" fill="var(--d-faint)"/>
<text x="438" y="229" fill="var(--d-text)" class="t-sans" font-size="10.5">仅独立假设</text>
<rect x="560" y="209" width="17" height="6" rx="1.5" fill="var(--d-faint)"/><rect x="581" y="209" width="17" height="6" rx="1.5" fill="var(--d-faint)"/><rect x="602" y="209" width="17" height="6" rx="1.5" fill="var(--d-faint)"/><rect x="623" y="209" width="17" height="6" rx="1.5" fill="var(--d-faint)"/>
<text x="560" y="229" fill="var(--d-text)" class="t-sans" font-size="10.5">禁止并行</text>
<line x1="22" y1="271" x2="668" y2="271" stroke="var(--d-faint)" stroke-width="1"/>
<text x="22" y="258" fill="var(--d-ink)" class="t-sans" font-size="12.5" font-weight="600">检查与评审</text>
<rect x="194" y="245" width="17" height="6" rx="1.5" fill="var(--d-sea)"/><rect x="215" y="245" width="17" height="6" rx="1.5" fill="var(--d-sea)"/><rect x="236" y="245" width="17" height="6" rx="1.5" fill="var(--d-sea)"/><rect x="257" y="245" width="17" height="6" rx="1.5" fill="var(--d-faint)"/>
<text x="194" y="265" fill="var(--d-text)" class="t-sans" font-size="10.5">门禁净空评审</text>
<rect x="316" y="245" width="17" height="6" rx="1.5" fill="var(--d-red)"/><rect x="337" y="245" width="17" height="6" rx="1.5" fill="var(--d-red)"/><rect x="358" y="245" width="17" height="6" rx="1.5" fill="var(--d-red)"/><rect x="379" y="245" width="17" height="6" rx="1.5" fill="var(--d-red)"/>
<text x="316" y="265" fill="var(--d-text)" class="t-sans" font-size="10.5">全候选严审</text>
<rect x="438" y="245" width="17" height="6" rx="1.5" fill="var(--d-ochre)"/><rect x="459" y="245" width="17" height="6" rx="1.5" fill="var(--d-faint)"/><rect x="480" y="245" width="17" height="6" rx="1.5" fill="var(--d-faint)"/><rect x="501" y="245" width="17" height="6" rx="1.5" fill="var(--d-faint)"/>
<text x="438" y="265" fill="var(--d-text)" class="t-sans" font-size="10.5">构建 + 冒烟</text>
<rect x="560" y="245" width="17" height="6" rx="1.5" fill="var(--d-teal)"/><rect x="581" y="245" width="17" height="6" rx="1.5" fill="var(--d-teal)"/><rect x="602" y="245" width="17" height="6" rx="1.5" fill="var(--d-faint)"/><rect x="623" y="245" width="17" height="6" rx="1.5" fill="var(--d-faint)"/>
<text x="560" y="265" fill="var(--d-text)" class="t-sans" font-size="10.5">确定性检查</text>
<line x1="22" y1="307" x2="668" y2="307" stroke="var(--d-faint)" stroke-width="1"/>
<text x="22" y="294" fill="var(--d-ink)" class="t-sans" font-size="12.5" font-weight="600">轮次上限</text>
<rect x="194" y="281" width="17" height="6" rx="1.5" fill="var(--d-sea)"/><rect x="215" y="281" width="17" height="6" rx="1.5" fill="var(--d-sea)"/><rect x="236" y="281" width="17" height="6" rx="1.5" fill="var(--d-sea)"/><rect x="257" y="281" width="17" height="6" rx="1.5" fill="var(--d-faint)"/>
<text x="194" y="301" fill="var(--d-text)" class="t-sans" font-size="10.5">2 修 · 3 审</text>
<rect x="316" y="281" width="17" height="6" rx="1.5" fill="var(--d-red)"/><rect x="337" y="281" width="17" height="6" rx="1.5" fill="var(--d-red)"/><rect x="358" y="281" width="17" height="6" rx="1.5" fill="var(--d-red)"/><rect x="379" y="281" width="17" height="6" rx="1.5" fill="var(--d-faint)"/>
<text x="316" y="301" fill="var(--d-text)" class="t-sans" font-size="10.5">2 修 · 3 审</text>
<rect x="438" y="281" width="17" height="6" rx="1.5" fill="var(--d-ochre)"/><rect x="459" y="281" width="17" height="6" rx="1.5" fill="var(--d-ochre)"/><rect x="480" y="281" width="17" height="6" rx="1.5" fill="var(--d-faint)"/><rect x="501" y="281" width="17" height="6" rx="1.5" fill="var(--d-faint)"/>
<text x="438" y="301" fill="var(--d-text)" class="t-sans" font-size="10.5">2 修 · 1 顾问</text>
<rect x="560" y="281" width="17" height="6" rx="1.5" fill="var(--d-teal)"/><rect x="581" y="281" width="17" height="6" rx="1.5" fill="var(--d-faint)"/><rect x="602" y="281" width="17" height="6" rx="1.5" fill="var(--d-faint)"/><rect x="623" y="281" width="17" height="6" rx="1.5" fill="var(--d-faint)"/>
<text x="560" y="301" fill="var(--d-text)" class="t-sans" font-size="10.5">1 修 · 批后升级</text>
<line x1="22" y1="343" x2="668" y2="343" stroke="var(--d-faint)" stroke-width="1"/>
<text x="22" y="330" fill="var(--d-ink)" class="t-sans" font-size="12.5" font-weight="600">评审独立性</text>
<rect x="194" y="317" width="17" height="6" rx="1.5" fill="var(--d-sea)"/><rect x="215" y="317" width="17" height="6" rx="1.5" fill="var(--d-sea)"/><rect x="236" y="317" width="17" height="6" rx="1.5" fill="var(--d-sea)"/><rect x="257" y="317" width="17" height="6" rx="1.5" fill="var(--d-faint)"/>
<text x="194" y="337" fill="var(--d-text)" class="t-sans" font-size="10.5">优先跨厂</text>
<rect x="316" y="317" width="17" height="6" rx="1.5" fill="var(--d-red)"/><rect x="337" y="317" width="17" height="6" rx="1.5" fill="var(--d-red)"/><rect x="358" y="317" width="17" height="6" rx="1.5" fill="var(--d-red)"/><rect x="379" y="317" width="17" height="6" rx="1.5" fill="var(--d-red)"/>
<text x="316" y="337" fill="var(--d-text)" class="t-sans" font-size="10.5">强制跨厂</text>
<rect x="438" y="317" width="17" height="6" rx="1.5" fill="var(--d-faint)"/><rect x="459" y="317" width="17" height="6" rx="1.5" fill="var(--d-faint)"/><rect x="480" y="317" width="17" height="6" rx="1.5" fill="var(--d-faint)"/><rect x="501" y="317" width="17" height="6" rx="1.5" fill="var(--d-faint)"/>
<text x="438" y="337" fill="var(--d-text)" class="t-sans" font-size="10.5">无常设评审</text>
<rect x="560" y="317" width="17" height="6" rx="1.5" fill="var(--d-faint)"/><rect x="581" y="317" width="17" height="6" rx="1.5" fill="var(--d-faint)"/><rect x="602" y="317" width="17" height="6" rx="1.5" fill="var(--d-faint)"/><rect x="623" y="317" width="17" height="6" rx="1.5" fill="var(--d-faint)"/>
<text x="560" y="337" fill="var(--d-text)" class="t-sans" font-size="10.5">无常设评审</text>
<path d="M243 346 V362" stroke="var(--d-sea)" stroke-width="1.5"/>
<circle cx="243" cy="346" r="3" fill="var(--d-sea)"/>
<rect x="22" y="362" width="646" height="44" rx="4" fill="var(--d-card)" stroke="var(--d-sea)" stroke-width="1.2"/>
<text x="36" y="381" fill="var(--d-sea)" class="t-mono" font-size="11" font-weight="600">仅限方案 A · 单任务 BIAS 偏置指令</text>
<text x="36" y="398" fill="var(--d-text)" class="t-sans" font-size="10.8">在方案 A 中可按单任务追加质量/速度/成本偏置；内嵌模式校验防止速度偏好削弱方案 B 门禁。</text>
</svg>
<figcaption><strong>图 3.</strong> 四档运行模式通过六项具体控制面参数落实质量、速度与成本导向；单任务 Bias 指令严格限定于方案 A 内生效。</figcaption>
</figure>

**使用方式。** 日常默认使用方案 A；若仅需调整方案 A 中某一子任务的侧重点，在该任务末尾附加一条 `Bias` 指令（第 7.9 节）；仅当整项任务的风险、速度或成本要求发生变化时，才切换至方案 B、C 或 D。`Bias` 指令限定仅适用于方案 A，并在指令正文内嵌了模式校验，以防速度偏好削弱方案 B 的强制门禁。

**组合规则。** 每次选用一套方案、至多一条 `Bias` 指令（仅限方案 A）以及至多一条写权限后缀（第 7.10 节）；表述类与无人值守类后缀可与上述叠加。任何修饰指令均不放宽门禁或授予额外权限：若任一必跑检查或评审未通过，本地提交后缀亦须停止。

---

## 6. 四档工作流 Prompt

四套方案彼此独立、可直接复制。为与英文正式版保持完全一致，所有可复制 Prompt 均保留英文原文。四套方案统一采用四段结构——先门禁、次路由表、再工作流与子角色简报、最后上限与输出规则——使硬约束位于开头、停止条件位于末尾。若在版本库中维护这些方案，建议将共享条款保存在同一模板源中再展开生成独立文件，避免多份副本发生漂移。

### 6.1 方案 A · Daily Balanced（日常平衡）

<div class="prompt-card" data-prompt="方案 A · Daily Balanced（默认展开） · 458 词">

```markdown
# Daily Balanced

## Gates
- Gated work: architecture, public contracts, auth/security, persistence/migrations, concurrency/idempotency, or existing test infrastructure/expectations (selection, sharding, fixtures, timeouts, skips); new behavior tests exempt. Obtain—and renew on scope/design change—brief design approval first, prototypes included; splitting never bypasses gates.
- Explicit approval required: destructive actions, production changes, commits, pushes, publication.
- Fail-stop: stop and ask on missing capabilities, material ambiguity, scope drift, or model, 429/quota, timeout, permission, infra, OOM errors; never auto-retry or substitute model, provider, effort, service tier.
- Honest checks: never count skipped/simulated runs as passes or weaken tests without approval. Unavailable required checks mean BLOCKED.

## Routing (example; swap IDs/effort; fixed single-pass effort; no orchestrator/persistent)
- Coordinator (you): scope, split, dispatch, gate; delegate coding, conflicts, fixes.
- Explorer (large unfamiliar repos, read-only): gemini-helium, explicit low.
- Executor: gpt-6.2-sol, medium (low mechanical, high complex).
- Advisor (on demand): gpt-6.3-astra, high (fresh xhigh: hard design/root cause); challenge assumptions, name discriminating checks.
- Reviewer: gemini-4-neon, xhigh, fresh read-only; prefer provider distinct from Executor.

## Workflow
1. Plan: set observable acceptance checks (including runtime). Default to 1 Executor; split only when critical-path savings beat dispatch, contention, merge, and recheck costs. Freeze shared contracts (1 owner each), disjoint writes; isolate writable resources (DBs, ports, caches) or serialize.
2. Dispatch: launch ready independent work concurrently within capacity in isolated checkouts; start dependents once verified prerequisites exist in their checkout. Send shared contract first, then paths, scope, checks—no dumps.
   - Executor brief: 1 bounded deliverable; read selectively; summarize logs; raise scope/contract changes first; run focused checks (≤1 local self-fix on unexpected failure, else stop); reply ≤5 lines (outcome, paths, checks, blockers, evidence).
3. Integrate: 1 Executor merges/resolves conflicts; run required checks once per candidate. Green checks precede review/acceptance; gated or modifier-required reviews need current PASS.
4. Review (once green): send only approved requirements, base, exact snapshot (with new/uncommitted files), full diff, check evidence—no history or prior verdicts.
   - Reviewer brief: probe failures, callers, test integrity; zero findings valid (never invent defects); return BLOCKED (missing evidence), PASS, or FAIL (location, trigger, expected vs actual).

## Limits & Output
- Per root task (workers, handoffs, escalations, fresh sessions never reset): ≤2 fix batches, ≤3 review starts (including BLOCKED). Fix batch: grouped edits after unexpected failed checks, FAIL, or verification until their first recheck. Batch 1: Executor self-fix; batch 2: Advisor diagnosis first.
- Candidate, base, contract, or verification-input changes void checks and PASS. Reserve review slots before editing. Finish and verify the last permitted attempt; stop before exceeding limits, on BLOCKED, or oscillation (retrying rejected states). Limits ≠ PASS. Accept only exact verified candidates (current PASS if required).
- Brief, outcome first. Decide reversible details; batch material decisions with recommended defaults (alternatives only if tradeoffs differ). Close with summary and next options.
```

</div>

### 6.2 方案 B · Maximum Quality（质量优先）

<details class="prompt-fold" data-prompt="方案 B · Maximum Quality（质量优先） · 483 词">
<summary><strong>方案 B · Maximum Quality（质量优先）</strong><span class="fold-meta">483 词 · 先契约 · 跨厂 xhigh 严审</span></summary>

```markdown
# Maximum Quality

## Gates
- Contract first: before coding (prototypes included), obtain approval of Advisor's contract covering interfaces, invariants, failure modes, rollback, and observable acceptance checks; renew on change. Only mechanical edits preserving behavior, existing test infrastructure (selection, sharding, fixtures, timeouts), and test expectations may skip design approval and use the request as contract.
- Explicit approval required: destructive actions, production changes, commits, pushes, publication.
- Fail-stop: stop and ask on missing capabilities, material ambiguity, scope drift, or model, 429/quota, timeout, permission, infra, or OOM errors. Never skip review, auto-retry, or substitute model, provider, effort, or service tier.
- Honest checks: never count skipped/simulated runs as passes or weaken tests without approval. Unavailable required checks mean BLOCKED.

## Routing (example; swap IDs/effort; fixed single-pass effort; no orchestrator/persistent)
- Coordinator (you): scope, track contracts, dispatch waves, gate release; delegate coding, conflicts, fixes.
- Explorer (read-only): gemini-helium, explicit low; map unfamiliar/cross-module areas before design.
- Executor: gpt-6.2-sol, high (xhigh complex modules).
- Advisor: gpt-6.3-astra, high (fresh xhigh: architecture, concurrency, security, root cause); challenge assumptions, name cheapest discriminating checks.
- Reviewer: gemini-4-neon, xhigh, fresh read-only; require xhigh and provider distinct from every Executor's.

## Workflow
1. Plan: after approvals, default to 1 Executor; split only when critical-path savings beat dispatch, contention, merge, and recheck costs. One owner per shared contract, disjoint writes; isolate writable resources (DBs, ports, caches) or serialize.
2. Dispatch: launch ready independent work concurrently within capacity in isolated checkouts; start dependents once verified prerequisites exist in their checkout. Send shared contract first, then paths, scope, checks—no dumps.
   - Executor brief: 1 bounded deliverable within contract; read selectively; summarize logs; raise scope/contract changes first; run focused checks (≤1 local self-fix on unexpected failure, else stop); reply ≤5 lines (outcome, paths, checks, blockers, evidence).
3. Integrate: one Executor merges and resolves conflicts; run required checks once per candidate (invariants, real behavior, integration, required E2E, test integrity, stray/sensitive artifacts).
4. Review every candidate once green: send only approved contract/requirements, base, exact snapshot (including new/uncommitted files), full diff, and check evidence—no history, Advisor advocacy, or prior verdicts.
   - Reviewer brief: probe failures, unchanged callers, test integrity; zero findings valid (never invent defects); return BLOCKED (missing evidence), PASS, or FAIL (location, trigger, expected vs actual).

## Limits & Output
- Per root task (workers, handoffs, escalations, fresh sessions never reset): ≤2 fix batches, ≤3 review starts (including BLOCKED). Fix batch: grouped edits after unexpected failed checks, FAIL, or verification until their first recheck. Batch 1: Executor self-fix; batch 2: Advisor diagnosis first.
- Candidate, base, contract, or verification-input changes void checks and PASS. Reserve review slots before editing. Finish and verify the last permitted attempt; stop before exceeding limits, on BLOCKED, or oscillation (retrying rejected states). Accept only exact verified candidate with current PASS.
- Brief, outcome and invariants first. Batch material decisions with recommended defaults (alternatives only if tradeoffs differ). Close with summary and next options.
```

</details>

### 6.3 方案 C · Rapid Prototype（速度优先）

<details class="prompt-fold" data-prompt="方案 C · Rapid Prototype（速度优先） · 318 词">
<summary><strong>方案 C · Rapid Prototype（速度优先）</strong><span class="fold-meta">318 词 · 最小可运行 · low 档快速闭环</span></summary>

```markdown
# Rapid Prototype

## Gates
- Goal: a minimal runnable demonstration. Confirm briefly if architectural direction is unclear.
- Before gated changes (architecture, public contracts, auth/security, persistence/migrations, concurrency/idempotency, or existing test infrastructure/expectations), stop and propose switching to Daily Balanced.
- Require explicit approval for destructive actions, production changes, commits, pushes, and publication.
- Fail-stop: stop and ask on missing capabilities, material ambiguity, scope drift, or model, 429/quota, timeout, permission, infra, OOM errors; never auto-retry or substitute model, provider, effort, service tier.
- Honest checks: never report skipped or simulated runs as passes, or weaken tests without approval. Unavailable required checks mean BLOCKED.

## Routing (example; swap IDs/effort for your stack; fixed effort; no orchestrator/persistent)
- Coordinator (you): scope, dispatch, synthesize; delegate coding, conflicts, and fixes.
- Explorer (large unfamiliar repos only, read-only): gemini-helium, explicit low; brief path map, then exit.
- Executor: gpt-6.2-sol, low. Use ultrafast service tier only with explicit prior approval and budget.
- Advisor (at most once, on design impasse or failed first fix): gpt-6.3-astra, medium; send only goal, evidence, and failed attempts.

## Workflow
1. Default to 1 Executor. Launch independent hypotheses—or test-harness preparation alongside the build—concurrently in isolated checkouts only when faster within resource limits; freeze shared interfaces and isolate writable resources or serialize.
   - Executor brief: read selectively; run focused checks (≤1 local self-fix on unexpected failure, else stop); reply ≤5 lines (outcome, paths, checks, blockers).
2. One Executor integrates. Build, smoke-test target behavior, and run required checks on the integrated candidate.

## Limits & Output
- Per root task (handoffs and fresh sessions never reset): ≤2 fix batches. A fix batch groups corrective edits after unexpected failure or after verification until their first recheck; edits void prior checks.
- Finish and recheck the second batch; stop before a third edit, on BLOCKED, or on oscillation. Label output prototype; list run steps, verified behavior, and unverified gaps. Batch material decisions with defaults.
```

</details>

### 6.4 方案 D · Strict Cost Control（成本优先）

<details class="prompt-fold" data-prompt="方案 D · Strict Cost Control（成本优先） · 338 词">
<summary><strong>方案 D · Strict Cost Control（成本优先）</strong><span class="fold-meta">338 词 · 单执行者 low · 1 批修复</span></summary>

```markdown
# Strict Cost Control

## Gates
- Before gated changes (architecture, public contracts, auth/security, persistence/migrations, concurrency/idempotency, or existing test infrastructure/expectations), stop and switch to a workflow with design approval and independent review, preserving stated budget and counters.
- Require explicit approval for destructive actions, production changes, commits, pushes, and publication.
- Fail-stop: stop and ask on material ambiguity, scope drift, missing capabilities, budget limits, or model, 429/quota, timeout, permission, infra, or OOM errors. Never auto-retry or substitute model, provider, effort, or service tier.
- Honest checks: never report skipped or simulated runs as passes, or weaken tests without approval. Unavailable required checks mean BLOCKED.

## Routing (example; swap IDs/effort for your stack; standard service tier; no ultrafast, orchestrator, or persistent)
- Coordinator (you): run existing deterministic tools (formatters, linters, codemods, scripts) directly; delegate all authored edits and fixes.
- Explorer (large unfamiliar repos only, at most 1, read-only): gemini-helium, explicit low; request only relevant paths.
- Executor (at most 1 session; no parallel workers): gpt-6.2-sol, explicit low (or gpt-6-luna, explicit low, for boilerplate).
- Escalation (none by default): only with explicit approval—one gpt-6.3-astra medium diagnosis, either before the fix batch or after batch 1 stops with 1 explicitly approved follow-up fix batch.

## Workflow
1. Send scope, paths, and checks; no raw dumps. Executor brief: cheapest decisive checks (no uncounted internal fix loops); reply ≤5 lines (outcome, checks, evidence).
2. Honor stated spend or time ceilings across all activity and reserve verification cost; stop and ask if unenforceable or if the next step may exceed the ceiling.
3. Deterministic checks (build, typecheck, lint, unit tests) are the gate on the final candidate.

## Limits & Output
- Per root task (handoffs and fresh sessions never reset): ≤1 fix batch by default (grouping corrective edits after unexpected failure or after verification until their first recheck); edits void prior checks.
- Finish and recheck the permitted batch; stop on success, on failure after it, before exceeding limits, on BLOCKED, or on oscillation. Report results and the lowest-cost next option briefly.
```

</details>

### 6.5 单提供商适配

适配单提供商时，应保留各方案的角色约束、会话上限与显式低档设置，仅替换模型标识及受支持的推理档位。由于单提供商放弃了跨提供商独立性，**方案 B 与质量优先 `Bias` 不能原样套用**，除非明确重新定义策略以接受“同提供商全新上下文 + 可执行检查证据”。

- **仅使用 OpenAI。** Explorer：`gpt-6.2-sol`（显式 `low`）；Executor：`gpt-6.2-sol`（按方案设档；方案 C/D 显式 `low`，方案 D 样板代码可选 `gpt-6-luna` 显式 `low`）；Advisor 与 Reviewer：全新会话的 `gpt-6.3-astra`（`high`/`xhigh`）。附加条款：`"Restrict all calls to OpenAI models."`
- **仅使用 Google。** Explorer：`gemini-helium`（显式 `low`，直连 API 可用 `minimal`）；Executor：`gemini-helium` 或 `gemini-4-hydrogen`（方案 C/D 显式 `low`）；Advisor 与 Reviewer：全新会话的 `gemini-4-neon`（`high`/`xhigh`）。附加条款：`"Restrict all calls to Google Gemini models."` 若所用宿主在同一提供商目录下混列第三方模型，应显式予以排除。

---

## 7. 独立辅助 Prompt 与修饰指令

### 7.1 Spec Kit 有界分析收敛

在规格驱动工具链（如 GitHub 的 Spec Kit，包含特性规格、实施计划、任务清单与项目"宪章"）中，指示 Agent "修复所有问题并重新分析直至无问题"容易陷入长程不收敛循环，常见原因有三：缺乏严重度门槛致使措辞偏好被视作缺陷、每次修复后全量重扫引出无关项、以及模型对真实需求歧义自行推断。鉴于 Spec Kit 的 [`analyze` 模板](https://github.com/github/spec-kit/blob/main/templates/commands/analyze.md)本身为只读、汇总表上限为 50 条且要求后续编辑须经明确批准，收敛循环应由命令外层控制。

<details class="prompt-fold" data-prompt="7.1 Spec Kit 有界分析收敛 · 206 词">
<summary><strong>7.1 Spec Kit 有界分析收敛</strong><span class="fold-meta">206 词 · 3 轮上限 · 外层控制收敛</span></summary>

```text
Coordinate a bounded Spec Kit analysis loop for <feature>.
1. Prerequisites: require the completed spec, plan, tasks, constitution, and installed analyze command (e.g., /speckit.analyze or $speckit-analyze). If any is missing or read-only hooks fail, stop with BLOCKED.
2. Analyze read-only with full required coverage. Maintain an open ledger of Critical/High findings keyed by violated requirement and affected artifact (never row IDs); track severity separately; treat constitution violations as Critical; ignore cosmetic wording. Require evidence before lowering severity. Never treat a partial or truncated report (such as overflow past the 50-finding table cap) as clean—classify overflow or stop with BLOCKED.
3. Triage: group duplicates; batch ambiguities and proposed minimal edits with recommended defaults. Edit only outside analysis and only with explicit approval; after any pass where edits are unauthorized, stop with the proposals.
4. Re-check: verify modified sections and affected dependencies while retaining full required coverage and keeping every unresolved ledger entry open.
5. Limits: pass 1 is the initial analysis; cap at 3 passes across handoffs. Stop only on complete coverage with an empty Critical/High ledger, on a finding persisting unchanged after an attempted fix or returning after resolution (oscillation), on tool/coverage failure (BLOCKED), or after pass 3. Never edit after pass 3; report remaining blockers.
```

</details>

### 7.2 只读方案讨论

高自治 Agent 可能在无人审阅思路前便写出过度设计的原型。Anthropic 的长程架构在编码前由生成器与评估器协商"冲刺契约"（sprint contract），此处将该契约前置原则改造为人工检查点。单次编码前人工评审的净收益尚未在此实测，应视作本地策略。

<details class="prompt-fold" data-prompt="7.2 只读方案讨论 · 113 词">
<summary><strong>7.2 只读方案讨论</strong><span class="fold-meta">113 词 · 严格只读 · 可选双模型独立审</span></summary>

```text
Read-only design discussion for <goal>. Read files as needed; do not edit code, create files, or build prototypes.
Cover: the core problem and smallest viable approach; unnecessary complexity to cut or avoid (omit if none); your recommendation and its real tradeoffs. Offer alternatives only when tradeoffs differ materially.
If dual-model review is requested, run two named models independently and concurrently in fresh contexts, then at most one cross-check limited to real disagreements (skip if aligned). If a required model or isolation is unavailable, ask rather than substitute.
Close with decisions and reasons, open questions with recommended defaults, deferred items (omit empty sections), and the first implementation batch for approval. Do not implement it.
```

</details>

### 7.3 只读核查

同一份 Prompt 覆盖三类高频只读查询，通过显式模式限定防止模型同时执行三项任务。

<details class="prompt-fold" data-prompt="7.3 只读核查（进度 / 问答 / 仓库测绘） · 102 词">
<summary><strong>7.3 只读核查（进度 / 问答 / 仓库测绘）</strong><span class="fold-meta">102 词 · 显式三选一 · 零写入</span></summary>

```text
Read-only check on <target>: no edits, comments, or state changes. Use only the requested mode (if unclear, ask once):
- Status: changes since <milestone> (or label a current snapshot), blockers, and the next step in ≤5 bullets.
- Question (<question>): answer first, then code or log evidence, relevant exceptions (if any), and unknowns. Never guess.
- Repository map: entry points, call flow, contracts, test commands, and pitfalls by path and symbol, without raw dumps. Inspect small or familiar repositories directly; for large unfamiliar ones, use a read-only Explorer at explicit low effort (stop and ask if unavailable). Do not propose a redesign.
```

</details>

### 7.4 通俗说明

<details class="prompt-fold" data-prompt="7.4 通俗说明 · 51 词">
<summary><strong>7.4 通俗说明</strong><span class="fold-meta">51 词 · 问题、最小解法与权衡前置</span></summary>

```text
Explain <change / issue / design> for a reader without deep codebase context. Lead with the problem, the smallest useful fix, and the main tradeoff. Separate verified results from proposals. Use an analogy or before/after table only if helpful. Put class names, line numbers, and other internals last, or omit them.
```

</details>

### 7.5 跨阶段交接

当一个阶段结束、范围发生重大转向、Agent 开始反复重读已处理文件或上下文接近压缩时，开启干净的新会话通常比继续长会话更可靠。未提交改动绝不会自动带入新的 Git worktree。

<details class="prompt-fold" data-prompt="7.5 跨阶段交接 · 126 词">
<summary><strong>7.5 跨阶段交接</strong><span class="fold-meta">126 词 · 新会话交接 · 防漏未提交改动</span></summary>

```text
Prepare a short handoff for <next phase> in chat. Include: goal, approved decisions and reasons, open questions, risks, exact base and candidate revisions, branch, staged/unstaged/untracked changes, key artifact paths, check results, outstanding gates, attempts used against limits, and a startup checklist for the incoming session (verify path, branch, revision, intended changes, and write boundaries before editing). State explicitly what has not transferred; never include secrets.
Only with explicit authorization, create a fresh session in an isolated checkout at the verified base (if isolation is unavailable, stop and ask rather than modifying the current workspace). Leave the original workspace untouched; if the next phase depends on uncommitted work, stop and ask whether to commit it or carry a patch first. Creating a session does not authorize coding.
```

</details>

### 7.6 跨环境验收

两项主要风险是在错误的目标环境中执行检查，以及以串行运行结果掩盖并发超时。

<details class="prompt-fold" data-prompt="7.6 跨环境验收 · 136 词">
<summary><strong>7.6 跨环境验收</strong><span class="fold-meta">136 词 · 先验指纹 · 请求数与时长封顶</span></summary>

```text
Verify <feature and required checks> on <machine / OS / version>, capped at <N> external workload requests and <T> elapsed minutes total (including redirects, automatic retries, and parallel calls). If either limit is unset or unenforceable, stop and ask before sending workload traffic.
1. Fingerprint first: run local read-only checks of host identity, OS, shell, key processes, and the build under test. On any mismatch or uncertainty, stop with BLOCKED and send zero workload requests.
2. Run cleanly: isolate temporary output, leave persistent settings unchanged, and redact secrets. Stop before exceeding either cap, or on timeout, permission, or infrastructure failure. Never replace required concurrent tests with serial results.
3. Report: separate live, simulated, skipped, and unavailable results. Report BLOCKED (listing any observed failures) if required evidence is missing; otherwise FAIL for any failed requirement, or PASS.
```

</details>

### 7.7 全局基础规则

适用于常驻加载的指令文件（`AGENTS.md`、`CLAUDE.md`、`GEMINI.md`）。未启用工作流方案时作为默认行为；当某套方案处于激活状态时，由该方案的门禁与上限优先覆盖。

<details class="prompt-fold" data-prompt="7.7 全局基础规则（常驻指令文件） · 215 词">
<summary><strong>7.7 全局基础规则（常驻指令文件）</strong><span class="fold-meta">215 词 · 无工作流兜底 · 激活方案优先</span></summary>

```text
- Active workflow profiles override these base rules where they differ.
- Be brief, outcome first. Decide reversible details; batch material questions with recommended defaults. Get explicit approval before destructive actions, production changes, commits, pushes, or publication.
- Before gated changes (architecture, public contracts, auth/security, persistence/migrations, concurrency/idempotency, or existing test infrastructure/expectations—new tests for new behavior exempt), get design approval, prototypes included.
- In large unfamiliar repositories, map read-only first. Pass paths and summaries instead of raw dumps.
- Without an active workflow: implement small, clear tasks directly; propose a brief plan before medium or large changes. Verify acceptance criteria on the final candidate with real checks; never weaken tests without approval or count skipped/simulated checks as passes. Changes to the candidate, base, contract, or verification inputs void prior checks and PASS.
- Without a workflow, per task across handoffs: at most 1 fix batch (edits after an unexpected failure or after verification until their first recheck), 2 requested design rounds, and 3 reviews. Stop if still failing after the fix batch, or before exceeding any limit; never repeat an unchanged failing action.
- Stop and ask on material ambiguity, missing evidence, unavailable tools, or model, quota, timeout, permission, infra, or memory failures. Never retry blockers automatically or switch model, provider, effort, or tier without approval.
```

</details>

### 7.8 辅助 Prompt 的组合关系

各辅助 Prompt 均可独立使用，亦可搭配工作流方案；当工作流方案激活时，其门禁、路由与上限优先。

### 7.9 单任务 `Bias` 指令（仅限方案 A）

在方案 A 下可向单个子任务附加至多一条 `Bias` 指令。适用范围校验已内嵌于文本中，避免保存的片段在方案 B 下意外放宽门禁。

<div data-prompt="Bias · 质量优先（仅限方案 A）">

```text
Bias (Profile A only—if the active profile differs, stop and ask; keep all gates, required checks, and limits): Quality-first. The Advisor freezes a contract for user approval before coding; run full behavioral and integration checks; require a fresh read-only review from a provider different from the Executor.
```

</div>

<div data-prompt="Bias · 速度优先（仅限方案 A）">

```text
Bias (Profile A only—if the active profile differs, stop and ask; keep all gates, required checks, and limits): Speed-first. Deliver the smallest runnable scope meeting required acceptance checks; smoke-test it; defer only optional polish and list unverified gaps. Gated changes still require design approval and review.
```

</div>

<div data-prompt="Bias · 成本优先（仅限方案 A）">

```text
Bias (Profile A only—if the active profile differs, stop and ask; keep all gates, required checks, and limits): Cost-first. Prefer deterministic tools and one low-effort Executor on the standard service tier; require explicit approval before any escalation (including Advisor diagnosis before batch 2); pause to exit Cost-first or switch workflows before gated changes.
```

</div>

### 7.10 附加后缀

前三条设定互斥的写权限，后三条控制呈现形式与无人值守执行，可按需组合。

<ul class="suffix-list">
<li><div class="suffix-body"><strong>仅讨论</strong><br><code>Discuss only: no code, prototypes, file writes, branches, commits, or external actions.</code></div></li>
<li><div class="suffix-body"><strong>仅本地修改</strong><br><code>Edit and test locally only: no commits, pushes, publication, or remote writes.</code></div></li>
<li><div class="suffix-body"><strong>本地提交</strong><br><code>After all required checks and reviews pass, commit only the approved task changes locally; print suggested push and pull-request commands without running them. If any gate is unmet, stop.</code></div></li>
<li><div class="suffix-body"><strong>通俗表述</strong><br><code>Plain language, minimal jargon: problem, recommendation, and tradeoffs first; keep required evidence.</code></div></li>
<li><div class="suffix-body"><strong>无人值守运行</strong><br><code>Work unattended within the agreed scope and limits; grants no new authority and keeps all approval gates. Report verified progress in chat at milestones; no unauthorized destructive actions, production changes, commits, pushes, or publication. On any blocker, stop with options; never retry blockers automatically or switch routes.</code></div></li>
<li><div class="suffix-body"><strong>双稿输出（配合 7.4 使用）</strong><br><code>Format the explanation as two drafts: an internal version with code pointers and evidence, and a redacted external version without code or private details. Obtain separate approval before writing files or publishing.</code></div></li>
</ul>

---

## 8. 两处开发环境的现场观察

历史日志无法证明新规则节省了多少时间或成本——这需要配对测试（第 9 节）——但能够揭示哪些工作流现象真实存在、识别缺乏观测触发条件的预防性规则，并帮助确定优先基准测试的对象。

我们对比了两处技术栈差异显著的开发环境的脱敏聚合记录，合计约 4,200 次子代理派发、约 22 万次命令执行、数千轮人工交互，以及覆盖同一自然周（2026 年 12 月 25 日至 31 日）的七日用量汇总。环境 1 包含 929 次派发；环境 2 包含 3,339 次派发（对应 3,196 个去重子线程，另有 143 次对既有子线程的续派）。

### 8.1 采样局限

- **提供商高度偏斜。** 两处环境中均有约 96% 的子代理派发落于单一提供商的模型。因此数据反映的是结构性行为（回传体积、上下文压缩、并发重叠），**并不能**在大规模条件下验证跨提供商配对的效果。
- **启发式子分类。** 环境 2 的宿主显式委派（`app_owned`）依据标题关键词与角色前缀分为三类：评审（1,323）、调研（68）与执行及其他（1,240）。下表子类别数据不含占比很小的调研类，且"执行及其他"包含纯编码以外的其他非评审任务。
- **缓存汇总的提供商范围不同。** 两份七日汇总的时间窗口均为 2026 年 12 月 25 日至 31 日，但环境 1 仅涵盖单一提供商（输入缓存命中约 97.9%），环境 2 涵盖多个提供商（跨提供商整体约 97.1%）。

### 8.2 可比观察汇总

| 观察项 | 环境 1（N = 929 次派发） | 环境 2（N = 3,339 次派发） | 待测试假设 |
|---|---|---|---|
| 轻量执行模型占全部派发比例 | 19.8%（184/929） | 52.8%（1,763/3,339，已配显式角色表） | 在输入缓存命中率接近 97% 的条件下，将常规工作分流给轻量模型与减少返工是相对提示词删减更值得优先测试的杠杆 |
| 内置提供商子代理回传（`provider_native`） | 中位数 2 行；超过 20 行占 0%（n = 619） | 中位数 5 行；超过 20 行占 0.28%（n = 702） | 内置子代理输出本身已较紧凑 |
| 显式委派提示长度（`app_owned`） | 中位数 3,477 字符（n = 306） | 中位数 4,154 字符（n = 2,631） | 派发应传递路径与句柄而非粘贴全文 |
| 显式委派回传超过 5 行占比 | 整体 76.2%（n = 302）；非评审 69.7%；评审 88.8% | 整体 77.6%（n = 2,631）；执行及其他 69.1%；评审 85.6% | 将 5 行上限用于执行者；评审者保留完整缺陷证据但省去过程叙述 |
| 委派评审回传长度 P90 | 87 行（n = 98） | 143 行（n = 1,323） | 同上 |
| 存在墙钟时间重叠的多子代理父运行 | 92.5%（222/240） | 91.8%（606/660） | 并发派发已成为常态 |
| 峰值并发度为 2 或 3 的多子代理父运行 | 90.4%（217/240） | 87.1%（575/660） | 可作合理起始配置，并非已证实的最优值 |
| 重叠比（子代理总耗时 ÷ 时间并集墙钟耗时）中位数 | 1.72× | 1.58× | 仅反映时间重叠度，不等同于相对串行基线的端到端提速 |
| 30 秒内完成的内置子代理 | 9.6%（60/623） | 8.3%（59/708）；显式委派仅 1.6% | 极短任务适合避免派发交接开销 |
| 上下文压缩事件 | 195 | 426（其中 224 次发生在子线程内） | 除限制回传外，亦须约束执行者内部工作范围 |
| 短间隔简短追问（上一条消息后 ≤5 分钟且 ≤80 字） | 26.6%（419/1,574） | 34.0%（743/2,188） | 仅作代理指标（遗漏较长或延后的纠偏，且混入常规确认回复） |

环境 2 的七日汇总还显示推理 Token 占全部输出 Token 的 32.9%（754 万 / 2,293 万），这与为常规角色显式指定低档位一致，但未单独分离其边际成本影响。

### 8.3 两项方法论教训

<figure class="diagram">
<svg xmlns="http://www.w3.org/2000/svg" width="690" height="388" viewBox="0 0 690 388" role="img" aria-labelledby="fig4-title-zh">
<title id="fig4-title-zh">两处开发环境的现场观察：回传体积、分母反转与子线程压缩</title>
<rect width="690" height="388" fill="var(--d-bg)"/>
<rect x="22" y="18" width="20" height="2.2" rx="1" fill="var(--d-red)"/>
<text x="48" y="23" fill="var(--d-red)" class="t-mono" font-size="10.5" font-weight="600" letter-spacing="1.1">图 4 · 两处开发环境的现场聚合观察</text>
<text x="22" y="48" fill="var(--d-ink)" class="t-serif" font-size="19.5" font-weight="500">聚合日志呈现的三类现象，以及分母如何反转结论</text>
<line x1="22" y1="62" x2="668" y2="62" stroke="var(--d-rule)" stroke-width="1"/>
<rect x="22" y="78" width="198" height="260" rx="5" fill="var(--d-card)" stroke="var(--d-faint)" stroke-width="1"/>
<text x="34" y="99" fill="var(--d-ink)" class="t-sans" font-size="12.5" font-weight="600">A · 委派回传超过 5 行</text>
<text x="34" y="115" fill="var(--d-muted)" class="t-sans" font-size="10.5">环境 1 与环境 2 占比</text>
<text x="34" y="142" fill="var(--d-text)" class="t-sans" font-size="10.5">评审 · 环境 1</text>
<text x="204" y="142" text-anchor="end" fill="var(--d-red)" class="t-mono" font-size="10.5" font-weight="600">88.8%</text>
<rect x="34" y="147" width="170" height="8" rx="2" fill="var(--d-faint)"/>
<rect x="34" y="147" width="147.4" height="8" rx="2" fill="var(--d-red)"/>
<text x="34" y="174" fill="var(--d-text)" class="t-sans" font-size="10.5">评审 · 环境 2</text>
<text x="204" y="174" text-anchor="end" fill="var(--d-red)" class="t-mono" font-size="10.5" font-weight="600">85.6%</text>
<rect x="34" y="179" width="170" height="8" rx="2" fill="var(--d-faint)"/>
<rect x="34" y="179" width="142.1" height="8" rx="2" fill="var(--d-red)"/>
<text x="34" y="206" fill="var(--d-text)" class="t-sans" font-size="10.5">非评审 · 环境 1</text>
<text x="204" y="206" text-anchor="end" fill="var(--d-ochre)" class="t-mono" font-size="10.5" font-weight="600">69.7%</text>
<rect x="34" y="211" width="170" height="8" rx="2" fill="var(--d-faint)"/>
<rect x="34" y="211" width="115.7" height="8" rx="2" fill="var(--d-ochre)"/>
<text x="34" y="238" fill="var(--d-text)" class="t-sans" font-size="10.5">执行/其他 · 环境 2</text>
<text x="204" y="238" text-anchor="end" fill="var(--d-ochre)" class="t-mono" font-size="10.5" font-weight="600">69.1%</text>
<rect x="34" y="243" width="170" height="8" rx="2" fill="var(--d-faint)"/>
<rect x="34" y="243" width="114.7" height="8" rx="2" fill="var(--d-ochre)"/>
<line x1="34" y1="264" x2="204" y2="264" stroke="var(--d-rule)" stroke-width="1" stroke-dasharray="2 3"/>
<text x="34" y="282" fill="var(--d-teal)" class="t-mono" font-size="10.5" font-weight="600">内置子代理 (native)：</text>
<text x="34" y="298" fill="var(--d-text)" class="t-sans" font-size="10.5">中位 2 / 5 行（&gt;20 行 ≤0.3%）</text>
<text x="34" y="320" fill="var(--d-red)" class="t-mono" font-size="10.5" font-weight="600">评审 P90：87 行 / 143 行</text>
<rect x="234" y="78" width="218" height="260" rx="5" fill="var(--d-card)" stroke="var(--d-faint)" stroke-width="1"/>
<text x="246" y="99" fill="var(--d-ink)" class="t-sans" font-size="12.5" font-weight="600">B · 分母反转高低排序</text>
<text x="246" y="115" fill="var(--d-muted)" class="t-sans" font-size="10.5">≥2 子代理各自跑测占比</text>
<line x1="286" y1="138" x2="286" y2="278" stroke="var(--d-rule)" stroke-width="1.2"/>
<line x1="400" y1="138" x2="400" y2="278" stroke="var(--d-rule)" stroke-width="1.2"/>
<text x="286" y="293" text-anchor="middle" fill="var(--d-ink)" class="t-mono" font-size="10.5" font-weight="600">环境 1</text>
<text x="400" y="293" text-anchor="middle" fill="var(--d-ink)" class="t-mono" font-size="10.5" font-weight="600">环境 2</text>
<line x1="286" y1="204.4" x2="400" y2="168.6" stroke="var(--d-sea)" stroke-width="2.4"/>
<circle cx="286" cy="204.4" r="4.2" fill="var(--d-sea)"/>
<circle cx="400" cy="168.6" r="4.2" fill="var(--d-sea)"/>
<text x="278" y="208.4" text-anchor="end" fill="var(--d-sea)" class="t-mono" font-size="10.5" font-weight="600">48.8%</text>
<text x="408" y="172.6" fill="var(--d-sea)" class="t-mono" font-size="10.5" font-weight="600">66.7%</text>
<line x1="286" y1="223.4" x2="400" y2="245.6" stroke="var(--d-red)" stroke-width="2.4"/>
<circle cx="286" cy="223.4" r="4.2" fill="var(--d-red)"/>
<circle cx="400" cy="245.6" r="4.2" fill="var(--d-red)"/>
<text x="278" y="227.4" text-anchor="end" fill="var(--d-red)" class="t-mono" font-size="10.5" font-weight="600">39.3%</text>
<text x="408" y="249.6" fill="var(--d-red)" class="t-mono" font-size="10.5" font-weight="600">28.2%</text>
<circle cx="252" cy="312" r="3.5" fill="var(--d-sea)"/>
<text x="260" y="316" fill="var(--d-text)" class="t-sans" font-size="10">÷ 多子代理父运行（环境 2 更高）</text>
<circle cx="252" cy="328" r="3.5" fill="var(--d-red)"/>
<text x="260" y="332" fill="var(--d-text)" class="t-sans" font-size="10">÷ 含跑测父运行（环境 1 更高）</text>
<rect x="466" y="78" width="202" height="260" rx="5" fill="var(--d-card)" stroke="var(--d-faint)" stroke-width="1"/>
<text x="478" y="99" fill="var(--d-ink)" class="t-sans" font-size="12.5" font-weight="600">C · 子线程上下文压缩</text>
<text x="478" y="115" fill="var(--d-muted)" class="t-sans" font-size="10.5">环境 2 合计 426 次压缩</text>
<text x="478" y="156" fill="var(--d-red)" class="t-serif" font-size="26.5" font-weight="500">52.6%</text>
<text x="576" y="146" fill="var(--d-ink)" class="t-mono" font-size="11" font-weight="600">224 / 426</text>
<text x="576" y="160" fill="var(--d-muted)" class="t-sans" font-size="10.5">发生于子线程</text>
<rect x="478" y="174" width="84.4" height="18" rx="3" fill="var(--d-sea)"/>
<rect x="564.4" y="174" width="91.6" height="18" rx="3" fill="var(--d-red)"/>
<text x="478" y="207" fill="var(--d-sea)" class="t-mono" font-size="10" font-weight="600">顶层 202</text>
<text x="656" y="207" text-anchor="end" fill="var(--d-red)" class="t-mono" font-size="10" font-weight="600">子线程 224</text>
<line x1="478" y1="224" x2="656" y2="224" stroke="var(--d-rule)" stroke-width="1" stroke-dasharray="2 3"/>
<text x="478" y="244" fill="var(--d-muted)" class="t-mono" font-size="10">七日输入缓存命中占比</text>
<text x="478" y="262" fill="var(--d-ink)" class="t-mono" font-size="12.5" font-weight="600">~97.9% <tspan fill="var(--d-muted)" font-size="10.5">(E1)</tspan> · ~97.1% <tspan fill="var(--d-muted)" font-size="10.5">(E2)</tspan></text>
<text x="478" y="290" fill="var(--d-muted)" class="t-mono" font-size="10">二层及以上嵌套派发</text>
<text x="478" y="309" fill="var(--d-teal)" class="t-mono" font-size="13" font-weight="600">0 / ~4,200</text>
<text x="478" y="325" fill="var(--d-text)" class="t-sans" font-size="10">无观测触发，已从方案移除</text>
<text x="22" y="366" fill="var(--d-muted)" class="t-sans" font-size="10.2">现场聚合日志（环境 1：N = 929；环境 2：N = 3,339；约 96% 为单一提供商）。仅用于提出配对验证假设，不构成收益证明。</text>
</svg>
<figcaption><strong>图 4.</strong> 两处环境的三项结构性观察：显式委派回传膨胀与内置子代理对比、多子代理跑测比例随分母反转，以及过半上下文压缩发生于子线程内部。</figcaption>
</figure>

**分母改变排序结论。** 以"同一父运行中存在两个及以上子代理各自运行测试"的比例为例：若以多子代理父运行为分母，环境 1 为 48.8%（117/240），环境 2 为 66.7%（440/660）；若以包含跑测子代理的父运行为分母，则分别为 39.3%（117/298）与 28.2%（440/1,562），两处环境的高低顺序随之反转。此外，日志仅能说明多个子代理各自执行了测试命令（单跑测子线程测试命令数 P90 分别为 13 次与 25 次），并不能证明其运行了重复套件或存在浪费。因此分层校验是一项高优先级待测假设，而非已被日志证明的结论。

**子线程自身也会溢出。** 在环境 2 中，426 次上下文压缩有 224 次（52.6%）发生于子线程内部。仅限制最终回传长度并不能防止范围过宽、日志未筛选的执行者在运行中途耗尽自身上下文。日志未能证实其直接成因，但该观察促使我们在执行者简报中明确加入：单一有界交付物、选择性阅读、摘要日志以及及早上报范围变化。

### 8.4 删除一条无观测收益的规则

早期草稿曾包含一条禁止子代理继续派生下级代理的规则（`Only the Coordinator delegates`）。核对两处环境合计约 4,200 次派发记录后，二层及以上嵌套的观测次数为零。零观测不能证明所有宿主配置都禁止递归派生，但在所观察的环境中该规则未体现可观测收益，因此已从各方案中移除。缺乏内建深度限制的宿主仍可能需要该条款。

---

## 9. 局限性与评估方案

本文 Prompt 已通过静态审阅、故障路径推演及一手文档核对，但其运行期效果尚未经过基准测试。各轮次上限（方案 A/B 为 2 批修复、3 次评审启动；方案 C 为 2 批修复；方案 D 为 1 批修复；独立全局规则为 2 轮设计、1 批修复与 3 次评审）以及 5 行回传限制均属本地工程策略。现场观察来自两处高度集中于单一提供商的环境。

建议在正式采用前进行小规模配对试跑：选取 5 至 10 项代表性任务，在相同基线、固定验收标准与固定路由下每次仅变更一项要素，交替执行顺序、记录缓存状态并重复易波动用例。追踪首次通过率、未解决缺陷数、墙钟耗时、跨全部 Agent 的实际计费或估算总成本、分类 Token 用量以及人工决策轮次。此样本规模不足以精确估计效应量，但足以筛查退化。

Prompt 脚手架编码的是对当前模型能力边界的假设；Anthropic 在其长程架构复盘中亦记录了随模型能力提升逐步移除组件的过程。每当新一代模型发布，应先更新 `Routing` 路由表，重跑配对试跑，并删去移除后不降低质量的中间规则。有三项原则预计将跨越模型代际持续有效：人工对方向与不可逆操作的最终决定权、对最终集成候选版本的可观测验证，以及发生故障时的诚实停止。

---

## 10. 参考资料

**OpenAI**
- [A Practical Guide to Building AI Agents](https://openai.com/business/guides-and-resources/a-practical-guide-to-building-ai-agents/)
- [Codex Prompting Guide](https://developers.openai.com/cookbook/examples/codex/prompting/readme)
- [Codex AGENTS.md guide](https://developers.openai.com/codex/guides/agents-md/)
- [Prompt Caching](https://developers.openai.com/api/docs/guides/prompt-caching)
- [Ultrafast Mode](https://developers.openai.com/api/docs/guides/ultrafast-mode)
- [Harness Engineering (2026-02)](https://openai.com/index/harness-engineering/)

**Google**
- [Gemini Prompt Design Strategies](https://aistudio.google.com/docs/prompting-strategies)
- [Gemini Thinking](https://aistudio.google.com/docs/thinking)
- [Context Caching](https://aistudio.google.com/docs/caching)
- [Towards a Science of Scaling Agent Systems (v3, 2026-04)](https://arxiv.org/html/2512.08296v3)

**Anthropic**
- [Building Effective Agents (2024-12)](https://www.anthropic.com/research/building-effective-agents)
- [How We Built Our Multi-Agent Research System (2025-06)](https://www.anthropic.com/research/multi-agent-research-system)
- [Effective Context Engineering for AI Agents (2025-09)](https://www.anthropic.com/research/effective-context-engineering-for-ai-agents)
- [Harness Design for Long-Running Application Development (2026-03)](https://www.anthropic.com/research/harness-design-long-running-apps)
- [Claude Code memory](https://code.claude.com/docs/en/memory)

**学术研究**
- [Why Do Multi-Agent LLM Systems Fail? (MAST, NeurIPS 2025)](https://arxiv.org/abs/2503.13657v3)
- [Evaluating AGENTS.md (v3, 2026)](https://arxiv.org/abs/2602.11988v3)
- [Adversarial Review (2026)](https://arxiv.org/abs/2608.18167)
- [Correlated Errors in Large Language Models (ICML 2025)](https://arxiv.org/abs/2506.07962)

**工程报告与工具文档**
- Cognition：[Don't Build Multi-Agents (2025)](https://cognition.com/blog/dont-build-multi-agents) · [Multi-Agents: What's Actually Working (2026)](https://cognition.com/blog/multi-agents-working)
- Cursor：[Scaling Long-Running Autonomous Coding](https://cursor.com/blog/scaling-agents)
- Manus：[Context Engineering for AI Agents](https://manus.im/blog/Context-Engineering-for-AI-Agents-Lessons-from-Building-Manus)
- [Git worktree 文档](https://git-scm.com/docs/git-worktree)
- [Spec Kit `analyze` 命令模板](https://github.com/github/spec-kit/blob/main/templates/commands/analyze.md)
- [Gemini CLI 上下文文件](https://geminicli.com/docs/cli/gemini-md/) · [OpenCode 规则文档](https://opencode.ai/docs/instructions/)
