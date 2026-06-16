// 画面要素の取得
const myMoneyDisplay = document.getElementById("my-money");
const betInput = document.getElementById("bet-input");
const betArea = document.getElementById("bet-area");
const turnInfo = document.getElementById("turn-info");
const rollCountDisplay = document.getElementById("roll-count");
const diceDisplay = document.getElementById("dice-display");
const resultMessage = document.getElementById("result-message");
const rollBtn = document.getElementById("roll-btn");
const resetBtn = document.getElementById("reset-btn");

// 目標金額を表示する要素と、目標金額を保持する変数
const targetMoneyDisplay = document.getElementById("target-money");
let targetMoney = 0n;

// 初期設定用の画面要素
const initArea = document.getElementById("init-area");
const initMoneyInput = document.getElementById("init-money-input");
const startGameBtn = document.getElementById("start-game-btn");

// ゲーム状態
let myMoney = 0n;
let currentBet = 1000n;
let isPlayerTurn = true;
let rollCount = 1; 

let playerResult = null;
let cpuResult = null;

// 金額を指数表記（1.0e+10など）にせず、通常の数字文字列に変換する関数
function formatBigInt(value) {
  return value.toString();
}

// 指数表記の入力（1.0e+10など）をBigIntに安全に変換する関数
function parseInputToBigInt(str) {
  try {
    if (!str || str.trim() === "") return null;
    
    if (str.toLowerCase().includes('e')) {
      const num = Number(str);
      if (isNaN(num) || !isFinite(num)) return null;
      return BigInt(Math.floor(num));
    }
    if (str.includes('.')) {
      return BigInt(Math.floor(Number(str)));
    }
    return BigInt(str);
  } catch (e) {
    return null;
  }
}

// 「この所持金でゲーム開始」ボタンを押したときの処理
startGameBtn.addEventListener("click", () => {
  const parsedInitMoney = parseInputToBigInt(initMoneyInput.value);

  if (parsedInitMoney === null || parsedInitMoney <= 0n) {
    alert("正しい初期所持金を入力してください。");
    return;
  }

  // 所持金を確定して反映
  myMoney = parsedInitMoney;
  myMoneyDisplay.textContent = formatBigInt(myMoney);

  // 目標金額を「最初の所持金の250倍」に設定
  targetMoney = myMoney * 250n;
  targetMoneyDisplay.textContent = formatBigInt(targetMoney);

  // 初期掛け金は「所持金の10%」か「1000円」の小さい方に自動調整
  let defaultBet = myMoney / 10n;
  if (defaultBet < 1000n) defaultBet = myMoney;
  if (defaultBet === 0n) defaultBet = 1n;
  currentBet = defaultBet;
  betInput.value = formatBigInt(currentBet);

  // 初期設定エリアを隠し、ゲームエリアを表示する
  initArea.style.display = "none";
  betArea.style.display = "block";
  rollCountDisplay.style.display = "block";
  rollBtn.style.display = "inline-block";

  turnInfo.textContent = "あなたの番です。掛け金を確認・変更してサイコロを振ってください。";
});

// 役の判定と倍率の定義
function rollChinchiro() {
  if (Math.random() < 0.001) {
    return { name: "ションベン", rate: -2n, diceText: "（お椀から出てしまった！）", isFixed: true };
  }

  let d1 = Math.floor(Math.random() * 6) + 1;
  let d2 = Math.floor(Math.random() * 6) + 1;
  let d3 = Math.floor(Math.random() * 6) + 1;
  let diceText = ` ${d1}  ${d2}  ${d3}`;

  if (d1 === 1 && d2 === 1 && d3 === 1) return { name: "ピンゾロ", rate: 5n, diceText, isFixed: true };
  if (d1 === d2 && d2 === d3) return { name: `${d1}のアラシ`, rate: 4n, diceText, isFixed: true };
  
  if ((d1===4 && d2===5 && d3===6) || (d1===4 && d2===6 && d3===5) || 
      (d1===5 && d2===4 && d3===6) || (d1===5 && d2===6 && d3===4) || 
      (d1===6 && d2===4 && d3===5) || (d1===6 && d2===5 && d3===4)) {
    return { name: "シゴロ", rate: 3n, diceText, isFixed: true };
  }
  if ((d1===1 && d2===2 && d3===3) || (d1===1 && d2===3 && d3===2) || 
      (d1===2 && d2===1 && d3===3) || (d1===2 && d2===3 && d3===1) || 
      (d1===3 && d2===1 && d3===2) || (d1===3 && d2===2 && d3===1)) {
    return { name: "ヒフミ", rate: -3n, diceText, isFixed: true };
  }
  if (d1 === d2) return { name: `出目${d3}`, rate: 2n, diceText, isFixed: true };
  if (d1 === d3) return { name: `出目${d2}`, rate: 2n, diceText, isFixed: true };
  if (d2 === d3) return { name: `出目${d1}`, rate: 2n, diceText, isFixed: true };

  return { name: "目無し", rate: -1n, diceText, isFixed: false };
}

// 金額の変動計算関数（純粋に適用する「正の倍率」を受け取って計算するようにシンプル化）
function calculatePayout(bet, appliedRate) {
  return bet * appliedRate;
}

// 親(CPU)のターンを自動で処理する関数
function processCpuTurn() {
  let cpuRollCount = 1;
  let currentCpuResult = null;

  while (cpuRollCount <= 3) {
    currentCpuResult = rollChinchiro();
    if (currentCpuResult.isFixed || cpuRollCount === 3) {
      break;
    }
    cpuRollCount++;
  }
  return currentCpuResult;
}

// サイコロを振るボタンの処理
rollBtn.addEventListener("click", () => {
  if (isPlayerTurn) {
    if (rollCount === 1) {
      const parsedBet = parseInputToBigInt(betInput.value);
      
      if (parsedBet === null || parsedBet <= 0n) {
        alert("正しい掛け金を入力してください。");
        return;
      }
      currentBet = parsedBet;

      if (currentBet > myMoney) {
        alert("所持金以上の掛け金は賭けられません！全額賭け（オールイン）に調整します。");
        currentBet = myMoney;
        betInput.value = formatBigInt(myMoney);
      }
      betArea.style.display = "none"; 
    }

    playerResult = rollChinchiro();
    diceDisplay.textContent = playerResult.diceText;

    if (playerResult.isFixed || rollCount === 3) {
      resultMessage.textContent = `あなたの役が確定しました: ${playerResult.name} (倍率: ${formatBigInt(playerResult.rate)}倍)`;
      
      isPlayerTurn = false;
      rollCount = 1; 
      rollBtn.textContent = "親（CPU）のサイコロを振る";
      turnInfo.textContent = "親（CPU）の番です。";
      rollCountDisplay.textContent = "親の出目を計算中...";
    } else {
      resultMessage.textContent = `目無し！ `;
      rollCount++;
      rollCountDisplay.textContent = `第 ${rollCount} 回目の振出（残り ${4 - rollCount} 回）`;
      rollBtn.textContent = `${rollCount}回目を振る`;
    }

  } else {
    cpuResult = processCpuTurn();
    diceDisplay.textContent = cpuResult.diceText;
    resultMessage.textContent = ""; 

    // 1. 勝敗判定（獲得倍率の数値をそのまま比較：出目(2n)はヒフミ(-3n)より大きいので勝ち）
    let isPlayerWin = false;
    let isCpuWin = false;
    let isAbsoluteDraw = false; 

    if (playerResult.rate > cpuResult.rate) {
      isPlayerWin = true;
    } else if (playerResult.rate < cpuResult.rate) {
      isCpuWin = true;
    } else {
      const playerNum = parseInt((playerResult.name.match(/\d+/) || [0])[0], 10);
      const cpuNum = parseInt((cpuResult.name.match(/\d+/) || [0])[0], 10);

      if (playerNum > cpuNum) {
        isPlayerWin = true;
        resultMessage.innerHTML += `<small style="color: gray;">※倍率同点につき、出目の強さ（${playerNum} vs ${cpuNum}）であなたの勝ち！</small><br>`;
      } else if (playerNum < cpuNum) {
        isCpuWin = true;
        resultMessage.innerHTML += `<small style="color: gray;">※倍率同点につき、出目の強さ（${playerNum} vs ${cpuNum}）で親の勝ち！</small><br>`;
      } else {
        isCpuWin = true;
        isAbsoluteDraw = true; 
      }
    }

    // 2. 【重要】適用する倍率の決定（お互いの役の絶対値が大きい方を採用する）
    const playerAbsRate = playerResult.rate < 0n ? -playerResult.rate : playerResult.rate;
    const cpuAbsRate = cpuResult.rate < 0n ? -cpuResult.rate : cpuResult.rate;
    
    // 基本は絶対値が大きい方を採用
    let appliedRate = playerAbsRate > cpuAbsRate ? playerAbsRate : cpuAbsRate;
    
    // 【特殊ルール調整】マイナス役（ヒフミ・ションベン・目無し）自体の支払いは「倍率の絶対値通り（3倍、2倍、1倍）」にするため調整
    // (以前のロジックで引いていた -1n を適用させず、純粋に絶対値の倍率をそのまま動かす形に統一)
    if (appliedRate === 0n) appliedRate = 1n; 

    // 3. 勝敗に応じた資金移動の計算
    let totalChange = 0n;

    if (isAbsoluteDraw) {
      // 完全同点（ヒフミ同士など）は親の勝ち。絶対値分の倍率（3倍）をプレイヤーが支払う
      totalChange = -1n * calculatePayout(currentBet, appliedRate);
      resultMessage.innerHTML += `<small style="color: gray;">※役・出目まで完全に同点のため、親の勝ち！</small><br>`;
    } else if (isPlayerWin) {
      // プレイヤーの勝利（例: 自分が出目2倍、相手がヒフミ-3倍 の時、絶対値が大きい3倍を適用して3倍分を貰う）
      totalChange = calculatePayout(currentBet, appliedRate);
    } else if (isCpuWin) {
      // 親（CPU）の勝利（例: 自分がヒフミ-3倍、相手が出目2倍 の時、絶対値が大きい3倍を適用して3倍分を支払う）
      totalChange = -1n * calculatePayout(currentBet, appliedRate);
    }

    myMoney += totalChange;

    myMoneyDisplay.textContent = formatBigInt(myMoney);
    rollCountDisplay.textContent = "試合終了";

    let matchText = `あなた: ${playerResult.name} (${formatBigInt(playerResult.rate)}倍) <br> ` +
                    `親(CPU): ${cpuResult.name} (${formatBigInt(cpuResult.rate)}倍) <br>` +
                    `適用された支払い倍率: ${formatBigInt(appliedRate)}倍 <br>` +
                    `勝負掛け金: ${formatBigInt(currentBet)}円 <br><br>`;
    
    if (totalChange > 0n) {
      matchText += `<strong style="color: green;"> 勝利！ ＋${formatBigInt(totalChange)}円</strong>`;
    } else if (totalChange < 0n) {
      matchText += `<strong style="color: red;"> 敗北… ${formatBigInt(-totalChange)}円</strong>`;
    } else {
      matchText += `<strong> 引き分け（増減なし）</strong>`;
    }

    resultMessage.innerHTML += matchText;

    if (myMoney <= 0n) {
      turnInfo.textContent = "GAME OVER";
      resultMessage.innerHTML += "<br><br><strong style='color: red; font-size: 1.2em;'>所持金がなくなりました。破産です！ページを再読み込みしてください。</strong>";
      rollBtn.style.display = "none";
      resetBtn.style.display = "none";
    } else if (myMoney >= targetMoney) {
      turnInfo.textContent = "🎉 GAME CLEAR !! 🎉";
      resultMessage.innerHTML += "<br><br><strong style='color: orange; font-size: 1.4em; text-shadow: 1px 1px 0 #000;'>🏆 目標金額（${formatBigInt(targetMoney)}円）達成！ゲームクリアです！ 🏆</strong>";
      rollBtn.style.display = "none";
      resetBtn.style.display = "none";
    } else {
      rollBtn.style.display = "none";
      resetBtn.style.display = "inline-block"; 
    }
  }
});

// 次のゲームへの処理
resetBtn.addEventListener("click", () => {
  if (myMoney >= targetMoney) {
    alert("ゲームはクリアされています！");
    return;
  }

  isPlayerTurn = true;
  rollCount = 1;
  playerResult = null;
  cpuResult = null;

  betInput.max = formatBigInt(myMoney);
  
  if (currentBet > myMoney) {
    currentBet = myMoney;
  }
  betInput.value = formatBigInt(currentBet); 

  betArea.style.display = "block";
  turnInfo.textContent = "あなたの番です。掛け金を確認・変更してサイコロを振ってください。";
  rollCountDisplay.textContent = "第 1 回目の振出（残り 3 回）";
  diceDisplay.textContent = " 🎲 ";
  resultMessage.textContent = "";
  
  rollBtn.textContent = "サイコロを振る";
  rollBtn.style.display = "inline-block"; 
  resetBtn.style.display = "none";
});