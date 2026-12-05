import type {
  Category,
  CategoryGroup,
  LedgerData,
  Transaction,
  Wallet,
  WalletGroup,
} from '../types/ledger'

export const DEFAULT_WALLET_GROUPS: WalletGroup[] = [
  { id: 'wg-bank', name: '银行账户', sortOrder: 0 },
  { id: 'wg-card', name: '日常卡券', sortOrder: 1 },
  { id: 'wg-pay', name: '移动支付', sortOrder: 2 },
  { id: 'wg-other', name: '其他', sortOrder: 3 },
]

export const DEFAULT_WALLETS: Wallet[] = [
  {
    id: 'w-bank',
    name: '银行卡',
    initialBalance: 0,
    icon: 'Landmark',
    color: '#6366F1',
    sortOrder: 0,
    groupId: 'wg-bank',
  },
  {
    id: 'w-meal',
    name: '饭卡',
    initialBalance: 0,
    icon: 'Utensils',
    color: '#F59E0B',
    sortOrder: 1,
    groupId: 'wg-card',
  },
  {
    id: 'w-wechat',
    name: '微信',
    initialBalance: 0,
    icon: 'MessageCircle',
    color: '#22C55E',
    sortOrder: 2,
    groupId: 'wg-pay',
  },
  {
    id: 'w-alipay',
    name: '支付宝',
    initialBalance: 0,
    icon: 'Wallet',
    color: '#3B82F6',
    sortOrder: 3,
    groupId: 'wg-pay',
  },
]

export const DEFAULT_GROUPS: CategoryGroup[] = [

  { id: 'g-daily', name: '日常开销', type: 'expense', sortOrder: 0 },
  { id: 'g-digital', name: '数字服务', type: 'expense', sortOrder: 1 },
  { id: 'g-home', name: '居家缴费', type: 'expense', sortOrder: 2 },
  { id: 'g-other', name: '其他', type: 'expense', sortOrder: 3 },

  { id: 'g-work', name: '工作收入', type: 'income', sortOrder: 0 },
  { id: 'g-other-in', name: '其他收入', type: 'income', sortOrder: 1 },
]

export const DEFAULT_EXPENSE_CATEGORIES: Category[] = [

  { id: 'c-api', name: 'API购买', type: 'expense', icon: 'Server', color: '#8B5CF6', sortOrder: 0, groupId: 'g-digital' },
  { id: 'c-life', name: '生活', type: 'expense', icon: 'ShoppingBag', color: '#F97316', sortOrder: 1, groupId: 'g-daily' },
  { id: 'c-sub', name: '订阅', type: 'expense', icon: 'Repeat', color: '#0EA5E9', sortOrder: 2, groupId: 'g-digital' },
  { id: 'c-water', name: '水费', type: 'expense', icon: 'Droplet', color: '#06B6D4', sortOrder: 3, groupId: 'g-home' },
  { id: 'c-power', name: '电费', type: 'expense', icon: 'Zap', color: '#EAB308', sortOrder: 4, groupId: 'g-home' },
  { id: 'c-tax', name: '税费', type: 'expense', icon: 'Receipt', color: '#64748B', sortOrder: 5, groupId: 'g-other' },
  { id: 'c-food', name: '餐饮', type: 'expense', icon: 'Utensils', color: '#F43F5E', sortOrder: 6, groupId: 'g-daily' },
  { id: 'c-traffic', name: '交通', type: 'expense', icon: 'Bus', color: '#14B8A6', sortOrder: 7, groupId: 'g-daily' },
  { id: 'c-rent', name: '房租', type: 'expense', icon: 'House', color: '#8B5CF6', sortOrder: 8, groupId: 'g-home' },
  { id: 'c-medical', name: '医疗', type: 'expense', icon: 'Heart', color: '#F43F5E', sortOrder: 9, groupId: 'g-other' },
  { id: 'c-study', name: '学习', type: 'expense', icon: 'GraduationCap', color: '#0EA5E9', sortOrder: 10, groupId: 'g-other' },
  { id: 'c-fun', name: '娱乐', type: 'expense', icon: 'Gamepad2', color: '#EC4899', sortOrder: 11, groupId: 'g-daily' },

  { id: 'c-api-claude', name: 'Claude', type: 'expense', icon: 'Sparkles', color: '#8B5CF6', sortOrder: 20, parentId: 'c-api' },
  { id: 'c-api-openai', name: 'OpenAI', type: 'expense', icon: 'CloudCog', color: '#10B981', sortOrder: 21, parentId: 'c-api' },
  { id: 'c-api-other', name: '其他 API', type: 'expense', icon: 'Server', color: '#64748B', sortOrder: 22, parentId: 'c-api' },

  { id: 'c-food-break', name: '早餐', type: 'expense', icon: 'Coffee', color: '#F59E0B', sortOrder: 23, parentId: 'c-food' },
  { id: 'c-food-lunch', name: '午餐', type: 'expense', icon: 'Utensils', color: '#F43F5E', sortOrder: 24, parentId: 'c-food' },
  { id: 'c-food-dinner', name: '晚餐', type: 'expense', icon: 'Utensils', color: '#E11D48', sortOrder: 25, parentId: 'c-food' },
  { id: 'c-food-takeout', name: '外卖', type: 'expense', icon: 'ShoppingBag', color: '#F97316', sortOrder: 26, parentId: 'c-food' },

  { id: 'c-traffic-metro', name: '地铁', type: 'expense', icon: 'Bus', color: '#14B8A6', sortOrder: 27, parentId: 'c-traffic' },
  { id: 'c-traffic-bus', name: '公交', type: 'expense', icon: 'Bus', color: '#0EA5E9', sortOrder: 28, parentId: 'c-traffic' },
  { id: 'c-traffic-taxi', name: '打车', type: 'expense', icon: 'Car', color: '#F59E0B', sortOrder: 29, parentId: 'c-traffic' },

  { id: 'c-sub-music', name: '音乐', type: 'expense', icon: 'Music', color: '#EC4899', sortOrder: 30, parentId: 'c-sub' },
  { id: 'c-sub-software', name: '软件', type: 'expense', icon: 'Code', color: '#0EA5E9', sortOrder: 31, parentId: 'c-sub' },
]

export const DEFAULT_INCOME_CATEGORIES: Category[] = [
  { id: 'c-salary', name: '工资', type: 'income', icon: 'Briefcase', color: '#10B981', sortOrder: 0, groupId: 'g-work' },
  { id: 'c-reimburse', name: '报销', type: 'income', icon: 'FileText', color: '#0EA5E9', sortOrder: 1, groupId: 'g-work' },
  { id: 'c-parttime', name: '兼职', type: 'income', icon: 'Coins', color: '#F59E0B', sortOrder: 2, groupId: 'g-work' },
  { id: 'c-other-in', name: '其他收入', type: 'income', icon: 'Gift', color: '#A855F7', sortOrder: 3, groupId: 'g-other-in' },

  { id: 'c-salary-base', name: '基本工资', type: 'income', icon: 'Briefcase', color: '#10B981', sortOrder: 20, parentId: 'c-salary' },
  { id: 'c-salary-bonus', name: '奖金', type: 'income', icon: 'Sparkles', color: '#F59E0B', sortOrder: 21, parentId: 'c-salary' },
]

export const DEFAULT_CATEGORIES: Category[] = [
  ...DEFAULT_EXPENSE_CATEGORIES,
  ...DEFAULT_INCOME_CATEGORIES,
]

export function createInitialData(): LedgerData {
  return {
    wallets: DEFAULT_WALLETS.map((w) => ({ ...w })),
    walletGroups: DEFAULT_WALLET_GROUPS.map((g) => ({ ...g })),
    groups: DEFAULT_GROUPS.map((g) => ({ ...g })),
    categories: DEFAULT_CATEGORIES.map((c) => ({ ...c })),
    transactions: [],
  }
}

function shiftDaysISO(days: number, hour: number, minute: number): string {
  const d = new Date()
  const maxBack = d.getDate() - 1
  d.setDate(d.getDate() - Math.min(days, maxBack))
  d.setHours(hour, minute, 0, 0)
  return d.toISOString()
}

export function createDemoData(): LedgerData {
  const base = createInitialData()
  const wallets = base.wallets.map((w) =>
    w.id === 'w-bank' ? { ...w, initialBalance: 0 } : w,
  )

  const tx = (
    id: string,
    data: Omit<Transaction, 'id' | 'createdAt'>,
  ): Transaction => ({ id, createdAt: data.timestamp, ...data })

  const transactions: Transaction[] = [
    tx('t-1', {
      type: 'income',
      amount: 5000,
      categoryId: 'c-salary',
      walletId: 'w-bank',
      note: '本月工资',
      timestamp: shiftDaysISO(6, 9, 12),
    }),
    tx('t-2', {
      type: 'transfer',
      amount: 200,
      walletId: 'w-bank',
      toWalletId: 'w-meal',
      note: '银行卡充饭卡',
      timestamp: shiftDaysISO(5, 12, 30),
    }),
    tx('t-3', {
      type: 'expense',
      amount: 18,
      categoryId: 'c-food',
      walletId: 'w-meal',
      note: '食堂午饭',
      timestamp: shiftDaysISO(4, 12, 8),
    }),
    tx('t-4', {
      type: 'expense',
      amount: 68,
      categoryId: 'c-api',
      walletId: 'w-bank',
      note: 'Claude API 充值',
      timestamp: shiftDaysISO(3, 20, 41),
    }),
    tx('t-5', {
      type: 'expense',
      amount: 25,
      categoryId: 'c-sub',
      walletId: 'w-alipay',
      note: '音乐会员续费',
      timestamp: shiftDaysISO(2, 10, 5),
    }),
    tx('t-6', {
      type: 'expense',
      amount: 12.5,
      categoryId: 'c-traffic',
      walletId: 'w-wechat',
      note: '地铁',
      timestamp: shiftDaysISO(1, 8, 22),
    }),
    tx('t-7', {
      type: 'expense',
      amount: 45.8,
      categoryId: 'c-life',
      walletId: 'w-wechat',
      note: '超市采购',
      timestamp: shiftDaysISO(1, 19, 3),
    }),
    tx('t-8', {
      type: 'transfer',
      amount: 100,
      walletId: 'w-alipay',
      toWalletId: 'w-wechat',
      note: '支付宝转微信',
      timestamp: shiftDaysISO(0, 9, 40),
    }),
  ]

  return {
    wallets,
    walletGroups: base.walletGroups,
    groups: base.groups,
    categories: base.categories,
    transactions,
  }
}
