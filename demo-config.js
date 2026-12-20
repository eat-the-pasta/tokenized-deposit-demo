// 静的デモで変更する値は、このファイルだけを差し替える。
//
// transactions には、事前にDevnetで実行した取引の署名を入れる。
// 空文字の場面ではExplorerリンクを表示しない。
// MPCで銀行確認により拒否された取引は署名前に止まるため、
// チェーン上に記録は残らず、署名も存在しない。
window.DEMO_CONFIG = {
  initialBalances: {
    plain: { A: 1000, B: 500, C: 0 },
    gated: { A: 1000, B: 500, C: 0 },
  },
  initialRegistered: ["A", "B"],

  // MPCで銀行確認が拒否する金額の下限。
  bankReviewThreshold: 500,

  transactions: {
    normalSuccess:
      "53WQNjtmv73KfxvfYauHHynDw76peSoxstx9geGzfcj4G2GhxnvWupDRxZqAAmyVZkXSJ9NTn1tDLNkCrS1DzkxT",
    allowlistSuccess:
      "5g9Qg9Kq369PmDBaw1jKEEzPBgrSwrPSAzNsW3MizuswusQAnoBthE9uKX3eiphPkY1xUcQ1NokPLTWo3b3muXKS",
    allowlistFailed:
      "5Cqjaz4grT4cwzCf2Kgt3aYSteGGMso1Lw5Pt3ynBd6UWyJb98u6TTVNZxTShwNDFkN8qH5bvgrwYA6orKBK6v7C",
    allowlistRegisterC:
      "5vySwjQgXE4Tkvj5DqCpyGzYUy8s4fwi9Uujzf8NAyvsPdQvmWgUbX4JqxUKDQQwtpzaUC6LxEK6Em3fh8ecZ4RP",
    allowlistSuccessAfterRegister:
      "5MRVLAqq5t7RLVbTsxjW6zeb3udbiN4Wb43RMmKE9YfDE53QZxUVkPqHQo4hbjrXBVn7ifvCsAcfSFcvJJpjrmii",
    mpcSuccess:
      "62EWfHvnqeBLvuSHecDUMLh7M5D7JenuyoZLEKnQwTkNQqBjZT6HvfNFWBxpjhKMkJ5yJ1ot8nFqrm2DeC9BG75G",
    mpcRejected: null,
  },
};
