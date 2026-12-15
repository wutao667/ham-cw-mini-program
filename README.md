# CW随手练

一款面向业余无线电爱好者的 CW（莫尔斯码）学习与听写微信小程序。从辨认单个字符开始，逐步练习字符组、呼号和通联短句。

当前版本为 **1.4.7**，小程序「关于」页标注的更新日期为 **2026-12-15**。

## 功能

- **字母学习**：可点播 A–Z、0–9 和 `. , ? / =`。英文字母配有 SVG 码形图和音节助记。
- **字母听写**：从上述 41 个字符中随机出题，支持重播、快捷输入和核对。用快捷键答对后自动进入下一题。
- **Koch 训练**：从两个字符开始，每课加入一个，40 课覆盖 41 个字符。
- **单词与通联听写**：支持 2–8 字母的定长单词、模拟呼号、短语、句子及混合训练，内置 320 种通联模板、16 类场景和 3 档难度。

## Koch 训练

第 1 课练习 `K、M`，第 2 课加入 `U`。可以拖动滑块或点击 `−`、`+` 选课，小程序会记住上次选择。快捷键按本课字符范围启用。

每轮连续播报 **5 组，每组 5 个字符**。使用快捷键按顺序输入，可用「←」回删。填满 25 个字符后提交，页面会逐位核对并标红错字。播放中可暂停，重播会从本轮开头开始并保留输入。

## 播放设置与成绩

- **字符速度**为 5–60 WPM，提供 5、10、15、20、25、30 WPM 快捷键。**音调频率**为 400–900 Hz。
- **有效速度**只用于 Koch 训练，范围是 5 WPM 到当前字符速度。降低有效速度会按 Farnsworth 时序拉长字符间隔与组间隔，点划节奏保持原速。两种速度相等时，使用标准 `1:3:3:7` 时值。设置页可查看时值并试听。时序参考 [ARRL Farnsworth 规范](https://www.arrl.org/files/file/Technology/x9004008.pdf)。
- 在字母听写、Koch 训练和单词听写页面，点击速度文字即可打开播放设置。返回后会刷新显示。
- 字母听写和 Koch 训练都可手动记录成绩，数据保存在小程序本地。历史页可查看正确率趋势，副轴分别显示平均时间和 Koch 课次。每条记录可单独设置是否计入曲线。

## 通联训练

在“单词听写”中选择单词、呼号、短语、句子或混合类型。单词保留字母数选择；其他类型可选择入门、进阶、挑战，短语与句子还可按场景练习。

场景包含呼叫应答、信号报告、姓名呼号、台址网格、设备功率、天线架设、天气温度、传播干扰、慢发重发、竞赛交换、户外低功率、频率约定、日志确认、结束通联、日常交流和操作练习。每个场景有 10 种短语及 10 种句子模板。模板随机填入呼号、姓名、QTH、网格、RST、设备、功率、时间及频率等参数，同一题中重复的字段保持一致。

支持多行抄收、停止/重播，揭晓后显示答案和缩写提示。核对时忽略大小写、首尾空白及重复空格，保留词间边界和标点。呼号含 `/P`、`/M` 等后缀时需完整填写；标点 `/ ? . , = + -` 均会实际播发。题目使用的是模拟通联资料，生成的呼号可能与真实电台相同。

生成器会降低近期模板的重复概率。呼号地区、QTH、网格和 CQ 分区使用配套资料，信号报告与描述、波段与频率、天气与温度、设备与功率等参数按合理范围生成。没有联网生成或上传训练输入。

模板为自行编写的练习内容，用语参考 [SKCC 初学者通联资料](https://www.skccgroup.com/member_services/beginners_corner/)、[CWops 缩写表](https://cwops.org/wp-content/uploads/2023/09/CW-Abbreviations.pdf)；字符和标点时值参考 [ITU-R M.1677-1](https://www.itu.int/dms_pubrec/itu-r/rec/m/r-rec-m.1677-1-200910-i!!pdf-e.pdf)。

开发验证：运行 `node scripts/test-qso-generator.js`、`node scripts/test-cw-audio.js` 和 `node scripts/test-word-page.js`。这些脚本不会打入小程序包。

## 界面截图

以下为早期版本截图，供参考。

| 主页 | 字母学习 |
| --- | --- |
| <img src="https://raw.githubusercontent.com/wutao667/ham-cw-mini-program/5637374d0b88b2df1087c6978c671c2a181c970f/docs/screenshots/home.png" width="280" alt="CW随手练主页"> | <img src="https://raw.githubusercontent.com/wutao667/ham-cw-mini-program/5637374d0b88b2df1087c6978c671c2a181c970f/docs/screenshots/letter-learning.png" width="280" alt="字母学习页面"> |

| 字母听写 | 单词听写 |
| --- | --- |
| <img src="https://raw.githubusercontent.com/wutao667/ham-cw-mini-program/5637374d0b88b2df1087c6978c671c2a181c970f/docs/screenshots/letter-copy.png" width="280" alt="字母听写页面"> | <img src="https://raw.githubusercontent.com/wutao667/ham-cw-mini-program/5637374d0b88b2df1087c6978c671c2a181c970f/docs/screenshots/word-copy.png" width="280" alt="单词听写页面"> |

## 本地运行

1. 使用微信开发者工具导入本项目目录。
2. 根据需要在 `project.config.json` 中配置自己的小程序 AppID。
3. 点击微信开发者工具中的“编译”即可预览。

## 作者

- **BA4VWS**
- 使用咨询与反馈可通过小程序「关于」页的「联系客服」入口提交。
