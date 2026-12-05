# 随身记账（Pocket Ledger）

一款面向个人日常使用的轻量离线多钱包记账工具。

因为苦于许多记账软件的付费功能和难以个性化使用等问题，所以依旧 vibe coding 重复造轮子。

## 为什么做

假如以某一张储蓄卡的收入支出为基准来记账，那么每次食堂刷卡的时候，总苦恼于记账到底是，记录每日三餐的消费的明细，还是记录从一张储蓄卡打钱到饭卡这一流程的流水。

一：如果记录三餐的明细，那么每次从储蓄卡打款饭卡这一过程的数据是不准确的。经常会出现，饭卡里面明明剩了钱，却没有办法记录到储蓄卡的总流水里面，很多时候算账的时候会忘记掉饭卡里面是有钱存留的，实际上也懒得查饭卡的实际金额，或者不只是饭卡，可能是电话卡多充留在里面的钱，也可能是某些不常用的储蓄卡，经常会出现查账的时候“原来这张卡里面还有钱啊！”的情况。

二：如果记录打款这一流程，那么每次三餐的明细数据是缺漏的，假如每周都打固定的金额进饭卡里面，那么就只有固定金额消耗的快慢这一数据，并不能量化到每一天的每一餐。

最后发现，原来只要多设一个记账钱包并且钱包数据互转就可以解决了……打开自己常用的记账软件一看，付费。搜索其他记账软件后，发现怎么哪都要付费，要么就是功能不太好用，遂 Vibe Coding 。

## 软件特色

APP 图标是直接让Gemini扣的 [クドリャフカ](https://bangumi.tv/character/361) 应当是本软件特色（并不）

功能与市面上大多记账功能大差不差，只是对本人记账需要的个性化功能添加与修改。

尽可能地简洁，便捷，不乱加七七八八的东西，以记录数据和视图直观为主要核心。

完全离线，数据仅存本地

解决了如上的“为什么做”

## 功能展示

<table>
  <tr>
    <td align="center" width="33%">
      <img src="docs/screenshots/01-home.png" alt="首页总览" width="220" /><br />
      <strong>首页总览</strong><br />
      <sub>快捷分类入口、多钱包实时余额与近期流水</sub>
    </td>
    <td align="center" width="33%">
      <img src="docs/screenshots/02-record.png" alt="快速记账" width="220" /><br />
      <strong>快速记账</strong><br />
      <sub>支出/收入/互转、二级分类与数字键盘</sub>
    </td>
    <td align="center" width="33%">
      <img src="docs/screenshots/03-ledger.png" alt="账单明细" width="220" /><br />
      <strong>账单明细</strong><br />
      <sub>按钱包、分类、日期区间筛选与关键词搜索</sub>
    </td>
  </tr>
  <tr>
    <td align="center">
      <img src="docs/screenshots/04-stats.png" alt="统计分析" width="220" /><br />
      <strong>统计分析</strong><br />
      <sub>收支趋势柱状图与分类占比环形图</sub>
    </td>
    <td align="center">
      <img src="docs/screenshots/05-transfer.png" alt="钱包互转" width="220" /><br />
      <strong>钱包互转</strong><br />
      <sub>多钱包资金划转，不重复计入收支统计</sub>
    </td>
</table>

## 技术栈

- React 19 + TypeScript + Vite 8
- Tailwind CSS v4 + Lucide Icons
- Capacitor（Android 原生打包 + Filesystem / Share 插件）
- 纯 SVG 图表（零外部图表库依赖）

## 开源协议

MIT License
