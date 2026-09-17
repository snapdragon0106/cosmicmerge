# 音源解析 → TAB譜 生成

アップロードされた音源（BUMP OF CHICKEN 系の楽曲、`Yxm1D7ULlC0`）を
波形解析して、コード進行と TAB 譜を起こした作業一式。

このディレクトリは cosmicmerge 本体（ゲーム）とは独立しており、
アプリのビルド・実行には一切関与しない。

## 成果物

- `BUMP_OF_CHICKEN_analysis_TAB.pdf` — 解析レポート＋TAB譜（A4・8ページ／印刷用）
- `BUMP_OF_CHICKEN_analysis_TAB.txt` — 同内容のプレーンテキスト版
- `data/chords_sounding.json` — 小節ごとのコード（実音表記）と開始時刻
- `data/chords_shapes.txt` — 同上を半音下げ運指（Dキー表記）に変換したもの
- `data/bassline_midi.json` — 8分音符グリッドのベース音（MIDIノート番号）

## 解析結果の要点

| 項目 | 値 |
| --- | --- |
| テンポ | ♩= 161.5（4/4、172小節） |
| 実音キー | C# メジャー |
| 推定チューニング | 半音下げ（運指は D メジャー） |
| 演奏区間 | 0:01.8 – 4:12.0 |

## 実行方法

```bash
pip install numpy scipy soundfile librosa
python3 scripts/01_tempo_key.py      # テンポ・キー推定（y22.npy などを生成）
python3 scripts/02_structure.py      # ビート追跡・構造分割
python3 scripts/03_beat_phase.py     # 小節線の位相決定
python3 scripts/04_bar_chords.py     # 小節単位のコード確定
python3 scripts/05_diatonic_chords.py
python3 scripts/06_vocal_activity.py # セクション判定用のボーカル検出
python3 scripts/07_bassline.py       # ベースライン抽出
python3 scripts/09_tab_blocks.py     # TAB譜ブロックを桁揃えして生成
python3 scripts/08_make_pdf.py       # テキスト版から PDF を組版
```

PDF は IPAゴシック（等幅）を埋め込んでいる。半角=0.5em／全角=1.0em なので、
日本語の解説文と TAB の桁揃えが同じフォントで両立する。

スクリプトはカレントディレクトリの `src.opus` と中間ファイル（`.npy`）を
前提にしている。音源そのものは著作物のためリポジトリには含めていない。

## 手法

1. ビート追跡（オンセット強度＋テンポグラム）でテンポを決定
2. コードチェンジ時刻とオンセットの位相ヒストグラムから小節線の位置を確定
   （librosa の初期グリッドは 0.73 拍ずれていた）
3. pYIN で低域のピッチを追跡し、8分音符単位のベース根音を取得
4. CQT クロマ（36 bins/oct、ピーク抽出）にコードテンプレートを照合
5. 根音とクロマの二重確認でコードを確定し、C# メジャーの調性で品質を検証
