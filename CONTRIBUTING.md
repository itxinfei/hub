# 贡献指南

欢迎参与 **hub** 的开发。本文件说明提交改动前需要知道的约定。

## 项目现状

hub 是心飞（itxinfei）系列开源项目之一，主分支为 `master`。本仓库许可证为 **Apache-2.0**（见 [LICENSE](LICENSE)）。

## 环境准备

| 项 | 说明 |
| --- | --- |
| JDK | 以仓库 pom.xml / README 为准 |
| 构建 | Maven 多模块工程，在含 `pom.xml` 的模块目录执行构建 |
| 模块 | 多模块 / 多端结构，见各子目录 `pom.xml` 与 README |
| 中间件 | 以各模块 `application*.yml` / 配置中心中的实际配置为准 |

> 具体版本、端口与中间件清单以仓库内 `pom.xml`、README 与配置文件为唯一真源；本地开发前请先阅读 README 的快速开始。

## 提交流程

1. Fork 仓库，基于 `master` 创建特性分支，命名如 `feat/xxx`、`fix/xxx`。**主分支统一为 `master`，不要使用 `main`。**
2. 提交信息使用 Conventional Commits：`type(scope): 中文简述`，`type` 取 `feat` / `fix` / `refactor` / `docs` / `test` / `chore`。
3. 一个 PR 只做一件事，不混入全仓格式化、依赖升级或无关重命名。
4. 提交前在相关模块通过本地编译：

```bash
mvn -q -DskipTests clean package
```

只跑与本次改动相关的模块即可，结果必须全绿；验证失败时修复后新建一笔提交，不要改写已推送的提交。

## 代码约束要点

- 包根与命名以仓库现有结构为准，新增类放入对应模块的既有包结构，不恢复旧代号。
- Controller 不写业务逻辑，Service 不拼 HTTP 响应；入参用 DTO、出参用 VO，不裸返回实体。
- 涉及资金、订单、调度、权限等关键链路的改动，需说明影响面与幂等 / 事务处理。
- 不提交 `.env`、密钥、口令、证书、`target/`、`node_modules/`、日志与本地缓存。

## 行为与安全

参与讨论与评审请遵守 `CODE_OF_CONDUCT.md`。发现安全漏洞**不要公开提 Issue**，按 `SECURITY.md` 的渠道私下报告。

## 许可证

提交到本仓库的代码默认按 [LICENSE](LICENSE) 授权；提交即表示你同意以该协议贡献。
