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

// ゲーム状態
let myMoney = 10000;
let currentBet = 1000;
let isPlayerTurn = true;
let rollCount = 1; // 現在何回目か

let playerResult = null;
let cpuResult = null;

// 役の判定と倍率の定義
function rollChinchiro() {
  // 0.1% (確率 0.001) でションベン発生
  if (Math.random() < 0.001) {
    return { name: "ションベン", rate: -2, diceText: "（お椀から出てしまった！）", isFixed: true };
  }

  // 通常のサイコロ振り
  let d1 = Math.floor(Math.random() * 6) + 1;
  let d2 = Math.floor(Math.random() * 6) + 1;
  let d3 = Math.floor(Math.random() * 6) + 1;
  let diceText = ` ${d1}  ${d2}  ${d3}`;

  // ピンゾロ -> 5倍
  if (d1 === 1 && d2 === 1 && d3 === 1) {
    return { name: "ピンゾロ", rate: 5, diceText, isFixed: true };
  }
  // アラシ -> 4倍
  if (d1 === d2 && d2 === d3) {
    return { name: `${d1}のアラシ`, rate: 4, diceText, isFixed: true };
  }
  // シゴロ -> 3倍
  if ((d1===4 && d2===5 && d3===6) || (d1===4 && d2===6 && d3===5) || 
      (d1===5 && d2===4 && d3===6) || (d1===5 && d2===6 && d3===4) || 
      (d1===6 && d2===4 && d3===5) || (d1===6 && d2===5 && d3===4)) {
    return { name: "シゴロ", rate: 3, diceText, isFixed: true };
  }
  // ヒフミ -> -3倍
  if ((d1===1 && d2===2 && d3===3) || (d1===1 && d2===3 && d3===2) || 
      (d1===2 && d2===1 && d3===3) || (d1===2 && d2===3 && d3===1) || 
      (d1===3 && d2===1 && d3===2) || (d1===3 && d2===2 && d3===1)) {
    return { name: "ヒフミ", rate: -3, diceText, isFixed: true };
  }
  // 出目◯ -> 2倍
  if (d1 === d2) return { name: `出目${d3}`, rate: 2, diceText, isFixed: true };
  if (d1 === d3) return { name: `出目${d2}`, rate: 2, diceText, isFixed: true };
  if (d2 === d3) return { name: `出目${d1}`, rate: 2, diceText, isFixed: true };

  // 目無し -> -1倍 (3回目までは確定しない)
  return { name: "目無し", rate: -1, diceText, isFixed: false };
}

// 金額の変動計算関数
function calculatePayout(bet, rate) {
  if (rate > 0) {
    return bet * rate;
  } else {
    let n = Math.abs(rate);
    return -1 * bet * (n - 1);
  }
}

// 親(CPU)のターンを自動で処理する関数
function processCpuTurn() {
  let cpuRollCount = 1;
  let currentCpuResult = null;

  while (cpuRollCount <= 3) {
    currentCpuResult = rollChinchiro();
    // 役が確定（目無し以外、またはションベン）した、あるいは3回目なら終了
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
    // 1回目の時のみ掛け金をロック
    if (rollCount === 1) {
      currentBet = parseInt(betInput.value, 10);
      if (isNaN(currentBet) || currentBet <= 0) {
        alert("正しい掛け金を入力してください。");
        return;
      }
      if (currentBet > myMoney) {
        alert("所持金以上の掛け金は賭けられません");
        return;
      }
      betArea.style.display = "none";
    }

    // プレイヤーがサイコロを振る
    playerResult = rollChinchiro();
    diceDisplay.textContent = playerResult.diceText;

    // 役が確定したか、あるいは3回目振った場合
    if (playerResult.isFixed || rollCount === 3) {
      resultMessage.textContent = `あなたの役が確定しました: ${playerResult.name} (倍率: ${playerResult.rate}倍)`;
      
      // 親のターンへの準備
      isPlayerTurn = false;
      rollCount = 1; // カウンターリセット
      rollBtn.textContent = "親（CPU）のサイコロを振る";
      turnInfo.textContent = "親（CPU）の番です。";
      rollCountDisplay.textContent = "親の出目を計算中...";
    } else {
      // 目無しでまだ回数残っている場合
      resultMessage.textContent = `目無し！ `;
      rollCount++;
      rollCountDisplay.textContent = `第 ${rollCount} 回目の振出（残り ${4 - rollCount} 回）`;
      rollBtn.textContent = `${rollCount}回目を振る`;
    }

  } else {
    // 親（CPU）のターン（3回分の処理を一瞬で行う）
    cpuResult = processCpuTurn();
    diceDisplay.textContent = cpuResult.diceText;
    resultMessage.textContent = ""; // メッセージをクリアして結果を書き込む準備

    // 1. まず純粋に「役の倍率」で勝敗を比較する
    let isPlayerWin = false;
    let isCpuWin = false;

    if (playerResult.rate > cpuResult.rate) {
      isPlayerWin = true;
    } else if (playerResult.rate < cpuResult.rate) {
      isCpuWin = true;
    } else {
      // 2. 倍率が同じ場合、出目の強さで比較する
      // 役の名前から数字の部分を抜き出す（正規表現で数字を取得、なければ0）
      const playerNum = parseInt((playerResult.name.match(/\d+/) || [0])[0], 10);
      const cpuNum = parseInt((cpuResult.name.match(/\d+/) || [0])[0], 10);

      if (playerNum > cpuNum) {
        isPlayerWin = true;
        resultMessage.innerHTML += `<small style="color: gray;">※倍率同点につき、出目の強さ（${playerNum} vs ${cpuNum}）であなたの勝ち！</small><br>`;
      } else if (playerNum < cpuNum) {
        isCpuWin = true;
        resultMessage.innerHTML += `<small style="color: gray;">※倍率同点につき、出目の強さ（${playerNum} vs ${cpuNum}）で親の勝ち！</small><br>`;
      } else {
        // 出目の数字まで完全に同じなら「親の勝ち」にする
        isCpuWin = true;
        resultMessage.innerHTML += `<small style="color: gray;">※出目まで完全に同点（${playerNum} vs ${cpuNum}）のため、親の勝ち！</small><br>`;
      }
    }

    // 3. 勝った方が「自分の役の倍率」で計算されたお金を獲得（または支払う）
    let totalChange = 0;
    if (isPlayerWin) {
      totalChange = calculatePayout(currentBet, playerResult.rate);
    } else if (isCpuWin) {
      totalChange = -1 * calculatePayout(currentBet, cpuResult.rate);
    }

    // 4. 所持金の更新
    myMoney += totalChange;

    // 画面の更新
    myMoneyDisplay.textContent = myMoney;
    rollCountDisplay.textContent = "試合終了";

    let matchText = `あなた: ${playerResult.name} (${playerResult.rate}倍) <br> ` +
                    `親(CPU): ${cpuResult.name} (${cpuResult.rate}倍) <br><br>`;
    
    if (totalChange > 0) {
      matchText += `<strong style="color: green;"> 勝利！ ＋${totalChange}円</strong>`;
    } else if (totalChange < 0) {
      matchText += `<strong style="color: red;"> 敗北… ${totalChange}円</strong>`;
    } else {
      matchText += `<strong> 引き分け（増減なし）</strong>`;
    }

    resultMessage.innerHTML += matchText;

    // 破産 ＆ ゲームクリアチェック
    if (myMoney <= 0) {
      turnInfo.textContent = "GAME OVER";
      resultMessage.innerHTML += "<br><br><strong style='color: red; font-size: 1.2em;'>所持金がなくなりました。破産です！ページを再読み込みしてください。</strong>";
      rollBtn.style.display = "none";
      resetBtn.style.display = "none";
    } else if (myMoney >= 500000) {
      turnInfo.textContent = " GAME CLEAR !! ";
      resultMessage.innerHTML += "<br><br><strong style='color: orange; font-size: 1.4em; text-shadow: 1px 1px 0 #000;'>🏆 目標金額（500,000円）達成！ゲームクリアです！ 🏆</strong>";
      rollBtn.style.display = "none";
      resetBtn.style.display = "none";
    } else {
      rollBtn.style.display = "none";
      resetBtn.style.display = "inline-block"; // 中央寄せが崩れないようinline-blockに
    }
  }
});

// 次のゲームへの処理
resetBtn.addEventListener("click", () => {
  // すでに50万以上持っていたら処理を中断
  if (myMoney >= 500000) {
    alert("ゲームはクリアされています！");
    return;
  }

  isPlayerTurn = true;
  rollCount = 1;
  playerResult = null;
  cpuResult = null;

  betInput.max = myMoney;
  if (parseInt(betInput.value, 10) > myMoney) {
    betInput.value = myMoney;
  }

  betArea.style.display = "block";
  turnInfo.textContent = "あなたの番です。掛け金を決めてサイコロを振ってください。";
  rollCountDisplay.textContent = "第 1 回目の振出（残り 3 回）";
  diceDisplay.textContent = " 🎲 ";
  resultMessage.textContent = "";
  
  rollBtn.textContent = "サイコロを振る";
  rollBtn.style.display = "inline-block"; // 中央寄せキープ
  resetBtn.style.display = "none";
});