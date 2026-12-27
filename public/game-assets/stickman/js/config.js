const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const scoreEl = document.getElementById("score");

function smoothStep(value) {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
}

const groundY = canvas.height - 72;
const playerGroundY = groundY - 4;
const gravity = 0.9;
const fastFallAccel = 1.85;
const jumpPower = -18;
const doubleJumpPower = -16.4;
const maxJumps = 2;
const shieldDurationMs = 5000;
const csyPowerupBonusMs = 2000;
const csySlideChargeMax = 100;
const csySlideChargePerSecond = 45;
const activeShieldPickupBonusMs = 500;
const coinBonus = 10;
const highScoreKey = "stickman_runner_highscore_v1";
const powerupWarningMs = 2000;
// Charge is measured in coins, except for CSY's slide meter.
const secretChargeMax = 250;
const shieldSkillChargeMax = 200;
const doubleScoreSkillChargeMax = 100;
const reviveSkillChargeMax = 150;
const ljwDashSkillChargeMax = 250;
const comboWindowMs = 2100;
const perfectDodgeBonus = 50;
const perfectDodgeWindowMs = 150;
const doubleScoreDurationMs = 20000;
const wdReviveInvincibleMs = 2000;
const wdSkillMaxUses = 5;
const wdSkillScoreMultipliers = [1, 0.8, 0.55, 0.32, 0.15, 0];
const ljwLandingInvincibleMs = 1000;
const ljwDashDistance = 200;
const ljwDashSpeed = 15.8;
const ljwDashFlyY = groundY - 178;
const ljwDashClearRadius = 300;
const secretRealmDistance = 100;
const secretCoinSpacing = 62;
const lowbarCliffMinDistance = 820;
const lowbarJumpMinDistance = 520;
const lowbarVisualWidth = 190;
const lowbarGroundClearance = 74;
const lowbarVisualHeight = groundY - lowbarGroundClearance;
const jumpObstacleMinDistance = 200;
const collectibleCliffPadding = 42;
const ljwDashMagnetRadius = 360;
const ljwDashMagnetSpeed = 0.58;
const obstacleSpawnLeadMin = 300;
const obstacleSpawnLeadRange = 220;
const coinPreloadBuffer = 24;
const forkHeight = 148;
const stepHeight = 76;
const sceneLength = 600;
const sceneFadeMs = 1000;
const playerRunX = canvas.width * 0.25;
const sceneOrder = [1, 2, 0]; // 城市 -> 故宫 -> 沙漠
const sceneThemes = [
  {
    id: "desert",
    name: "沙漠",
    obstacleType: "pillar",
  },
  {
    id: "city",
    name: "城市",
    obstacleType: "block",
  },
  {
    id: "maze",
    name: "故宫",
    obstacleType: "spike",
  },
  {
    id: "dream",
    name: "秘境",
    obstacleType: "block",
  }
];
const secretSceneIndex = sceneThemes.findIndex((theme) => theme.id === "dream");
const characterConfigs = {
  lsj: {
    id: "lsj",
    name: "LSJ",
    assetBase: "character/lsj",
    headSrc: "character/lsj/lsj.png",
    fallbackHeadSrc: "character_move/lsj.png",
    headCrop: { x: 0, y: 0, w: 1, h: 1, scale: 1, offsetY: 0 },
    skillType: "dream",
    skillName: "秘境能量",
    skillOrb: "秘",
    chargeMax: secretChargeMax,
    readyText: "按 E 释放秘境",
    chargingText: "收集金币充能",
    skillDescription: "收集金币充满能量后，按 E 进入无障碍秘境冲刺。",
    intro: "作者本人那还说啥了，选我就对了"
  },
  pdh: {
    id: "pdh",
    name: "PDH",
    assetBase: "character/pdh",
    headSrc: "character/pdh/pdh.png",
    fallbackHeadSrc: "character_move/pdh.png",
    shieldSkillImageSrc: "character/pdh/pdh_skill.png",
    fallbackShieldSkillImageSrc: "character_move/pdh_skill.png",
    headCrop: { x: 0, y: 0, w: 1, h: 1, scale: 1, offsetY: 5 },
    skillType: "shield",
    skillName: "护盾能量",
    skillOrb: "盾",
    chargeMax: shieldSkillChargeMax,
    readyText: "按 E 召唤护盾",
    chargingText: "收集金币充能",
    skillDescription: "收集金币充满能量后，按 E 召唤强化护盾抵御危险。",
    intro: "盾构不用多说"
  },
  js: {
    id: "js",
    name: "JS",
    assetBase: "character/js",
    headSrc: "character/js/js.png",
    fallbackHeadSrc: "character_move/js.png",
    headCrop: { x: 0.08, y: 0, w: 0.84, h: 0.74, scale: 1.08, offsetY: 6 },
    skillType: "doubleScore",
    skillName: "双倍能量",
    skillOrb: "双",
    chargeMax: doubleScoreSkillChargeMax,
    readyText: "按 E 双倍得分",
    chargingText: "收集金币充能",
    skillDescription: "收集金币充满能量后，按 E 开启 20 秒双倍得分。",
    intro: "我JS真的不爱钱"
  },
  wd: {
    id: "wd",
    name: "WD",
    assetBase: "character/wd",
    headSrc: "character/wd/wd.png",
    fallbackHeadSrc: "character_move/lsj.png",
    fanSkillImageSrc: "character/wd/skill.png",
    headCrop: { x: 0, y: 0, w: 1, h: 1, scale: 1, offsetY: 0 },
    skillType: "revive",
    skillName: "复活扇",
    skillOrb: "扇",
    chargeMax: reviveSkillChargeMax,
    readyText: "按 E 召唤扇子",
    chargingText: "收集金币充能",
    skillDescription: "按 E 召唤复活扇，抵挡一次致命伤害，但每次使用会消耗，金币与距离得分增幅递减，第5次后不再增加。",
    intro: "万事万物都有代价"
  },
  ljw: {
    id: "ljw",
    name: "LJW",
    assetBase: "character/ljw",
    headSrc: "character/ljw/ljw.png",
    fallbackHeadSrc: "character_move/lsj.png",
    headCrop: { x: 0, y: 0, w: 1, h: 1, scale: 1, offsetY: 0 },
    skillType: "dash",
    skillName: "飞行冲刺",
    skillOrb: "冲",
    chargeMax: ljwDashSkillChargeMax,
    readyText: "按 E 飞行冲刺",
    chargingText: "收集金币充能",
    skillDescription: "收集金币充满能量后，按 E 飞行冲刺 200m，期间无敌并撞碎下铲障碍。",
    intro: "我也有个超人梦"
  },
  csy: {
    id: "csy",
    name: "CSY",
    assetBase: "character/csy",
    headSrc: "character/csy/csy.png",
    fallbackHeadSrc: "character_move/lsj.png",
    headCrop: { x: 0, y: 0, w: 1, h: 1, scale: 1, offsetY: 0 },
    skillType: "slideCharge",
    skillName: "体育生沉淀",
    skillOrb: "跃",
    chargeMax: csySlideChargeMax,
    readyText: "三段跳已就绪",
    chargingText: "下铲充能三段跳",
    skillDescription: "无主动释放。通过地面下铲充能，充满后获得一次三段跳机会；护盾持续时间多 2 秒。",
    intro: "异于常人的能力者，三段跳蓄力完成后会散发微弱红色力场。"
  }
};

const headImage = new Image();
const cannonballs = [];
const rpgDrawWidth = 68;
const rpgDrawHeight = 32;
const rpgHitWidth = 60;
const rpgHitHeight = 32;

const coinImage = new Image();
coinImage.src = "character_move/coin.png";
const plusCoinImage = new Image();
plusCoinImage.src = "character/js/pluscoin.png";
const ljwDashPetImage = new Image();
ljwDashPetImage.src = "character/ljw/pet.png";
// Keep art and collision on the same fixed-length pendulum.
function swingPose(o) {
  const length = groundY - (o.type === "lanternSwing" ? 117 : 119);
  const angle = Math.asin(o.swingRange / length) * Math.sin(state.elapsed * 0.004 + o.phase);
  return {
    length, angle,
    x: o.x + o.w / 2 - Math.sin(angle) * length,
    y: Math.cos(angle) * length
  };
}

const pdhSkillImage = new Image();
pdhSkillImage.src = characterConfigs.pdh.shieldSkillImageSrc;
const wdSkillImage = new Image();
wdSkillImage.src = characterConfigs.wd.fanSkillImageSrc;

// 音频载入
const alarmAudio = new Audio("audio/alarm.mp3");
alarmAudio.preload = "auto";
alarmAudio.volume = 0.8;
const dreamAudio = new Audio("audio/dream.mp3");
dreamAudio.preload = "auto";
dreamAudio.volume = 0.72;
const bgmAudio = new Audio("audio/bgm.mp3");
bgmAudio.preload = "auto";
bgmAudio.loop = true;
bgmAudio.volume = 0.42;

//头像载入
headImage.src = characterConfigs.lsj.headSrc;

let audioCtx = null;
let audioUnlocked = false;
