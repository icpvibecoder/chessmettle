import { DEFAULT_LOCALE, type SupportedLocale } from "@/i18n/locales";

export type IntelligenceUiCopy = {
  seoTitle: string;
  seoDescription: string;
  eyebrow: string;
  title: string;
  description: string;
  home: string;
  progressEyebrow: string;
  progressTitle: string;
  progressBody: string;
  accountSync: string;
  reviewedGames: string;
  savedPositions: string;
  trainingRecords: string;
  calculationTraces: string;
  repertoireLines: string;
  risingSignals: string;
  evidenceBackedTrends: string;
  directoryEyebrow: string;
  directoryTitle: string;
  directoryBody: string;
  shown: string;
  searchLabel: string;
  searchPlaceholder: string;
  filterLabel: string;
  openSystem: string;
  empty: string;
  categoryAll: string;
  categoryDiagnose: string;
  categoryPlan: string;
  categoryTrain: string;
  categoryPrepare: string;
  categoryEvidence: string;
  featureSearchTrigger: string;
  featureSearchTitle: string;
  featureSearchDescription: string;
  featureSearchLabel: string;
  featureSearchPlaceholder: string;
  featureSearchEmpty: string;
  corePlayTitle: string;
  corePlaySummary: string;
  coreAnalysisTitle: string;
  coreAnalysisSummary: string;
  coreTrainingTitle: string;
  coreTrainingSummary: string;
  coreRepertoireTitle: string;
  coreRepertoireSummary: string;
  coreIntelligenceTitle: string;
  coreIntelligenceSummary: string;
  categoryDescriptions: Record<
    "diagnose" | "plan" | "train" | "prepare" | "evidence",
    string
  >;
};

const COPY: Record<string, IntelligenceUiCopy> = {
  en: {
    seoTitle: "Personal chess intelligence center",
    seoDescription:
      "Private player modelling, future-map scenarios, training experiments, tournament preparation and evidence-calibrated recommendations.",
    eyebrow: "Personal intelligence OS",
    title: "Intelligence Center",
    description:
      "One private, evidence-linked control surface for player modelling, future-state simulation, training experiments, opponent preparation and self-calibrating recommendations.",
    home: "Home",
    progressEyebrow: "Progress overview",
    progressTitle: "Your evidence base at a glance",
    progressBody:
      "This reports stored evidence and model movement without pretending that activity alone equals chess improvement.",
    accountSync: "Account & sync →",
    reviewedGames: "Reviewed games",
    savedPositions: "Saved positions",
    trainingRecords: "Training records",
    calculationTraces: "Calc traces",
    repertoireLines: "Repertoire lines",
    risingSignals: "Rising signals",
    evidenceBackedTrends: "Evidence-backed trends",
    directoryEyebrow: "Intelligence directory",
    directoryTitle: "Find the system you actually need",
    directoryBody:
      "Search by what you want to improve. Each result takes you straight to the relevant ChessMettle tool.",
    shown: "shown",
    searchLabel: "Search ChessMettle intelligence systems",
    searchPlaceholder: "Search Chess MRI, calculation, repertoire, opponent…",
    filterLabel: "Filter intelligence systems",
    openSystem: "Open system",
    empty:
      "No system matches that search. Try a chess task such as calculation, opening, defense, opponent, retention or curriculum.",
    categoryAll: "All",
    categoryDiagnose: "Diagnose",
    categoryPlan: "Plan",
    categoryTrain: "Train",
    categoryPrepare: "Prepare",
    categoryEvidence: "Evidence",
    featureSearchTrigger: "Find feature",
    featureSearchTitle: "Find a ChessMettle feature",
    featureSearchDescription:
      "Search by the job you want to do. Results open the real product surface, not a marketing preview.",
    featureSearchLabel: "Search product features",
    featureSearchPlaceholder:
      "Try Chess MRI, calculation, opponent, repertoire…",
    featureSearchEmpty: "No feature matches that search.",
    corePlayTitle: "Play against Stockfish",
    corePlaySummary: "Generate fresh game evidence in the browser.",
    coreAnalysisTitle: "Analyze a game or position",
    coreAnalysisSummary: "Review PGN or FEN evidence and critical decisions.",
    coreTrainingTitle: "Today's training",
    coreTrainingSummary: "Open the adaptive personal training queue.",
    coreRepertoireTitle: "Repertoire",
    coreRepertoireSummary:
      "Manage saved opening lines and repertoire evidence.",
    coreIntelligenceTitle: "Intelligence Center",
    coreIntelligenceSummary:
      "Open the unified player-intelligence control surface.",
    categoryDescriptions: {
      diagnose: "Understand recurring patterns in your games and decisions.",
      plan: "Turn your evidence into priorities and a training plan.",
      train: "Practice the skills and positions that matter most to you.",
      prepare:
        "Prepare openings, opponents and practical tournament decisions.",
      evidence: "Inspect the evidence behind ChessMettle's recommendations.",
    },
  },
  fr: {
    seoTitle: "Centre d’intelligence échiquéenne personnelle",
    seoDescription:
      "Modélisation privée du joueur, scénarios d’évolution, expériences d’entraînement, préparation et recommandations fondées sur les preuves.",
    eyebrow: "Intelligence personnelle",
    title: "Centre d’intelligence",
    description:
      "Un espace privé relié à vos preuves pour comprendre votre jeu, planifier l’entraînement, préparer les adversaires et ajuster les recommandations.",
    home: "Accueil",
    progressEyebrow: "Vue d’ensemble",
    progressTitle: "Vos preuves en un coup d’œil",
    progressBody:
      "Cette vue résume les preuves enregistrées et l’évolution du modèle sans confondre activité et progrès réel aux échecs.",
    accountSync: "Compte et synchronisation →",
    reviewedGames: "Parties analysées",
    savedPositions: "Positions enregistrées",
    trainingRecords: "Séances d’entraînement",
    calculationTraces: "Traces de calcul",
    repertoireLines: "Lignes de répertoire",
    risingSignals: "Signaux en hausse",
    evidenceBackedTrends: "Tendances fondées sur les preuves",
    directoryEyebrow: "Répertoire d’intelligence",
    directoryTitle: "Trouvez l’outil dont vous avez besoin",
    directoryBody:
      "Cherchez selon ce que vous voulez améliorer. Chaque résultat ouvre directement l’outil ChessMettle correspondant.",
    shown: "affichés",
    searchLabel: "Rechercher dans les systèmes d’intelligence ChessMettle",
    searchPlaceholder: "Chess MRI, calcul, répertoire, adversaire…",
    filterLabel: "Filtrer les systèmes d’intelligence",
    openSystem: "Ouvrir",
    empty:
      "Aucun système ne correspond. Essayez calcul, ouverture, défense, adversaire, rétention ou programme.",
    categoryAll: "Tous",
    categoryDiagnose: "Diagnostiquer",
    categoryPlan: "Planifier",
    categoryTrain: "Entraîner",
    categoryPrepare: "Préparer",
    categoryEvidence: "Preuves",
    featureSearchTrigger: "Trouver un outil",
    featureSearchTitle: "Trouver une fonction ChessMettle",
    featureSearchDescription:
      "Cherchez selon la tâche à accomplir. Les résultats ouvrent directement le vrai outil.",
    featureSearchLabel: "Rechercher dans les fonctions",
    featureSearchPlaceholder: "Chess MRI, calcul, adversaire, répertoire…",
    featureSearchEmpty: "Aucune fonction ne correspond à cette recherche.",
    corePlayTitle: "Jouer contre Stockfish",
    corePlaySummary:
      "Créez de nouvelles données de partie directement dans le navigateur.",
    coreAnalysisTitle: "Analyser une partie ou une position",
    coreAnalysisSummary:
      "Analysez un PGN ou un FEN et les décisions critiques.",
    coreTrainingTitle: "Entraînement du jour",
    coreTrainingSummary:
      "Ouvrez votre file d’entraînement personnel adaptatif.",
    coreRepertoireTitle: "Répertoire",
    coreRepertoireSummary: "Gérez vos lignes d’ouverture et leurs preuves.",
    coreIntelligenceTitle: "Centre d’intelligence",
    coreIntelligenceSummary:
      "Ouvrez l’espace unifié de votre intelligence de joueur.",
    categoryDescriptions: {
      diagnose:
        "Comprendre les schémas récurrents de vos parties et décisions.",
      plan: "Transformer vos preuves en priorités et en plan d’entraînement.",
      train:
        "Travailler les compétences et positions les plus importantes pour vous.",
      prepare:
        "Préparer ouvertures, adversaires et décisions pratiques de tournoi.",
      evidence:
        "Voir les preuves qui soutiennent les recommandations de ChessMettle.",
    },
  },
  ru: {
    seoTitle: "Центр персонального шахматного интеллекта",
    seoDescription:
      "Приватная модель игрока, сценарии развития, тренировочные эксперименты, подготовка к турнирам и рекомендации на основе данных.",
    eyebrow: "Персональный шахматный интеллект",
    title: "Центр интеллекта",
    description:
      "Единое приватное пространство, которое связывает ваши данные с моделью игры, тренировками, подготовкой к соперникам и рекомендациями.",
    home: "Главная",
    progressEyebrow: "Обзор прогресса",
    progressTitle: "Ваша база данных с первого взгляда",
    progressBody:
      "Здесь показаны сохранённые данные и изменения модели без подмены реального прогресса простой активностью.",
    accountSync: "Аккаунт и синхронизация →",
    reviewedGames: "Разобранные партии",
    savedPositions: "Сохранённые позиции",
    trainingRecords: "Записи тренировок",
    calculationTraces: "Расчётные сессии",
    repertoireLines: "Линии репертуара",
    risingSignals: "Растущие сигналы",
    evidenceBackedTrends: "Тенденции, подтверждённые данными",
    directoryEyebrow: "Каталог интеллекта",
    directoryTitle: "Найдите нужный инструмент",
    directoryBody:
      "Ищите по тому, что хотите улучшить. Каждый результат открывает соответствующий инструмент ChessMettle.",
    shown: "показано",
    searchLabel: "Поиск по системам ChessMettle",
    searchPlaceholder: "Chess MRI, расчёт, репертуар, соперник…",
    filterLabel: "Фильтр систем интеллекта",
    openSystem: "Открыть",
    empty:
      "Ничего не найдено. Попробуйте: расчёт, дебют, защита, соперник, повторение или программа.",
    categoryAll: "Все",
    categoryDiagnose: "Диагностика",
    categoryPlan: "План",
    categoryTrain: "Тренировка",
    categoryPrepare: "Подготовка",
    categoryEvidence: "Данные",
    featureSearchTrigger: "Найти функцию",
    featureSearchTitle: "Найти функцию ChessMettle",
    featureSearchDescription:
      "Ищите по задаче. Результат откроет реальный рабочий экран, а не рекламный пример.",
    featureSearchLabel: "Поиск функций",
    featureSearchPlaceholder: "Chess MRI, расчёт, соперник, репертуар…",
    featureSearchEmpty: "Подходящих функций не найдено.",
    corePlayTitle: "Играть со Stockfish",
    corePlaySummary: "Создавайте новые данные партии прямо в браузере.",
    coreAnalysisTitle: "Анализ партии или позиции",
    coreAnalysisSummary: "Разбирайте PGN или FEN и критические решения.",
    coreTrainingTitle: "Тренировка на сегодня",
    coreTrainingSummary: "Откройте адаптивную персональную очередь тренировок.",
    coreRepertoireTitle: "Репертуар",
    coreRepertoireSummary:
      "Управляйте сохранёнными дебютными линиями и данными по ним.",
    coreIntelligenceTitle: "Центр интеллекта",
    coreIntelligenceSummary:
      "Откройте единый центр персонального шахматного интеллекта.",
    categoryDescriptions: {
      diagnose: "Находите повторяющиеся закономерности в партиях и решениях.",
      plan: "Превращайте данные в приоритеты и план тренировок.",
      train: "Тренируйте навыки и позиции, которые важнее всего именно вам.",
      prepare: "Готовьте дебюты, соперников и практические турнирные решения.",
      evidence:
        "Проверяйте данные, на которых основаны рекомендации ChessMettle.",
    },
  },
  "zh-hans": {
    seoTitle: "个人棋力智能中心",
    seoDescription:
      "私密棋手建模、发展情景、训练实验、比赛准备，以及基于证据校准的建议。",
    eyebrow: "个人棋力智能",
    title: "智能中心",
    description:
      "把你的棋局证据、棋手模型、训练实验、对手准备和自我校准建议集中在一个私密空间。",
    home: "首页",
    progressEyebrow: "进度概览",
    progressTitle: "一眼查看你的证据基础",
    progressBody:
      "这里展示已保存的证据和模型变化，不把单纯的使用次数当成棋力提升。",
    accountSync: "账户与同步 →",
    reviewedGames: "已复盘对局",
    savedPositions: "已保存局面",
    trainingRecords: "训练记录",
    calculationTraces: "计算记录",
    repertoireLines: "开局库线路",
    risingSignals: "上升信号",
    evidenceBackedTrends: "有证据支持的趋势",
    directoryEyebrow: "智能工具目录",
    directoryTitle: "找到你真正需要的工具",
    directoryBody:
      "按你想提升的内容搜索，每个结果都会直接打开相应的 ChessMettle 工具。",
    shown: "项显示",
    searchLabel: "搜索 ChessMettle 智能工具",
    searchPlaceholder: "Chess MRI、计算、开局库、对手…",
    filterLabel: "筛选智能工具",
    openSystem: "打开工具",
    empty:
      "没有匹配结果。可尝试搜索计算、开局、防守、对手、记忆保持或训练计划。",
    categoryAll: "全部",
    categoryDiagnose: "诊断",
    categoryPlan: "计划",
    categoryTrain: "训练",
    categoryPrepare: "备战",
    categoryEvidence: "证据",
    featureSearchTrigger: "查找功能",
    featureSearchTitle: "查找 ChessMettle 功能",
    featureSearchDescription:
      "按你要完成的任务搜索，结果会直接打开真实功能界面。",
    featureSearchLabel: "搜索产品功能",
    featureSearchPlaceholder: "Chess MRI、计算、对手、开局库…",
    featureSearchEmpty: "没有匹配的功能。",
    corePlayTitle: "与 Stockfish 对弈",
    corePlaySummary: "直接在浏览器中生成新的对局证据。",
    coreAnalysisTitle: "分析对局或局面",
    coreAnalysisSummary: "复盘 PGN 或 FEN 以及关键决策。",
    coreTrainingTitle: "今日训练",
    coreTrainingSummary: "打开自适应个人训练队列。",
    coreRepertoireTitle: "开局库",
    coreRepertoireSummary: "管理已保存的开局线路和相关证据。",
    coreIntelligenceTitle: "智能中心",
    coreIntelligenceSummary: "打开统一的个人棋力智能控制界面。",
    categoryDescriptions: {
      diagnose: "理解你在棋局和决策中反复出现的模式。",
      plan: "把证据转化为优先事项和训练计划。",
      train: "训练对你最重要的技能和局面。",
      prepare: "准备开局、对手和实战比赛决策。",
      evidence: "查看 ChessMettle 建议背后的证据。",
    },
  },
};

export function intelligenceUi(locale: SupportedLocale): IntelligenceUiCopy {
  return COPY[locale] ?? COPY[DEFAULT_LOCALE] ?? COPY.en;
}
