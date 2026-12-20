# トークン化預金デモ（静的画面）

Solana Devnet上で、トークン化預金に必要になる二つの制御を
トランザクションの流れとあわせて視覚的に確認するための静的デモ画面。

裏側API、Dynamic SDK、Solana RPCへは接続しない。
画面内の残高、allowlist登録、銀行確認の結果は、このページの中だけで再現する。

## ローカルで開く

スクリプトはES modules（`js/`以下）で書いてあるため、
`index.html`をダブルクリックして開く方法（`file://`）では動かない。
ローカルサーバーを立てて開く。ビルドは不要。

```
python3 -m http.server 8000
```

`http://localhost:8000/` を開く。

## Explorerリンクの署名を差し替える

変更する値は `demo-config.js` に集約してある。
事前にDevnetで実行した取引の署名を、場面ごとの項目へ入れる。

- `normalSuccess`：通常パターンの成功
- `allowlistSuccess`：allowlistパターンの成功
- `allowlistFailed`：未登録相手への送金失敗
- `allowlistRegisterC`：Cをallowlistへ登録した取引
- `allowlistSuccessAfterRegister`：C登録後の送金成功
- `mpcSuccess`：MPCパターンの成功

## テスト

画面を使わない部分（送金の成否の判定、金額の整形など）には、
Node.js標準のテスト機能だけで動く小さなテストがある。追加のパッケージは要らない。

```
npm test
```
